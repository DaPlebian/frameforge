/*
    permissions.test.ts

    Purpose:
    Tests that each user only sees their own projects, and can only make the changes
    their role on a project allows.

    The sample accounts' roles on the "Animated Short Film" project:
    Alex is the owner, Sam an admin, Jordan a contributor, and Riley a viewer.
    Sam isn't a member of "Indie Game Prototype" at all.
*/

// imports the test tools
import { beforeAll, describe, expect, it } from "vitest";

// imports the test server tools
import { send, signIn, startTestServer } from "./helpers.ts";

// starts the API for this file's tests
startTestServer();

// the sample projects' IDs (they are new each time the database is reset)
let shortFilmId = "";
let gamePrototypeId = "";

// looks the IDs up once, before the tests, from the data Alex (a member of both) can see
beforeAll(async () => {
    const alex = await signIn("alex");
    const reply = await send("GET", "/api/data", { cookie: alex });

    // finds a project's ID by its name
    const findId = (name: string) =>
        reply.body.projects.find((project: { name: string }) => project.name === name).id;

    shortFilmId = findId("Animated Short Film");
    gamePrototypeId = findId("Indie Game Prototype");
});

// builds a new task for a project, with a new ID
function newTask(projectId: string) {
    return {
        id: crypto.randomUUID(),
        revision: 1,
        projectId,
        stageId: null,
        assigneeId: null,
        title: "Test task",
        description: "",
        dependsOn: [],
        priority: "Low",
        status: "Not Started",
        startDate: "2026-12-14",
        dueDate: "2026-12-16",
    };
}

describe("seeing projects", () => {
    it("only sends the projects the user is a member of", async () => {
        const sam = await signIn("sam");
        const reply = await send("GET", "/api/data", { cookie: sam });

        const names = reply.body.projects.map((project: { name: string }) => project.name);

        expect(names).toContain("Animated Short Film");
        expect(names).not.toContain("Indie Game Prototype");
    });
});

describe("changing tasks", () => {
    it("lets a contributor add a task", async () => {
        const jordan = await signIn("jordan");
        const reply = await send("POST", "/api/tasks", {
            cookie: jordan,
            body: newTask(shortFilmId),
        });

        expect(reply.status).toBe(201);
    });

    it("refuses a viewer with 403", async () => {
        const riley = await signIn("riley");
        const reply = await send("POST", "/api/tasks", {
            cookie: riley,
            body: newTask(shortFilmId),
        });

        expect(reply.status).toBe(403);
    });

    it("answers someone outside the project with 404, as if it didn't exist", async () => {
        const sam = await signIn("sam");
        const reply = await send("POST", "/api/tasks", {
            cookie: sam,
            body: newTask(gamePrototypeId),
        });

        expect(reply.status).toBe(404);
    });
});

describe("deleting projects", () => {
    it("refuses everyone but the owner, even an admin", async () => {
        const sam = await signIn("sam");
        const reply = await send("DELETE", `/api/projects/${shortFilmId}`, { cookie: sam });

        expect(reply.status).toBe(403);
    });
});