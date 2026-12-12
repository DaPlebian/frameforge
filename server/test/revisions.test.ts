/*
    revisions.test.ts

    Purpose:
    Tests that a change made from an out-of-date copy is refused (Phase 18.2),
    so one person can't silently overwrite another's work.
*/

// imports the test tools
import { describe, expect, it } from "vitest";

// imports the test server tools
import { send, signIn, startTestServer } from "./helpers.ts";

// starts the API for this file's tests
startTestServer();

// loads one of the Short Film's tasks, as the given user sees it
async function loadTask(cookie: string, title: string) {
    const reply = await send("GET", "/api/data", { cookie });
    return reply.body.tasks.find((task: { title: string }) => task.title === title);
}

describe("editing at the same time", () => {
    it("refuses the second of two edits made from the same copy", async () => {
        const alex = await signIn("alex");
        const sam = await signIn("sam");

        // both open the same task, so both have the same revision
        const alexCopy = await loadTask(alex, "Finish character modeling");
        const samCopy = await loadTask(sam, "Finish character modeling");

        // Alex saves first, which raises the task's revision
        const first = await send("PUT", `/api/tasks/${alexCopy.id}`, {
            cookie: alex,
            body: { ...alexCopy, priority: "High" },
        });
        expect(first.status).toBe(200);

        // Sam's copy is now out of date, so his save is refused with 409 Conflict
        const second = await send("PUT", `/api/tasks/${samCopy.id}`, {
            cookie: sam,
            body: { ...samCopy, title: "Sam's new title" },
        });
        expect(second.status).toBe(409);

        // after reloading, Sam's save works, and Alex's change is still there
        const freshCopy = await loadTask(sam, "Finish character modeling");
        expect(freshCopy.priority).toBe("High");

        const third = await send("PUT", `/api/tasks/${freshCopy.id}`, {
            cookie: sam,
            body: { ...freshCopy, title: "Sam's new title" },
        });
        expect(third.status).toBe(200);
    });
});