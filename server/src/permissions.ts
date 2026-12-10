/*
    permissions.ts

    Purpose:
    Decides what each project member is allowed to do.

    Responsibilities:
    - Find a user's role on a project.
    - Turn away changes the user's role doesn't allow (403).
    - Treat projects the user doesn't belong to as if they don't exist (404),
      so nobody can find out which projects exist by guessing IDs.

    Roles, from least to most access:
    - Viewer: can see the project, and comment.
    - Contributor: can also add, change, and delete tasks and assets.
    - Administrator: can also change the project, its stages, approvals, and members.
    - Owner: can also delete the project. Each project has exactly one owner.
*/

// imports the connection type from the "pg" library
import type { PoolClient } from "pg";

// imports the error that becomes a reply with its own status code
import { HttpError } from "./errors.ts";

// imports the role helpers and data types shared with the front end
import {
    getRoleWithArticle,
    hasRole,
    ROLE_LABELS,
    type ProjectRole,
    type User,
} from "../../src/data/projects.ts";

// the tables whose rows belong to a project, and what each row is called in messages
const PROJECT_ITEMS = {
    stages: "Stage",
    tasks: "Task",
    assets: "Asset",
    files: "File",
};

// returns the user's role on a project, or null if they aren't a member
export async function getProjectRole(
    client: PoolClient,
    projectId: string,
    userId: string,
): Promise<ProjectRole | null> {
    const result = await client.query<{ role: ProjectRole }>(
        "SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2",
        [projectId, userId],
    );

    return result.rows[0]?.role ?? null;
}

// makes sure the user's role on a project is at least the minimum, and returns the role
// throws 404 if they aren't a member, or 403 if their role is too low
export async function requireProjectRole(
    client: PoolClient,
    projectId: string,
    user: User,
    minimum: ProjectRole,
): Promise<ProjectRole> {
    const role = await getProjectRole(client, projectId, user.id);

    if (!role) {
        throw new HttpError(404, "Project not found.");
    }

    if (!hasRole(role, minimum)) {
        // e.g. "Only the project owner can do that." or
        // "This needs the Administrator role or higher, and you're a Contributor on this project."
        throw new HttpError(
            403,
            minimum === "owner"
                ? "Only the project owner can do that."
                : `This needs the ${ROLE_LABELS[minimum]} role or higher, ` +
                      `and you're ${getRoleWithArticle(role)} on this project.`,
        );
    }

    return role;
}

// finds the project a stage, task, or asset belongs to, then checks the user's role on it
// returns the project's ID; throws 404 if the item doesn't exist
export async function requireItemRole(
    client: PoolClient,
    table: keyof typeof PROJECT_ITEMS,
    itemId: string,
    user: User,
    minimum: ProjectRole,
): Promise<string> {
    // a table name can't be a $1 value, but this one is safe:
    // TypeScript only allows the three names in PROJECT_ITEMS
    const result = await client.query<{ projectId: string }>(
        `SELECT project_id AS "projectId" FROM ${table} WHERE id = $1`,
        [itemId],
    );

    const projectId = result.rows[0]?.projectId;

    if (!projectId) {
        throw new HttpError(404, `${PROJECT_ITEMS[table]} not found.`);
    }

    await requireProjectRole(client, projectId, user, minimum);
    return projectId;
}