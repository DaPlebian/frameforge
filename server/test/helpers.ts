/*
    helpers.ts

    Purpose:
    Shared tools for the API tests.

    Responsibilities:
    - Start the API on a free port before a test file's tests, and stop it afterwards.
    - Send requests to it, as a signed-in sample user or as nobody.
    - Upload and download files.
    - Sign in as one of the sample accounts.
*/

// imports the function that waits for an event, and the types of a server and its address
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// imports the functions that run code before and after a test file's tests
import { afterAll, beforeAll } from "vitest";

// imports the API application and the database connection pool
import { app } from "../src/app.ts";
import { pool } from "../src/db.ts";

// the running test server, and the address its requests go to
let server: Server;
let baseUrl = "";

// starts the API before the calling file's tests and stops it after them
export function startTestServer() {
    beforeAll(async () => {
        // port 0 asks the system for any free port, so the tests never clash with npm run dev
        server = app.listen(0);
        await once(server, "listening");

        const { port } = server.address() as AddressInfo;
        baseUrl = `http://localhost:${port}`;
    });

    afterAll(async () => {
        server.close();

        // closes the database connections, so the test run can finish
        await pool.end();
    });
}

// describes the reply to a test request
export interface TestReply {
    status: number;

    // the JSON the server sent back, or null if it sent none (e.g. 204 No Content)
    // ("any" lets the tests read any field without describing every reply's type)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: any;

    // the session cookie the server set, if any (e.g. "frameforge_session=abc123")
    cookie: string | null;
}

// sends a request to the test server and returns its reply
// (cookie: the signed-in user's session cookie; leave it out to send the request as nobody)
export async function send(
    method: string,
    path: string,
    options: { cookie?: string; body?: unknown } = {},
): Promise<TestReply> {
    const response = await fetch(baseUrl + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(options.cookie ? { Cookie: options.cookie } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    const isJson = response.headers.get("content-type")?.includes("application/json");

    return {
        status: response.status,
        body: isJson ? await response.json() : null,

        // keeps only "name=value", dropping settings like "; Path=/; HttpOnly"
        cookie: response.headers.get("set-cookie")?.split(";")[0] ?? null,
    };
}

// uploads a file's contents to a project, as the signed-in user, and returns the reply
export async function upload(
    cookie: string,
    projectId: string,
    name: string,
    contents: Buffer,
): Promise<TestReply> {
    // the details go in the address, as the app sends them (URLSearchParams encodes them safely)
    const query = new URLSearchParams({ projectId, name });

    const response = await fetch(`${baseUrl}/api/files?${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream", Cookie: cookie },
        body: new Uint8Array(contents),
    });

    return { status: response.status, body: await response.json(), cookie: null };
}

// downloads a file, as the signed-in user, and returns the status, type, and contents
export async function download(cookie: string, fileId: string) {
    const response = await fetch(`${baseUrl}/api/files/${fileId}`, { headers: { Cookie: cookie } });

    return {
        status: response.status,
        type: response.headers.get("content-type"),
        contents: Buffer.from(await response.arrayBuffer()),
    };
}

// signs in as a sample account (alex, sam, jordan, or riley) and returns their session cookie
export async function signIn(name: "alex" | "sam" | "jordan" | "riley"): Promise<string> {
    const reply = await send("POST", "/api/auth/signin", {
        body: { email: `${name}@frameforge.test`, password: "frameforge123" },
    });

    if (reply.status !== 200 || !reply.cookie) {
        throw new Error(`Signing in as ${name} failed with status ${reply.status}.`);
    }

    return reply.cookie;
}