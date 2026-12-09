/*
    activity.ts

    Purpose:
    Records entries in the activity history.

    Responsibilities:
    - Save one activity entry, signed by the current user and stamped with the current time.
    - Return the saved entry, so the route can send it back to the app.

    Note:
    Every route calls this inside the same transaction as the change it describes,
    so a change and its history entry are always saved together, or not at all.
*/

// imports the connection type from the "pg" library
import type { PoolClient } from "pg";

// imports the data type and the current user's name, shared with the front end
import type { Activity } from "../../src/data/projects.ts";
import { CURRENT_USER_NAME } from "../../src/data/user.ts";

// saves an activity entry and returns it
export async function recordActivity(
    client: PoolClient,
    projectId: string,
    action: string,
    targetName: string,
    detail = "",
): Promise<Activity> {
    // the database fills in the ID and the time, then RETURNING sends back the finished row
    const result = await client.query<Activity>(
        `INSERT INTO activities (project_id, author, action, target_name, detail)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, project_id AS "projectId", author, action,
                   target_name AS "targetName", detail, created_at AS "createdAt"`,
        [projectId, CURRENT_USER_NAME, action, targetName, detail],
    );

    return result.rows[0];
}