/*
    api.ts

    Purpose:
    Talks to the FrameForge server.

    Responsibilities:
    - Load all of FrameForge's data from the server.
    - Turn a failed request into an error the app can show.
*/

// imports the type describing all of FrameForge's data
import type { FrameForgeData } from "./projects";

// describes where loading the data is up to
export type LoadStatus = "loading" | "ready" | "error";

// asks the server for all of FrameForge's data
export async function fetchData(): Promise<FrameForgeData> {
    // sends the request; Vite passes anything starting with /api on to the server
    const response = await fetch("/api/data");

    // fetch only fails by itself when the server can't be reached at all,
    // so an error reply (like 500) has to be checked for here
    if (!response.ok) {
        throw new Error(`The server replied with status ${response.status}.`);
    }

    // reads the reply's JSON text back into objects
    return response.json();
}
