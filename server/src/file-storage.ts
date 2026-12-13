/*
    file-storage.ts

    Purpose:
    Keeps uploaded files: in Cloudflare R2 once FrameForge is deployed, or in a folder
    on this computer while developing.

    Responsibilities:
    - Save a new file, using its ID as its name.
    - Send a file back to the browser, and check that it is still there.
    - Delete files that are no longer needed.

    Note:
    The database only keeps information ABOUT each file (the files table). The files
    themselves live here. Only this module knows where they are, so the routes work the
    same way whichever place is used. Setting R2_ENDPOINT in .env switches to R2.
*/

// imports the tools for creating folders, writing, checking, and deleting files
import { access, mkdir, rm, writeFile } from "node:fs/promises";

// imports the tool for joining folder and file names correctly on every system
import path from "node:path";

// imports the tool that turns a file: address into a normal path
import { fileURLToPath } from "node:url";

// imports the type of an Express response
import type { Response } from "express";

// imports the client that signs each request with the R2 keys, so R2 knows it's from FrameForge
import { AwsClient } from "aws4fetch";

// the R2 account's address (https://<account ID>.r2.cloudflarestorage.com) and its two keys
// (all empty while developing)
const R2_ENDPOINT = process.env.R2_ENDPOINT;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID ?? "";
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY ?? "";

// the R2 bucket (a top-level folder) the files are kept in
const BUCKET = process.env.R2_BUCKET ?? "uploads";

// true once deployed: R2_ENDPOINT is only set on the hosted server
const useR2 = Boolean(R2_ENDPOINT);

// stops straight away if the address is set but the keys that unlock it aren't
if (useR2 && (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY)) {
    throw new Error(
        "R2_ENDPOINT is set, so R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY must be too.",
    );
}

// signs requests the way R2 expects ("s3" and "auto" are what R2's S3-style API asks for)
const r2 = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    service: "s3",
    region: "auto",
});

// the folder used while developing, inside the server folder: "uploads", unless
// UPLOAD_FOLDER in the .env file names another (the tests use their own, "uploads-test")
const UPLOAD_FOLDER = fileURLToPath(
    new URL(`../${process.env.UPLOAD_FOLDER ?? "uploads"}/`, import.meta.url),
);

// creates the folder the first time the server starts (only when it's being used)
if (!useR2) {
    await mkdir(UPLOAD_FOLDER, { recursive: true });
}

// returns where a file is kept on disk while developing
// (the ID always comes from the database, never straight from a request, so it's safe to use)
function getFilePath(fileId: string): string {
    return path.join(UPLOAD_FOLDER, fileId);
}

// sends a signed request to the bucket (objectPath: "/<file ID>" for one file, or "" for the bucket)
async function storageRequest(
    method: string,
    objectPath: string,
    options: { body?: BodyInit; contentType?: string } = {},
): Promise<globalThis.Response> {
    return r2.fetch(`${R2_ENDPOINT}/${BUCKET}${objectPath}`, {
        method,
        headers: options.contentType ? { "Content-Type": options.contentType } : {},
        body: options.body,
    });
}

// throws an error with R2's explanation, so the server log shows what went wrong
async function failStorageRequest(action: string, response: globalThis.Response): Promise<never> {
    const reason = await response.text();
    throw new Error(`R2 could not ${action} (${response.status}): ${reason}`);
}

// saves a new file's contents (refuses to replace a file that already exists)
export async function saveFile(fileId: string, contents: Buffer, type: string) {
    if (useR2) {
        // PUT saves the bytes under the file's ID (always a new UUID, so nothing is replaced)
        const response = await storageRequest("PUT", `/${fileId}`, {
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
    if (useR2) {
        // HEAD asks for a file's details without its contents
        const response = await storageRequest("HEAD", `/${fileId}`);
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
    if (useR2) {
        const stored = await storageRequest("GET", `/${fileId}`);

        if (stored.status === 404) return false;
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

    if (useR2) {
        // deletes them all at the same time, one request each (R2 answers 204 even for a file
        // that's already gone)
        const responses = await Promise.all(
            fileIds.map((fileId) => storageRequest("DELETE", `/${fileId}`)),
        );

        for (const response of responses) {
            if (!response.ok) await failStorageRequest("delete a file", response);
        }
        return;
    }

    for (const fileId of fileIds) {
        await rm(getFilePath(fileId), { force: true });
    }
}

// deletes every uploaded file (used by npm run db:reset, which empties the database too)
export async function deleteAllFiles() {
    if (useR2) {
        // lists up to 1000 files at a time, and deletes them, until none are left
        while (true) {
            const response = await storageRequest("GET", "?list-type=2");
            if (!response.ok) await failStorageRequest("list the files", response);

            // the list is XML: each file's name is inside <Key>...</Key>
            const xml = await response.text();
            const fileIds = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((match) => match[1]);
            if (fileIds.length === 0) return;

            await deleteFiles(fileIds);
        }
    }

    await rm(UPLOAD_FOLDER, { recursive: true, force: true });
    await mkdir(UPLOAD_FOLDER, { recursive: true });
}