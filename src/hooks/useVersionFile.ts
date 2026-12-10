/*
    useVersionFile.ts

    Purpose:
    Keeps track of the file chosen for a new asset version, and uploads it.

    Responsibilities:
    - Remember whether the user is uploading a file or typing a path or link.
    - Check a chosen file straight away, and explain any problem.
    - Upload the file when the form is submitted, reporting its progress.
    - Give back the file details the version is saved with.

    Note:
    A custom hook is a function whose name starts with "use" and which calls React's own hooks.
    The New Asset form and the Add Version form both call it, so they share this logic
    without repeating it.
*/

// imports React's useState hook
import { useState } from "react";

// imports the function that uploads a file, and the error the server explains
import { ServerError, uploadFile } from "../data/api";

// imports the VersionDetails type
import type { VersionDetails } from "../data/projects";

// imports the check that runs before a file is uploaded
import { checkFileBeforeUpload } from "../utils/files";

// the two ways of giving a version its file
export type FileMode = "upload" | "location";

// describes the file details a version is saved with
export type ChosenFile = Pick<VersionDetails, "fileLocation" | "file">;

// keeps track of a version's file for the given project
export function useVersionFile(projectId: string) {
    // whether the user is uploading a file or typing a location
    const [mode, setMode] = useState<FileMode>("upload");

    // the file chosen from the user's computer (null until one is chosen)
    const [file, setFile] = useState<File | null>(null);

    // the typed path or link
    const [location, setLocation] = useState("");

    // how much of the file has been sent, from 0 to 100 (null when no upload is running)
    const [progress, setProgress] = useState<number | null>(null);

    // what went wrong, shown under the file picker (null when nothing has)
    const [error, setError] = useState<string | null>(null);

    // switches between uploading and typing a location, clearing any old message
    function changeMode(newMode: FileMode) {
        setMode(newMode);
        setError(null);
    }

    // remembers a chosen file, and checks it straight away
    function chooseFile(newFile: File | null) {
        setFile(newFile);
        setError(newFile ? checkFileBeforeUpload(newFile) : null);
    }

    // uploads the chosen file (or uses the typed location),
    // and returns the version's file details, or null if something went wrong
    async function upload(): Promise<ChosenFile | null> {
        if (mode === "location") {
            if (!location.trim()) {
                setError("Enter a file path or link.");
                return null;
            }

            return { fileLocation: location.trim(), file: null };
        }

        if (!file) {
            setError("Choose a file to upload, or switch to Path or Link.");
            return null;
        }

        // stops a file that already failed the checks above
        const problem = checkFileBeforeUpload(file);
        if (problem) {
            setError(problem);
            return null;
        }

        setError(null);
        setProgress(0);

        try {
            const uploaded = await uploadFile(projectId, file, setProgress);
            return { fileLocation: uploaded.file.name, file: uploaded.file };
        } catch (uploadError) {
            console.error("Could not upload the file:", uploadError);

            setError(
                uploadError instanceof ServerError
                    ? `The upload failed: ${uploadError.message}`
                    : "The upload failed. Check that the server is running, then try again.",
            );

            return null;
        } finally {
            // runs whether the upload worked or not
            setProgress(null);
        }
    }

    return {
        mode,
        changeMode,
        file,
        chooseFile,
        location,
        setLocation,
        progress,
        error,
        upload,

        // true while a file is being sent (the form's buttons are disabled meanwhile)
        isUploading: progress !== null,
    };
}

// describes everything useVersionFile returns, so components can receive it as a prop
export type VersionFile = ReturnType<typeof useVersionFile>;