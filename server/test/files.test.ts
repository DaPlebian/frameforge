/*
    files.test.ts

    Purpose:
    Tests uploading and downloading files, so a change to where files are kept
    (a folder while developing, Supabase Storage once deployed) can't break them unnoticed.
*/

// imports the test tools
import { beforeAll, describe, expect, it } from "vitest";

// imports the test server tools
import { download, send, signIn, startTestServer, upload } from "./helpers.ts";

// starts the API for this file's tests
startTestServer();

// the "Animated Short Film" project's ID, looked up before the tests
let shortFilmId = "";

beforeAll(async () => {
    const alex = await signIn("alex");
    const reply = await send("GET", "/api/data", { cookie: alex });

    shortFilmId = reply.body.projects.find(
        (project: { name: string }) => project.name === "Animated Short Film",
    ).id;
});

describe("files", () => {
    it("sends back exactly the bytes that were uploaded", async () => {
        const jordan = await signIn("jordan");
        const contents = Buffer.from("pretend these are the bytes of an image");

        const saved = await upload(jordan, shortFilmId, "storyboard.png", contents);
        expect(saved.status).toBe(201);

        // Riley is only a viewer, but viewers can still open the project's files
        const riley = await signIn("riley");
        const file = await download(riley, saved.body.id);

        expect(file.status).toBe(200);
        expect(file.type).toBe("image/png");
        expect(file.contents.equals(contents)).toBe(true);
    });

    it("refuses an upload from a viewer", async () => {
        const riley = await signIn("riley");

        const reply = await upload(riley, shortFilmId, "notes.png", Buffer.from("nope"));

        expect(reply.status).toBe(403);
    });
});