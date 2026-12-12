/*
    file-storage.ts

    Purpose:
    Keeps uploaded files on the server's disk, in the server/uploads folder.

    Responsibilities:
    - Save a new file, using its ID as its name on disk.
    - Find a file's location, and check that it is still there.
    - Delete files that are no longer needed.

    Note:
    The database only keeps information ABOUT each file (the files table). The files
    themselves live here. Only this module touches the folder, so moving the files to
    a storage service later (Phase 18) only means changing this one file.
*/

// imports the tools for creating folders, writing, checking, and deleting files
import { access, mkdir, rm, writeFile } from "node:fs/promises";

// imports the tool for joining folder and file names correctly on every system
import path from "node:path";

// imports the tool that turns a file: address into a normal path
import { fileURLToPath } from "node:url";

// the folder uploaded files are kept in, inside the server folder: "uploads", unless
// UPLOAD_FOLDER in the .env file names another (the tests use their own, "uploads-test")
const UPLOAD_FOLDER = fileURLToPath(
    new URL(`../${process.env.UPLOAD_FOLDER ?? "uploads"}/`, import.meta.url),
);

// creates the folder the first time the server starts (does nothing if it already exists)
await mkdir(UPLOAD_FOLDER, { recursive: true });

// returns where a file is kept on disk
// (the ID always comes from the database, never straight from a request, so it's safe to use)
export function getFilePath(fileId: string): string {
    return path.join(UPLOAD_FOLDER, fileId);
}

// saves a new file's contents ("wx" refuses to replace a file that already exists)
export async function saveFile(fileId: string, contents: Buffer) {
    await writeFile(getFilePath(fileId), contents, { flag: "wx" });
}

// checks whether a file is still on disk
export async function fileExists(fileId: string): Promise<boolean> {
    try {
        await access(getFilePath(fileId));
        return true;
    } catch {
        return false;
    }
}

// deletes files from disk (a file that's already gone is skipped)
export async function deleteFiles(fileIds: string[]) {
    for (const fileId of fileIds) {
        await rm(getFilePath(fileId), { force: true });
    }
}

// deletes every uploaded file (used by npm run db:reset, which empties the database too)
export async function deleteAllFiles() {
    await rm(UPLOAD_FOLDER, { recursive: true, force: true });
    await mkdir(UPLOAD_FOLDER, { recursive: true });
}