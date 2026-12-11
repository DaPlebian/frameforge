/*
    files.ts

    Purpose:
    The API routes that upload and send files.

    Responsibilities:
    - Accept a file for a project, check its type and size, and save it.
    - Spot an upload with exactly the same contents as a file already in the project.
    - Send a file back, but only to members of its project.
    - Report a file that is missing from storage.
*/

// imports Express, for its raw-body reader, and the tool for grouping related routes
import express, { Router } from "express";

// imports the tool for calculating a file's hash
import { createHash } from "node:crypto";

// imports the transaction helper
import { withTransaction } from "../db.ts";

// imports the functions that check the user's role
import { requireItemRole, requireProjectRole } from "../permissions.ts";

// imports the functions that keep files on disk
import { fileExists, getFilePath, saveFile } from "../file-storage.ts";

// imports the function that checks an upload
import { readFileUpload } from "../validation.ts";

// imports the upload rules and the file type shared with the front end
import { canShowInBrowser, MAX_FILE_SIZE, type StoredFile } from "../../../src/data/files.ts";

// groups the file routes; index.ts places them under /api/files
export const fileRoutes = Router();

// reads a request body as raw bytes (a Buffer) instead of JSON, up to the size limit
// (only for requests sent as "application/octet-stream", meaning "a file")
const readFileBody = express.raw({ type: "application/octet-stream", limit: MAX_FILE_SIZE });

// POST /api/files?projectId=...&name=...: saves a file and sends back its details
// readFileBody runs first, so request.body holds the file's bytes
fileRoutes.post("/", readFileBody, async (request, response) => {
    const upload = readFileUpload(request.query, request.body);

    // a SHA-256 hash of the contents: two files with the same contents always get the same hash
    const hash = createHash("sha256").update(upload.contents).digest("hex");

    const saved = await withTransaction(async (client) => {
        await requireProjectRole(client, upload.projectId, response.locals.user, "contributor");

        // looks for a file in this project with exactly the same contents
        const duplicate = await client.query<{ name: string }>(
            "SELECT name FROM files WHERE project_id = $1 AND hash = $2 LIMIT 1",
            [upload.projectId, hash],
        );

        // the new row has every detail except the two worked out separately
        const result = await client.query<Omit<StoredFile, "duplicateOf" | "missing">>(
            `INSERT INTO files (project_id, uploaded_by, name, type, size, hash)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, project_id AS "projectId", name, type, size, created_at AS "createdAt"`,
            [
                upload.projectId,
                response.locals.user.id,
                upload.name,
                upload.type,
                upload.contents.length,
                hash,
            ],
        );

        // a duplicate is still saved
        // the app only warns about it
        const file: StoredFile = {
            ...result.rows[0],
            duplicateOf: duplicate.rows[0]?.name ?? null,
            missing: false,
        };

        // saves the file itself last: if writing it fails, the transaction undoes the new row too
        await saveFile(file.id, upload.contents);

        return file;
    });

    response.status(201).json(saved);
});

// GET /api/files/:id: sends a file to a member of its project
fileRoutes.get("/:id", async (request, response) => {
    const file = await withTransaction(async (client) => {
        await requireItemRole(client, "files", request.params.id, response.locals.user, "viewer");

        const result = await client.query<Pick<StoredFile, "id" | "name" | "type">>(
            "SELECT id, name, type FROM files WHERE id = $1",
            [request.params.id],
        );

        return result.rows[0];
    });

    // the database still knows about the file, but it's gone from the disk
    if (!(await fileExists(file.id))) {
        response.status(404).json({ error: "This file is missing from storage." });
        return;
    }

    // images, video, audio, and PDFs open in the browser; everything else downloads
    const disposition = canShowInBrowser(file.type) ? "inline" : "attachment";

    response.sendFile(getFilePath(file.id), {
        headers: {
            // the type comes from FrameForge's own list, never from what the uploader claimed
            "Content-Type": file.type,

            // the original name, encoded so any characters are safe in a header
            "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.name)}`,

            // stops the browser from guessing a different type from the contents
            "X-Content-Type-Options": "nosniff",
        },
    });
});