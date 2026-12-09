/*
    assets.ts

    Purpose:
    The API routes that save assets and their versions.

    Responsibilities:
    - Create an asset together with its first version and linked tasks.
    - Update an asset's details, replacing its linked tasks.
    - Add a new version, and approve a version.
    - Delete an asset (the database removes its versions, links, and comments).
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

// imports the data type shared with the front end
import type { AssetVersion } from "../../../src/data/projects.ts";

// imports the functions that check the data the app sends
import { readApproval, readAsset, readVersion } from "../validation.ts";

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

// saves one version of an asset
async function insertVersion(client: PoolClient, assetId: string, version: AssetVersion) {
    await client.query(
        `INSERT INTO asset_versions (asset_id, number, file_location, note, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [assetId, version.number, version.fileLocation, version.note, version.createdAt],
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
            await insertVersion(client, asset.id, version);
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

        const result = await client.query<ChangedAssetRow>(
            `UPDATE assets
             SET stage_id = $2, name = $3, description = $4, category = $5, creator = $6,
                 status = $7, approved_version = $8, updated_at = $9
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
            `UPDATE assets SET status = 'Awaiting Review', updated_at = $2
             WHERE id = $1
             RETURNING project_id AS "projectId", name`,
            [assetId, version.createdAt],
        );

        const updated = result.rows[0];
        if (!updated) return null;

        await insertVersion(client, assetId, version);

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
    const { versionNumber, status, updatedAt } = readApproval(request.body);

    const activity = await withTransaction(async (client) => {
        // approving a version is a decision for administrators and the owner
        await requireItemRole(client, "assets", request.params.id, response.locals.user, "admin");

        // EXISTS only lets the update happen if the asset has a version with that number
        const result = await client.query<ChangedAssetRow>(
            `UPDATE assets SET approved_version = $2, status = $3, updated_at = $4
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

// DELETE /api/assets/:id: deletes an asset, and sends back the activity entry
// ON DELETE CASCADE removes its versions, task links, and comments
assetRoutes.delete("/:id", async (request, response) => {
    const activity = await withTransaction(async (client) => {
        await requireItemRole(
            client,
            "assets",
            request.params.id,
            response.locals.user,
            "contributor",
        );

        const result = await client.query<ChangedAssetRow>(
            `DELETE FROM assets WHERE id = $1
             RETURNING project_id AS "projectId", name`,
            [request.params.id],
        );

        const deleted = result.rows[0];
        if (!deleted) return null;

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

    response.json(activity);
});