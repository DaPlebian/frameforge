/*
    stages.ts

    Purpose:
    The API routes that save production stages.

    Responsibilities:
    - Add a stage to a project's pipeline.
    - Update a stage's name and description.
    - Save new pipeline positions after stages are reordered.
    - Delete a stage (the database moves its tasks and assets to Unassigned).
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the database connection pool and the transaction helper
import { pool, withTransaction } from "../db.ts";

// imports the data type shared with the front end
import type { Stage } from "../../../src/data/projects.ts";

// describes what the app sends when stages are reordered: each stage's new position
interface PositionsBody {
    positions: Pick<Stage, "id" | "order">[];
}

// groups the stage routes; index.ts places them under /api/stages
export const stageRoutes = Router();

// POST /api/stages: adds a stage
stageRoutes.post("/", async (request, response) => {
    const stage: Stage = request.body;

    await pool.query(
        `INSERT INTO stages (id, project_id, name, description, position)
         VALUES ($1, $2, $3, $4, $5)`,
        [stage.id, stage.projectId, stage.name, stage.description, stage.order],
    );

    response.sendStatus(201);
});

// PATCH /api/stages/positions: saves the new positions of reordered stages, in one transaction
stageRoutes.patch("/positions", async (request, response) => {
    const { positions }: PositionsBody = request.body;

    await withTransaction(async (client) => {
        for (const stage of positions) {
            await client.query("UPDATE stages SET position = $2 WHERE id = $1", [
                stage.id,
                stage.order,
            ]);
        }
    });

    response.sendStatus(204);
});

// PUT /api/stages/:id: updates a stage's name and description (its project and position stay)
stageRoutes.put("/:id", async (request, response) => {
    const stage: Stage = request.body;

    const result = await pool.query("UPDATE stages SET name = $2, description = $3 WHERE id = $1", [
        request.params.id,
        stage.name,
        stage.description,
    ]);

    if (result.rowCount === 0) {
        response.status(404).json({ error: "Stage not found." });
        return;
    }

    response.sendStatus(204);
});

// DELETE /api/stages/:id: deletes a stage; ON DELETE SET NULL keeps its tasks and assets
stageRoutes.delete("/:id", async (request, response) => {
    const result = await pool.query("DELETE FROM stages WHERE id = $1", [request.params.id]);

    if (result.rowCount === 0) {
        response.status(404).json({ error: "Stage not found." });
        return;
    }

    response.sendStatus(204);
});