/*
    dependencies.test.ts

    Purpose:
    Tests the task dependency helpers in dependencies.ts.

    How It Works:
    Each test builds a few small tasks, runs one helper on them, and checks the result
    with expect(...). "npm test" runs every *.test.ts file and reports any that fail.
*/

// imports the test tools: describe groups tests, it is one test, expect checks a result
import { describe, expect, it } from "vitest";

// imports the helpers being tested
import { getAllDependents, getBlockingTasks, isTaskBlocked } from "./dependencies";

// imports the Task type
import type { Task } from "../data/projects";

// builds a task for a test: only the ID is needed, and every other field gets a simple value
// (Partial<Task> means "some of a task's fields", which replace the simple values)
function makeTask(id: string, details: Partial<Task> = {}): Task {
    return {
        id,
        revision: 1,
        projectId: "project",
        stageId: null,
        assigneeId: null,
        title: `Task ${id}`,
        description: "",
        dependsOn: [],
        priority: "Medium",
        status: "Not Started",
        startDate: "2026-12-01",
        dueDate: "2026-12-10",
        ...details,
    };
}

describe("isTaskBlocked", () => {
    it("is blocked while a dependency is unfinished", () => {
        const script = makeTask("script", { status: "In Progress" });
        const storyboard = makeTask("storyboard", { dependsOn: ["script"] });

        expect(isTaskBlocked(storyboard, [script, storyboard])).toBe(true);
    });

    it("is not blocked once every dependency is completed", () => {
        const script = makeTask("script", { status: "Completed" });
        const storyboard = makeTask("storyboard", { dependsOn: ["script"] });

        expect(isTaskBlocked(storyboard, [script, storyboard])).toBe(false);
    });

    it("is never blocked when the task itself is completed", () => {
        const script = makeTask("script");
        const storyboard = makeTask("storyboard", { dependsOn: ["script"], status: "Completed" });

        expect(isTaskBlocked(storyboard, [script, storyboard])).toBe(false);
    });
});

describe("getBlockingTasks", () => {
    it("returns only the unfinished dependencies", () => {
        const script = makeTask("script", { status: "Completed" });
        const music = makeTask("music", { status: "Under Review" });
        const edit = makeTask("edit", { dependsOn: ["script", "music"] });

        // toEqual compares the contents, not whether they are the same object
        expect(getBlockingTasks(edit, [script, music, edit])).toEqual([music]);
    });
});

describe("getAllDependents", () => {
    it("finds tasks that wait directly and through other tasks", () => {
        const script = makeTask("script");
        const storyboard = makeTask("storyboard", { dependsOn: ["script"] });
        const animation = makeTask("animation", { dependsOn: ["storyboard"] });
        const music = makeTask("music");

        const dependents = getAllDependents(script, [script, storyboard, animation, music]);

        expect(dependents.map((task) => task.id)).toEqual(["storyboard", "animation"]);
    });

    it("stops instead of looping forever when tasks depend on each other", () => {
        const first = makeTask("first", { dependsOn: ["second"] });
        const second = makeTask("second", { dependsOn: ["first"] });

        expect(getAllDependents(first, [first, second]).map((task) => task.id)).toEqual([
            "first",
            "second",
        ]);
    });
});