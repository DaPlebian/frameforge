/*
    stages.ts

    Purpose:
    The API routes that save production stages.

    Responsibilities:
    - Add a stage to a project's pipeline.
    - Update a stage's name and description.
    - Save new pipeline positions after stages are reordered.
    - Delete a stage (the database moves its tasks and assets to Unassigned).
    - Record adding, updating, and deleting stages in the activity history.
    - Check the user's role on the project before every change.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the transaction helper
import { withTransaction } from "../db.ts";

// imports the function that records activity entries
import { recordActivity } from "../activity.ts";

// imports the functions that check the user's role before a change
import { requireItemRole, requireProjectRole } from "../permissions.ts";

// imports the check that refuses changes made from an out-of-date copy
import { checkRevision } from "../revisions.ts";

// imports the functions that check the data the app sends
import { readStage, readStagePositions } from "../validation.ts";

// groups the stage routes; index.ts places them under /api/stages
export const stageRoutes = Router();

// POST /api/stages: adds a stage, and sends back the activity entry
stageRoutes.post("/", async (request, response) => {
    const stage = readStage(request.body);

    const activity = await withTransaction(async (client) => {
        await requireProjectRole(client, stage.projectId, response.locals.user, "admin");

        await client.query(
            `INSERT INTO stages (id, project_id, name, description, position)
             VALUES ($1, $2, $3, $4, $5)`,
            [stage.id, stage.projectId, stage.name, stage.description, stage.order],
        );

        return recordActivity(
            client,
            response.locals.user,
            stage.projectId,
            "added stage",
            stage.name,
        );
    });

    response.status(201).json(activity);
});

// PATCH /api/stages/positions: saves the new positions of reordered stages, in one transaction
stageRoutes.patch("/positions", async (request, response) => {
    const positions = readStagePositions(request.body);

    await withTransaction(async (client) => {
        for (const stage of positions) {
            await requireItemRole(client, "stages", stage.id, response.locals.user, "admin");

            await client.query("UPDATE stages SET position = $2 WHERE id = $1", [
                stage.id,
                stage.order,
            ]);
        }
    });

    response.sendStatus(204);
});

// PUT /api/stages/:id: updates a stage's name and description, and sends back the activity entry
stageRoutes.put("/:id", async (request, response) => {
    const stage = readStage(request.body);

    const activity = await withTransaction(async (client) => {
        await requireItemRole(client, "stages", request.params.id, response.locals.user, "admin");
        await checkRevision(client, "stages", request.params.id, stage.revision);

        // RETURNING sends back the updated row's project, which the activity entry needs
        const result = await client.query<{ projectId: string }>(
            `UPDATE stages SET name = $2, description = $3, revision = revision + 1 WHERE id = $1
             RETURNING project_id AS "projectId"`,
            [request.params.id, stage.name, stage.description],
        );

        // no row came back, so no stage has this ID
        const updated = result.rows[0];
        if (!updated) return null;

        return recordActivity(
            client,
            response.locals.user,
            updated.projectId,
            "updated stage",
            stage.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Stage not found." });
        return;
    }

    response.json(activity);
});

// DELETE /api/stages/:id: deletes a stage, and sends back the activity entry
// ON DELETE SET NULL keeps the stage's tasks and assets
stageRoutes.delete("/:id", async (request, response) => {
    const activity = await withTransaction(async (client) => {
        await requireItemRole(client, "stages", request.params.id, response.locals.user, "admin");

        // RETURNING sends back the deleted row's project and name, for the activity entry
        const result = await client.query<{ projectId: string; name: string }>(
            `DELETE FROM stages WHERE id = $1
             RETURNING project_id AS "projectId", name`,
            [request.params.id],
        );

        const deleted = result.rows[0];
        if (!deleted) return null;

        return recordActivity(
            client,
            response.locals.user,
            deleted.projectId,
            "deleted stage",
            deleted.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Stage not found." });
        return;
    }

    response.json(activity);
});