/*
    members.ts

    Purpose:
    The API routes that manage who belongs to a project.

    Responsibilities:
    - Add someone with a FrameForge account to a project, with a role.
    - Change a member's role.
    - Remove a member, or let a member leave a project themselves.
    - Unassign a removed member's tasks, so no task points at someone outside the project.
    - Protect the owner, who can't be removed or given another role.
    - Record every change in the activity history.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the transaction helper and the connection type
import { withTransaction } from "../db.ts";
import type { PoolClient } from "pg";

// imports the function that records activity entries
import { recordActivity } from "../activity.ts";

// imports the error that becomes a reply with its own status code
import { HttpError } from "../errors.ts";

// imports the function that checks the user's role on a project
import { requireProjectRole } from "../permissions.ts";

// imports the role names and the data type shared with the front end
import { getRoleWithArticle, ROLE_LABELS, type ProjectMember } from "../../../src/data/projects.ts";

// imports the functions that check the data the app sends
import { readMemberRole, readNewMember } from "../validation.ts";

// groups the member routes; index.ts places them under /api/members
export const memberRoutes = Router();

// reads one member of a project, joined with their account's name and email
// throws 404 if they aren't a member
async function findMember(
    client: PoolClient,
    projectId: string,
    userId: string,
): Promise<ProjectMember> {
    // JOIN combines each project_members row with the users row it points at
    const result = await client.query<ProjectMember>(
        `SELECT m.project_id AS "projectId", m.user_id AS "userId", u.name, u.email, m.role
         FROM project_members m
         JOIN users u ON u.id = m.user_id
         WHERE m.project_id = $1 AND m.user_id = $2`,
        [projectId, userId],
    );

    const member = result.rows[0];

    if (!member) {
        throw new HttpError(404, "Member not found.");
    }

    return member;
}

// POST /api/members/:projectId: adds someone to a project by their account's email
// sends back the new member and the activity entry
memberRoutes.post("/:projectId", async (request, response) => {
    const { email, role } = readNewMember(request.body);
    const projectId = request.params.projectId;
    const user = response.locals.user;

    const saved = await withTransaction(async (client) => {
        await requireProjectRole(client, projectId, user, "admin");

        const account = await client.query<{ id: string }>(
            "SELECT id FROM users WHERE email = $1",
            [email],
        );

        const newUserId = account.rows[0]?.id;

        if (!newUserId) {
            throw new HttpError(404, "No FrameForge account uses that email.");
        }

        // ON CONFLICT DO NOTHING skips the insert if they're already a member, instead of failing
        const inserted = await client.query(
            `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3)
             ON CONFLICT DO NOTHING`,
            [projectId, newUserId, role],
        );

        if (inserted.rowCount === 0) {
            throw new HttpError(409, "That person is already a member of this project.");
        }

        const member = await findMember(client, projectId, newUserId);

        const activity = await recordActivity(
            client,
            user,
            projectId,
            "added",
            member.name,
            `as ${ROLE_LABELS[role]}`,
        );

        return { member, activity };
    });

    response.status(201).json(saved);
});

// PATCH /api/members/:projectId/:userId: changes a member's role
// sends back the updated member and the activity entry
memberRoutes.patch("/:projectId/:userId", async (request, response) => {
    const role = readMemberRole(request.body);
    const { projectId, userId } = request.params;
    const user = response.locals.user;

    const saved = await withTransaction(async (client) => {
        await requireProjectRole(client, projectId, user, "admin");

        const before = await findMember(client, projectId, userId);

        if (before.role === "owner") {
            throw new HttpError(403, "The project owner's role can't be changed.");
        }

        await client.query(
            "UPDATE project_members SET role = $3 WHERE project_id = $1 AND user_id = $2",
            [projectId, userId, role],
        );

        const activity = await recordActivity(
            client,
            user,
            projectId,
            "made",
            before.name,
            getRoleWithArticle(role),
        );

        return { member: { ...before, role }, activity };
    });

    response.json(saved);
});

// DELETE /api/members/:projectId/:userId: removes a member from a project
// administrators can remove anyone except the owner; any member can remove themselves (leave)
// sends back the activity entry
memberRoutes.delete("/:projectId/:userId", async (request, response) => {
    const { projectId, userId } = request.params;
    const user = response.locals.user;
    const isLeaving = userId === user.id;

    const activity = await withTransaction(async (client) => {
        // leaving only needs membership; removing someone else needs an administrator
        await requireProjectRole(client, projectId, user, isLeaving ? "viewer" : "admin");

        const member = await findMember(client, projectId, userId);

        if (member.role === "owner") {
            throw new HttpError(
                403,
                isLeaving
                    ? "The owner can't leave their own project."
                    : "The project owner can't be removed.",
            );
        }

        // the member's tasks in this project stay, but are no longer assigned to anyone
        await client.query(
            "UPDATE tasks SET assignee_id = NULL WHERE project_id = $1 AND assignee_id = $2",
            [projectId, userId],
        );

        await client.query("DELETE FROM project_members WHERE project_id = $1 AND user_id = $2", [
            projectId,
            userId,
        ]);

        // removes their notifications about this project, which they can no longer open
        await client.query("DELETE FROM notifications WHERE project_id = $1 AND user_id = $2", [
            projectId,
            userId,
        ]);

        return isLeaving
            ? recordActivity(client, user, projectId, "left", "the project")
            : recordActivity(client, user, projectId, "removed", member.name, "from the project");
    });

    response.json(activity);
});