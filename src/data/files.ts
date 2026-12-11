/*
    files.ts

    Purpose:
    Describes uploaded files, and the rules every upload must follow.

    Responsibilities:
    - Define the information FrameForge keeps about each uploaded file.
    - List the file types FrameForge accepts, and the largest file it accepts.
    - Find a file's type from its name.
    - Decide which files a browser may show directly (images, video, audio, PDFs),
      and which are images that can be shown as thumbnails.

    Note:
    The server imports this file too, so the app and the server always agree on the rules.
*/

// describes an uploaded file (the file itself is stored on the server's disk, not in the database)
export interface StoredFile {
    // unique identifier (UUID), also the file's name on the server's disk
    id: string;

    // the ID of the project the file belongs to
    projectId: string;

    // the name it had on the uploader's computer (e.g. "hero_v003.blend")
    name: string;

    // the file's type, e.g. "image/png" (known as its MIME type)
    type: string;

    // its size in bytes
    size: number;

    // when it was uploaded, as an ISO timestamp
    createdAt: string;

    // the name of another file in the project with exactly the same contents, or null if none
    duplicateOf: string | null;

    // true when the file has gone missing from storage (checked when the data loads)
    missing: boolean;
}

// the largest file FrameForge accepts, in megabytes and in bytes
export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;

// every file extension FrameForge accepts, and the type it is sent with
// (SVG images are left out on purpose: they can contain scripts)
export const FILE_TYPES: Record<string, string> = {
    // images
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",

    // video
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",

    // audio
    wav: "audio/wav",
    mp3: "audio/mpeg",
    ogg: "audio/ogg",

    // 3D and other creative software files (the browser can only download these)
    blend: "application/octet-stream",
    fbx: "application/octet-stream",
    obj: "application/octet-stream",
    glb: "model/gltf-binary",
    gltf: "model/gltf+json",
    psd: "application/octet-stream",

    // documents and archives
    pdf: "application/pdf",
    txt: "text/plain",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    zip: "application/zip",
};

// returns a file name's extension in lowercase, without the dot ("" when it has none)
// e.g. "Hero_v003.BLEND" gives "blend"
export function getFileExtension(name: string): string {
    const dotIndex = name.lastIndexOf(".");
    return dotIndex === -1 ? "" : name.slice(dotIndex + 1).toLowerCase();
}

// returns the type FrameForge sends a file with, or null if FrameForge doesn't accept it
export function getFileType(name: string): string | null {
    const extension = getFileExtension(name);

    // Object.hasOwn only finds the extensions listed above, not names every object has
    // (e.g. "x.constructor" would otherwise find something)
    return Object.hasOwn(FILE_TYPES, extension) ? FILE_TYPES[extension] : null;
}

// checks whether a browser can show a file of this type itself, instead of only downloading it
export function canShowInBrowser(type: string): boolean {
    return (
        type.startsWith("image/") ||
        type.startsWith("video/") ||
        type.startsWith("audio/") ||
        type === "application/pdf"
    );
}

// checks whether a file is an image,  so it can shown as a thumbnail
export function isImageFile(file: StoredFile): boolean {
    return file.type.startsWith("image/");
}