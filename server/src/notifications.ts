/*
    notifications.ts

    Purpose:
    Creates notifications: short messages that tell one person about something that concerns them.

    Responsibilities:
    - Notify one person about a task or an asset (never the person who made the change).
    - Notify a project's administrators and owner.
    - Create reminders for a user's tasks that are due soon or overdue, once per due date.

    Note:
    A new notification replaces an unread one of the same kind about the same task or asset,
    so ten quick edits leave one notification instead of ten.
*/

// imports the connection type from the "pg" library
import type { PoolClient } from "pg";

// imports the data types shared with the front end
import type { CommentTarget, NotificationKind, User } from "../../src/data/projects.ts";

// describes what a notification says, and what it is about
interface NotificationDetails {
    projectId: string;
    kind: NotificationKind;
    targetType: CommentTarget;
    targetId: string;
    message: string;
}

// how many days ahead a task's due date counts as "due soon"
const DUE_SOON_DAYS = 2;

// notifies one person, unless nobody is assigned or they made the change themselves
export async function notify(
    client: PoolClient,
    recipientId: string | null,
    sender: User,
    details: NotificationDetails,
) {
    if (recipientId === null || recipientId === sender.id) return;

    // removes an unread notification of the same kind about the same task or asset
    await client.query(
        `DELETE FROM notifications
         WHERE user_id = $1 AND kind = $2 AND COALESCE(task_id, asset_id) = $3
             AND read_at IS NULL`,
        [recipientId, details.kind, details.targetId],
    );

    await client.query(
        `INSERT INTO notifications (user_id, project_id, task_id, asset_id, kind, message)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
            recipientId,
            details.projectId,
            details.targetType === "task" ? details.targetId : null,
            details.targetType === "asset" ? details.targetId : null,
            details.kind,
            details.message,
        ],
    );
}

// notifies every administrator and the owner of a project, except the person who made the change
export async function notifyAdmins(client: PoolClient, sender: User, details: NotificationDetails) {
    const admins = await client.query<{ userId: string }>(
        `SELECT user_id AS "userId" FROM project_members
         WHERE project_id = $1 AND role IN ('admin', 'owner')`,
        [details.projectId],
    );

    for (const admin of admins.rows) {
        await notify(client, admin.userId, sender, details);
    }
}

// creates a reminder for each of the user's unfinished tasks that is due soon or overdue
// ON CONFLICT DO NOTHING skips tasks already reminded about for their current due date
export async function createDeadlineReminders(client: PoolClient, userId: string) {
    await client.query(
        `INSERT INTO notifications (user_id, project_id, task_id, kind, message, due_date)
         SELECT t.assignee_id, t.project_id, t.id, 'deadline',
                '"' || t.title || '" ' ||
                    CASE WHEN t.due_date < CURRENT_DATE
                         THEN 'is overdue: it was due on ' || to_char(t.due_date, 'Mon FMDD') || '.'
                         ELSE 'is due on ' || to_char(t.due_date, 'Mon FMDD') || '.'
                    END,
                t.due_date
         FROM tasks t
         JOIN projects p ON p.id = t.project_id
         WHERE t.assignee_id = $1
             AND t.status <> 'Completed'
             AND p.status <> 'Archived'
             AND t.due_date <= CURRENT_DATE + $2::integer
         ON CONFLICT (user_id, task_id, due_date) DO NOTHING`,
        [userId, DUE_SOON_DAYS],
    );
}