/*
    file-storage.ts

    Purpose:
    Keeps uploaded files: in Supabase Storage once FrameForge is deployed, or in a folder
    on this computer while developing.

    Responsibilities:
    - Save a new file, using its ID as its name.
    - Send a file back to the browser, and check that it is still there.
    - Delete files that are no longer needed.

    Note:
    The database only keeps information ABOUT each file (the files table). The files
    themselves live here. Only this module knows where they are, so the routes work the
    same way whichever place is used. Setting SUPABASE_URL in .env switches to Supabase.
*/

// imports the tools for creating folders, writing, checking, and deleting files
import { access, mkdir, rm, writeFile } from "node:fs/promises";

// imports the tool for joining folder and file names correctly on every system
import path from "node:path";

// imports the tool that turns a file: address into a normal path
import { fileURLToPath } from "node:url";

// imports the type of an Express response
import type { Response } from "express";

// the Supabase project's address and secret key (both empty while developing)
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY ?? "";

// the Supabase Storage bucket (a top-level folder) the files are kept in
const BUCKET = process.env.SUPABASE_BUCKET ?? "uploads";

// true once deployed: SUPABASE_URL is only set on the hosted server
const useSupabase = Boolean(SUPABASE_URL);

// stops straight away if the address is set but the key that unlocks it isn't
if (useSupabase && !SUPABASE_SECRET_KEY) {
    throw new Error("SUPABASE_URL is set, so SUPABASE_SECRET_KEY must be set too.");
}

// the folder used while developing, inside the server folder: "uploads", unless
// UPLOAD_FOLDER in the .env file names another (the tests use their own, "uploads-test")
const UPLOAD_FOLDER = fileURLToPath(
    new URL(`../${process.env.UPLOAD_FOLDER ?? "uploads"}/`, import.meta.url),
);

// creates the folder the first time the server starts (only when it's being used)
if (!useSupabase) {
    await mkdir(UPLOAD_FOLDER, { recursive: true });
}

// returns where a file is kept on disk while developing
// (the ID always comes from the database, never straight from a request, so it's safe to use)
function getFilePath(fileId: string): string {
    return path.join(UPLOAD_FOLDER, fileId);
}

// sends a request to the Supabase Storage API (path: e.g. "/object/uploads/<file ID>")
async function storageRequest(
    method: string,
    apiPath: string,
    options: { body?: BodyInit; contentType?: string } = {},
): Promise<globalThis.Response> {
    const response = await fetch(`${SUPABASE_URL}/storage/v1${apiPath}`, {
        method,
        headers: {
            // the secret key proves the request comes from FrameForge's server
            apikey: SUPABASE_SECRET_KEY,

            // older "service_role" keys are JWTs (they start with "eyJ"), and also go here
            ...(SUPABASE_SECRET_KEY.startsWith("eyJ")
                ? { Authorization: `Bearer ${SUPABASE_SECRET_KEY}` }
                : {}),

            ...(options.contentType ? { "Content-Type": options.contentType } : {}),
        },
        body: options.body,
    });

    return response;
}

// Supabase answers a missing file with 404, or with 400 and the 404 inside the message
function isMissing(response: globalThis.Response): boolean {
    return response.status === 404 || response.status === 400;
}

// throws an error with Supabase's explanation, so the server log shows what went wrong
async function failStorageRequest(action: string, response: globalThis.Response): Promise<never> {
    const reason = await response.text();
    throw new Error(`Supabase Storage could not ${action} (${response.status}): ${reason}`);
}

// saves a new file's contents (refuses to replace a file that already exists)
export async function saveFile(fileId: string, contents: Buffer, type: string) {
    if (useSupabase) {
        const response = await storageRequest("POST", `/object/${BUCKET}/${fileId}`, {
            // a copy of the bytes in the form fetch accepts
            body: new Uint8Array(contents),
            contentType: type,
        });

        if (!response.ok) await failStorageRequest("save a file", response);
        return;
    }

    // "wx" refuses to replace a file that already exists
    await writeFile(getFilePath(fileId), contents, { flag: "wx" });
}

// checks whether a file is still in storage
export async function fileExists(fileId: string): Promise<boolean> {
    if (useSupabase) {
        // HEAD asks for a file's details without its contents
        const response = await storageRequest("HEAD", `/object/${BUCKET}/${fileId}`);
        return response.ok;
    }

    try {
        await access(getFilePath(fileId));
        return true;
    } catch {
        return false;
    }
}

// sends a file to the browser with the given headers, and returns false if it's missing
export async function sendStoredFile(
    response: Response,
    fileId: string,
    headers: Record<string, string>,
): Promise<boolean> {
    if (useSupabase) {
        const stored = await storageRequest("GET", `/object/${BUCKET}/${fileId}`);

        if (isMissing(stored)) return false;
        if (!stored.ok) await failStorageRequest("read a file", stored);

        // passes the contents on to the browser
        response.set(headers).send(Buffer.from(await stored.arrayBuffer()));
        return true;
    }

    if (!(await fileExists(fileId))) return false;

    // sendFile also lets the browser ask for part of a file, so videos can skip ahead
    response.sendFile(getFilePath(fileId), { headers });
    return true;
}

// deletes files (a file that's already gone is skipped)
export async function deleteFiles(fileIds: string[]) {
    if (fileIds.length === 0) return;

    if (useSupabase) {
        // one request deletes a list of files ("prefixes" is Supabase's name for their paths)
        const response = await storageRequest("DELETE", `/object/${BUCKET}`, {
            body: JSON.stringify({ prefixes: fileIds }),
            contentType: "application/json",
        });

        if (!response.ok) await failStorageRequest("delete files", response);
        return;
    }

    for (const fileId of fileIds) {
        await rm(getFilePath(fileId), { force: true });
    }
}

// deletes every uploaded file (used by npm run db:reset, which empties the database too)
export async function deleteAllFiles() {
    if (useSupabase) {
        // lists up to 1000 files at a time, and deletes them, until none are left
        while (true) {
            const response = await storageRequest("POST", `/object/list/${BUCKET}`, {
                body: JSON.stringify({ prefix: "", limit: 1000, offset: 0 }),
                contentType: "application/json",
            });

            if (!response.ok) await failStorageRequest("list the files", response);

            const files: { name: string }[] = await response.json();
            if (files.length === 0) return;

            await deleteFiles(files.map((file) => file.name));
        }
    }

    await rm(UPLOAD_FOLDER, { recursive: true, force: true });
    await mkdir(UPLOAD_FOLDER, { recursive: true });
}