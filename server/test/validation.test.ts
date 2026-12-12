/*
    validation.test.ts

    Purpose:
    Tests the checks in validation.ts directly, without the API or the database.
*/

// imports the test tools
import { describe, expect, it } from "vitest";

// imports the checks being tested
import { readSignUp, readTask } from "../src/validation.ts";

// a task with valid details, which each test changes one thing in
const validTask = {
    id: "3f2b8c1e-5d4a-4c1b-9e2f-0a1b2c3d4e5f",
    revision: 1,
    projectId: "0a1b2c3d-5d4a-4c1b-9e2f-3f2b8c1e4e5f",
    stageId: null,
    assigneeId: null,
    title: "Animate the opening",
    description: "",
    dependsOn: [],
    priority: "High",
    status: "Not Started",
    startDate: "2026-12-14",
    dueDate: "2026-12-17",
};

describe("readTask", () => {
    it("accepts a valid task", () => {
        expect(readTask(validTask).title).toBe("Animate the opening");
    });

    it("refuses a date that doesn't exist", () => {
        // toThrow checks that the function throws an error containing this text
        expect(() => readTask({ ...validTask, dueDate: "2026-02-30" })).toThrow("not a real date");
    });

    it("refuses a due date before the start date", () => {
        expect(() => readTask({ ...validTask, dueDate: "2026-12-01" })).toThrow(
            "The due date can't be before the start date.",
        );
    });

    it("refuses a task that depends on itself", () => {
        expect(() => readTask({ ...validTask, dependsOn: [validTask.id] })).toThrow(
            "A task can't depend on itself.",
        );
    });

    it("refuses a status that isn't one of the choices", () => {
        expect(() => readTask({ ...validTask, status: "Done" })).toThrow(
            "Task status must be one of",
        );
    });
});

describe("readSignUp", () => {
    it("tidies the name and email", () => {
        const details = readSignUp({
            name: "  Sam Patel  ",
            email: " SAM@FrameForge.test ",
            password: "frameforge123",
        });

        expect(details).toEqual({
            name: "Sam Patel",
            email: "sam@frameforge.test",
            password: "frameforge123",
        });
    });
});