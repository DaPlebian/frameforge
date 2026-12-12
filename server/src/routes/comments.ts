/*
    comments.ts

    Purpose:
    The API routes that save comments.

    Responsibilities:
    - Add a comment to a task or an asset, signed by the signed-in user.
    - Delete a comment, but only one the signed-in user wrote.
    - Record new comments in the activity history.
    - Only let members of the project comment on it.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the database connection pool and the transaction helper
import { pool, withTransaction } from "../db.ts";

// imports the function that records activity entries
import { recordActivity } from "../activity.ts";

// imports the functions that check the user's role before a change
import { requireProjectRole } from "../permissions.ts";

// imports the data type shared with the front end
import type { Comment } from "../../../src/data/projects.ts";

// imports the function that checks the data the app sends
import { readCommentDetails } from "../validation.ts";

// imports the helpers that create notifications
import { notify } from "../notifications.ts";

// groups the comment routes; index.ts places them under /api/comments
export const commentRoutes = Router();

// POST /api/comments: adds a comment, and sends back the saved comment and the activity entry
commentRoutes.post("/", async (request, response) => {
    const details = readCommentDetails(request.body);
    const user = response.locals.user;

    const saved = await withTransaction(async (client) => {
        // every member can comment, including viewers
        await requireProjectRole(client, details.projectId, user, "viewer");

        // finds the name of the task or asset being commented on, in the comment's project,
        // and the task's assignee (assets have nobody assigned)
        const target = await client.query<{ name: string; assigneeId: string | null }>(
            details.targetType === "task"
                ? `SELECT title AS name, assignee_id AS "assigneeId"
                   FROM tasks WHERE id = $1 AND project_id = $2`
                : `SELECT name, NULL AS "assigneeId" FROM assets WHERE id = $1 AND project_id = $2`,
            [details.targetId, details.projectId],
        );

        const targetName = target.rows[0]?.name;
        if (!targetName) return null;

        // the database fills in the ID and the time; the server fills in the author
        const result = await client.query<Comment>(
            `INSERT INTO comments (project_id, task_id, asset_id, author_id, author, text)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, project_id AS "projectId",
                       CASE WHEN task_id IS NOT NULL THEN 'task' ELSE 'asset' END AS "targetType",
                       COALESCE(task_id, asset_id) AS "targetId",
                       author_id AS "authorId", author, text, created_at AS "createdAt"`,
            [
                details.projectId,
                details.targetType === "task" ? details.targetId : null,
                details.targetType === "asset" ? details.targetId : null,
                user.id,
                user.name,
                details.text,
            ],
        );

        // tells the task's assignee about the comment
        if (details.targetType === "task") {
            await notify(client, target.rows[0].assigneeId, user, {
                projectId: details.projectId,
                kind: "comment",
                targetType: "task",
                targetId: details.targetId,
                message: `${user.name} commented on "${targetName}".`,
            });
        }

        const activity = await recordActivity(
            client,
            user,
            details.projectId,
            "commented on",
            targetName,
        );

        return { comment: result.rows[0], activity };
    });

    if (!saved) {
        response.status(404).json({ error: "The task or asset being commented on was not found." });
        return;
    }

    response.status(201).json(saved);
});

// DELETE /api/comments/:id: deletes a comment, but only if the signed-in user wrote it
commentRoutes.delete("/:id", async (request, response) => {
    const result = await pool.query("DELETE FROM comments WHERE id = $1 AND author_id = $2", [
        request.params.id,
        response.locals.user.id,
    ]);

    if (result.rowCount === 0) {
        response.status(404).json({ error: "Comment not found." });
        return;
    }

    response.sendStatus(204);
});