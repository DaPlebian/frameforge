/*
    projects.ts

    Purpose:
    The API routes that save projects.

    Responsibilities:
    - Create a project together with its template stages, with its creator as the owner.
    - Update a project's details (administrators and the owner only).
    - Delete a project, which the database deletes everything in, and its uploaded files
      (the owner only).
    - Record creating and updating a project in the activity history.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the transaction helper
import { withTransaction } from "../db.ts";

// imports the function that records activity entries
import { recordActivity } from "../activity.ts";

// imports the functions that check the user's role before a change
import { requireProjectRole } from "../permissions.ts";

// imports the check that refuses changes made from an out-of-date copy
import { checkRevision } from "../revisions.ts";

// imports the function that deletes files from disk
import { deleteFiles } from "../file-storage.ts";

// imports the functions that check the data the app sends
import { readNewProject, readProject } from "../validation.ts";

// groups the project routes; index.ts places them under /api/projects
export const projectRoutes = Router();

// POST /api/projects: creates a project and its stages, and sends back the activity entry
projectRoutes.post("/", async (request, response) => {
    const { project, stages } = readNewProject(request.body);

    const activity = await withTransaction(async (client) => {
        await client.query(
            `INSERT INTO projects (id, name, description, category, status, start_date, deadline)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
                project.id,
                project.name,
                project.description,
                project.category,
                project.status,
                project.startDate,
                project.deadline,
            ],
        );

        // the person who creates a project is its owner
        await client.query(
            "INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, 'owner')",
            [project.id, response.locals.user.id],
        );

        for (const stage of stages) {
            await client.query(
                `INSERT INTO stages (id, project_id, name, description, position)
                 VALUES ($1, $2, $3, $4, $5)`,
                [stage.id, project.id, stage.name, stage.description, stage.order],
            );
        }

        return recordActivity(
            client,
            response.locals.user,
            project.id,
            "created project",
            project.name,
        );
    });

    // 201 means "created"
    response.status(201).json(activity);
});

// PUT /api/projects/:id: replaces a project's details, and sends back the activity entry
projectRoutes.put("/:id", async (request, response) => {
    const project = readProject(request.body);
    const projectId = request.params.id;

    // becomes null if no project has this ID
    const activity = await withTransaction(async (client) => {
        await requireProjectRole(client, projectId, response.locals.user, "admin");
        await checkRevision(client, "projects", projectId, project.revision);

        const result = await client.query(
            `UPDATE projects
             SET name = $2, description = $3, category = $4, status = $5,
                 start_date = $6, deadline = $7, revision = revision + 1
             WHERE id = $1`,
            [
                projectId,
                project.name,
                project.description,
                project.category,
                project.status,
                project.startDate,
                project.deadline,
            ],
        );

        // rowCount is how many rows changed: 0 means no project has this ID
        if (result.rowCount === 0) return null;

        return recordActivity(
            client,
            response.locals.user,
            projectId,
            "updated project",
            project.name,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Project not found." });
        return;
    }

    response.json(activity);
});

// DELETE /api/projects/:id: deletes a project; ON DELETE CASCADE removes everything in it,
// including its activity history, so there is no entry to record
projectRoutes.delete("/:id", async (request, response) => {
    const fileIds = await withTransaction(async (client) => {
        await requireProjectRole(client, request.params.id, response.locals.user, "owner");

        // ON DELETE CASCADE removes the files' rows, so their IDs are read first
        const files = await client.query<{ id: string }>(
            "SELECT id FROM files WHERE project_id = $1",
            [request.params.id],
        );

        await client.query("DELETE FROM projects WHERE id = $1", [request.params.id]);
        return files.rows.map((file) => file.id);
    });

    // deletes the files from disk only once the database change is saved
    await deleteFiles(fileIds);

    // 204 means "done, and there's nothing to send back"
    response.sendStatus(204);
});