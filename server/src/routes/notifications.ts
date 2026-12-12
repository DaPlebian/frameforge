/*
    notifications.ts (routes)

    Purpose:
    Sends the signed-in user their notifications, and marks them as read.

    Responsibilities:
    - GET /api/notifications: create any due-date reminders, then send the newest notifications.
    - PATCH /api/notifications/read: mark all of the user's notifications as read.
    - PATCH /api/notifications/:id/read: mark one of the user's notifications as read.

    Note:
    Every query is limited to user_id = the signed-in user, so nobody can read or change
    someone else's notifications.
*/

// imports the Router, which groups related routes
import { Router } from "express";

// imports the connection pool and the transaction helper
import { pool, withTransaction } from "../db.ts";

// imports the helper that creates due-date reminders
import { createDeadlineReminders } from "../notifications.ts";

// imports the notification type shared with the front end
import type { UserNotification } from "../../../src/data/projects.ts";

// creates the router for /api/notifications
export const notificationRoutes = Router();

// the most notifications sent to the app (the newest ones)
const MAX_NOTIFICATIONS = 50;

// GET /api/notifications: sends the user's newest notifications, newest first
notificationRoutes.get("/", async (_request, response) => {
    const userId = response.locals.user.id;

    const notifications = await withTransaction(async (client) => {
        await createDeadlineReminders(client, userId);

        const result = await client.query<UserNotification>(
            `SELECT id, project_id AS "projectId", kind,
                    CASE WHEN task_id IS NOT NULL THEN 'task' ELSE 'asset' END AS "targetType",
                    COALESCE(task_id, asset_id) AS "targetId",
                    message, read_at IS NOT NULL AS read, created_at AS "createdAt"
             FROM notifications
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT $2`,
            [userId, MAX_NOTIFICATIONS],
        );

        return result.rows;
    });

    response.json(notifications);
});

// PATCH /api/notifications/read: marks all of the user's notifications as read
notificationRoutes.patch("/read", async (_request, response) => {
    await pool.query(
        "UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL",
        [response.locals.user.id],
    );

    response.sendStatus(204);
});

// PATCH /api/notifications/:id/read: marks one notification as read, if it belongs to the user
notificationRoutes.patch("/:id/read", async (request, response) => {
    // COALESCE keeps the first time it was read
    const result = await pool.query(
        `UPDATE notifications SET read_at = COALESCE(read_at, NOW())
         WHERE id = $1 AND user_id = $2`,
        [request.params.id, response.locals.user.id],
    );

    if (result.rowCount === 0) {
        response.status(404).json({ error: "Notification not found." });
        return;
    }

    response.sendStatus(204);
});