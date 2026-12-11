/*
    files.ts

    Purpose:
    Helper functions for showing and checking files in the app.

    Responsibilities:
    - Write a file's size in a readable way (e.g. "2.4 MB").
    - List the accepted file types for a file picker.
    - Check a chosen file before it is uploaded, so the user hears about a problem straight away.
    - Give the address an uploaded file is opened or downloaded from.
*/

// imports the upload rules shared with the server
import {
    FILE_TYPES,
    getFileExtension,
    getFileType,
    MAX_FILE_SIZE,
    MAX_FILE_SIZE_MB,
} from "../data/files";

// returns the address an uploaded file is opened or downloaded from
export function getFileAddress(fileId: string): string {
    return `/api/files/${fileId}`;
}

// writes a size in bytes as B, KB, or MB (e.g. 2516582 gives "2.4 MB")
export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// the accepted extensions, written the way a file picker's "accept" setting needs them
// (e.g. ".png,.jpg,.jpeg,...")
export const ACCEPTED_FILE_TYPES = Object.keys(FILE_TYPES)
    .map((extension) => `.${extension}`)
    .join(",");

// checks a chosen file against the upload rules, and returns what's wrong (or null if nothing is)
// the server checks again, since the app's checks can be skipped
export function checkFileBeforeUpload(file: File): string | null {
    if (!getFileType(file.name)) {
        const extension = getFileExtension(file.name);

        return `${extension ? `.${extension} files` : "Files without an extension"} can't be uploaded.`;
    }

    if (file.size === 0) {
        return "This file is empty.";
    }

    if (file.size > MAX_FILE_SIZE) {
        return `This file is ${formatFileSize(file.size)}. The limit is ${MAX_FILE_SIZE_MB} MB.`;
    }

    return null;
}