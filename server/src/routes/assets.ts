/*
    assets.ts

    Purpose:
    The API routes that save assets and their versions.

    Responsibilities:
    - Create an asset together with its first version and linked tasks.
    - Update an asset's details, replacing its linked tasks.
    - Add a new version, and approve a version.
    - Delete an asset (the database removes its versions, links, and comments),
      and its uploaded files.
    - Only let a version use a file uploaded to the same project, and not used by another version.
    - Record every change in the activity history.
    - Check the user's role on the project before every change.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the transaction helper and the connection type
import { withTransaction } from "../db.ts";
import type { PoolClient } from "pg";

// imports the function that records activity entries
import { recordActivity } from "../activity.ts";

// imports the functions that check the user's role before a change
import { requireItemRole, requireProjectRole } from "../permissions.ts";

// imports the error that carries its own status code
import { HttpError } from "../errors.ts";

// imports the function that deletes files from disk
import { deleteFiles } from "../file-storage.ts";

// imports the functions that check the data the app sends, and the checked version's type
import { readApproval, readAsset, readVersion, type CheckedVersion } from "../validation.ts";

// imports the check that refuses changes made from an out-of-date copy
import { checkRevision } from "../revisions.ts";

// imports the helpers that create notifications
import { notifyAdmins } from "../notifications.ts";

// describes an asset row returned after a change, for the activity entry
interface ChangedAssetRow {
    projectId: string;
    name: string;
}

// groups the asset routes; index.ts places them under /api/assets
export const assetRoutes = Router();

// saves the tasks an asset is used in, one row per task
async function insertAssetTasks(client: PoolClient, assetId: string, taskIds: string[]) {
    for (const taskId of taskIds) {
        await client.query("INSERT INTO asset_tasks (asset_id, task_id) VALUES ($1, $2)", [
            assetId,
            taskId,
        ]);
    }
}

// checks that an uploaded file can be used by a new version:
// it must belong to the asset's project, and no other version may use it already
async function checkVersionFile(client: PoolClient, projectId: string, fileId: string) {
    const result = await client.query<{ projectId: string; inUse: boolean }>(
        `SELECT project_id AS "projectId",
                EXISTS (SELECT 1 FROM asset_versions WHERE file_id = $1) AS "inUse"
         FROM files
         WHERE id = $1`,
        [fileId],
    );

    const file = result.rows[0];

    // a file from another project is treated as missing, so it reveals nothing about that project
    if (!file || file.projectId !== projectId) {
        throw new HttpError(400, "The version's file wasn't found in this project.");
    }

    if (file.inUse) {
        throw new HttpError(409, "That file already belongs to another version.");
    }
}

// saves one version of an asset, after checking its uploaded file (if it has one)
async function insertVersion(
    client: PoolClient,
    projectId: string,
    assetId: string,
    version: CheckedVersion,
) {
    if (version.fileId) {
        await checkVersionFile(client, projectId, version.fileId);
    }

    await client.query(
        `INSERT INTO asset_versions (asset_id, number, file_location, file_id, note, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
            assetId,
            version.number,
            version.fileLocation,
            version.fileId,
            version.note,
            version.createdAt,
        ],
    );
}

// POST /api/assets: creates an asset with its versions and linked tasks,
// and sends back the activity entry
assetRoutes.post("/", async (request, response) => {
    const asset = readAsset(request.body);

    const activity = await withTransaction(async (client) => {
        await requireProjectRole(client, asset.projectId, response.locals.user, "contributor");

        await client.query(
            `INSERT INTO assets (id, project_id, stage_id, name, description, category, creator,
                                 status, approved_version, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
                asset.id,
                asset.projectId,
                asset.stageId,
                asset.name,
                asset.description,
                asset.category,
                asset.creator,
                asset.status,
                asset.approvedVersion,
                asset.updatedAt,
            ],
        );

        for (const version of asset.versions) {
            await insertVersion(client, asset.projectId, asset.id, version);
        }

        await insertAssetTasks(client, asset.id, asset.taskIds);

        return recordActivity(
            client,
            response.locals.user,
            asset.projectId,
            "added asset",
            asset.name,
        );
    });

    response.status(201).json(activity);
});

// PUT /api/assets/:id: replaces an asset's details and linked tasks (its versions stay),
// and sends back the activity entry
assetRoutes.put("/:id", async (request, response) => {
    const asset = readAsset(request.body);
    const assetId = request.params.id;

    const activity = await withTransaction(async (client) => {
        await requireItemRole(client, "assets", assetId, response.locals.user, "contributor");
        await checkRevision(client, "assets", assetId, asset.revision);

        const result = await client.query<ChangedAssetRow>(
            `UPDATE assets
             SET stage_id = $2, name = $3, description = $4, category = $5, creator = $6,
                 status = $7, approved_version = $8, updated_at = $9, revision = revision + 1
             WHERE id = $1
             RETURNING project_id AS "projectId", name`,
            [
                assetId,
                asset.stageId,
                asset.name,
                asset.description,
                asset.category,
                asset.creator,
                asset.status,
                asset.approvedVersion,
                asset.updatedAt,
            ],
        );

        const updated = result.rows[0];
        if (!updated) return null;

        // replaces the old task links with the new list
        await client.query("DELETE FROM asset_tasks WHERE asset_id = $1", [assetId]);
        await insertAssetTasks(client, assetId, asset.taskIds);

        return recordActivity(
            client,
            response.locals.user,
            updated.projectId,
            "updated asset",
            updated.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Asset not found." });
        return;
    }

    response.json(activity);
});

// POST /api/assets/:id/versions: adds a version, which then needs review,
// and sends back the activity entry
assetRoutes.post("/:id/versions", async (request, response) => {
    const version = readVersion(request.body);
    const assetId = request.params.id;

    const activity = await withTransaction(async (client) => {
        await requireItemRole(client, "assets", assetId, response.locals.user, "contributor");

        const result = await client.query<ChangedAssetRow>(
            `UPDATE assets
             SET status = 'Awaiting Review', updated_at = $2, revision = revision + 1
             WHERE id = $1
             RETURNING project_id AS "projectId", name`,
            [assetId, version.createdAt],
        );

        const updated = result.rows[0];
        if (!updated) return null;

        await insertVersion(client, updated.projectId, assetId, version);

        // asks the project's administrators and owner to review the new version
        await notifyAdmins(client, response.locals.user, {
            projectId: updated.projectId,
            kind: "version_added",
            targetType: "asset",
            targetId: assetId,
            message: `${response.locals.user.name} added version ${version.number} of "${updated.name}" for review.`,
        });

        return recordActivity(
            client,
            response.locals.user,
            updated.projectId,
            `added version ${version.number} of`,
            updated.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Asset not found." });
        return;
    }

    response.status(201).json(activity);
});

// PATCH /api/assets/:id/approval: approves one of an asset's versions,
// and sends back the activity entry
assetRoutes.patch("/:id/approval", async (request, response) => {
    const { versionNumber, status, updatedAt, revision } = readApproval(request.body);

    const activity = await withTransaction(async (client) => {
        // approving a version is a decision for administrators and the owner
        await requireItemRole(client, "assets", request.params.id, response.locals.user, "admin");
        await checkRevision(client, "assets", request.params.id, revision);

        // EXISTS only lets the update happen if the asset has a version with that number
        const result = await client.query<ChangedAssetRow>(
            `UPDATE assets
             SET approved_version = $2, status = $3, updated_at = $4, revision = revision + 1
             WHERE id = $1
                AND EXISTS (SELECT 1 FROM asset_versions WHERE asset_id = $1 AND number = $2)
             RETURNING project_id AS "projectId", name`,
            [request.params.id, versionNumber, status, updatedAt],
        );

        const updated = result.rows[0];
        if (!updated) return null;

        return recordActivity(
            client,
            response.locals.user,
            updated.projectId,
            `approved version ${versionNumber} of`,
            updated.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Asset or version not found." });
        return;
    }

    response.json(activity);
});

// DELETE /api/assets/:id: deletes an asset and its uploaded files, and sends back the activity entry
// ON DELETE CASCADE removes its versions, task links, and comments
assetRoutes.delete("/:id", async (request, response) => {
    // the IDs of the asset's uploaded files, filled in below
    let fileIds: string[] = [];

    const activity = await withTransaction(async (client) => {
        await requireItemRole(
            client,
            "assets",
            request.params.id,
            response.locals.user,
            "contributor",
        );

        // reads the versions' file IDs first, since deleting the asset deletes its versions
        const files = await client.query<{ fileId: string }>(
            `SELECT file_id AS "fileId" FROM asset_versions
             WHERE asset_id = $1 AND file_id IS NOT NULL`,
            [request.params.id],
        );
        fileIds = files.rows.map((row) => row.fileId);

        const result = await client.query<ChangedAssetRow>(
            `DELETE FROM assets WHERE id = $1
             RETURNING project_id AS "projectId", name`,
            [request.params.id],
        );

        const deleted = result.rows[0];
        if (!deleted) return null;

        // removes the files' rows too (ANY matches every ID in the list)
        await client.query("DELETE FROM files WHERE id = ANY($1)", [fileIds]);

        return recordActivity(
            client,
            response.locals.user,
            deleted.projectId,
            "deleted asset",
            deleted.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Asset not found." });
        return;
    }

    // deletes the files from disk only once the database change is saved
    await deleteFiles(fileIds);

    response.json(activity);
});