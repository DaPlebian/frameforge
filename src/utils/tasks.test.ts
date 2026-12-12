/*
    tasks.test.ts

    Purpose:
    Tests the task calculations in tasks.ts and the role check in projects.ts.
*/

// imports the test tools
import { describe, expect, it } from "vitest";

// imports the helpers being tested
import { getCompletionPercentage, sortUnfinishedFirst } from "./tasks";
import { hasRole, type Task, type TaskStatus } from "../data/projects";

// builds a task with the given ID, status, and due date (every other field gets a simple value)
function makeTask(id: string, status: TaskStatus, dueDate = "2026-12-10"): Task {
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
        status,
        startDate: "2026-12-01",
        dueDate,
    };
}

describe("getCompletionPercentage", () => {
    it("is 0 when there are no tasks, instead of dividing by zero", () => {
        expect(getCompletionPercentage([])).toBe(0);
    });

    it("rounds to a whole percentage", () => {
        const tasks = [
            makeTask("a", "Completed"),
            makeTask("b", "In Progress"),
            makeTask("c", "Not Started"),
        ];

        // 1 of 3 is 33.33...%, shown as 33
        expect(getCompletionPercentage(tasks)).toBe(33);
    });
});

describe("sortUnfinishedFirst", () => {
    it("puts unfinished tasks first, each group by due date", () => {
        const tasks = [
            makeTask("done early", "Completed", "2026-12-01"),
            makeTask("late", "In Progress", "2026-12-20"),
            makeTask("soon", "Not Started", "2026-12-05"),
        ];

        const sorted = sortUnfinishedFirst(tasks);

        expect(sorted.map((task) => task.id)).toEqual(["soon", "late", "done early"]);

        // the original list is left in its order (the helper sorts a copy)
        expect(tasks[0].id).toBe("done early");
    });
});

describe("hasRole", () => {
    it("allows the minimum role and every role above it", () => {
        expect(hasRole("contributor", "contributor")).toBe(true);
        expect(hasRole("owner", "admin")).toBe(true);
    });

    it("refuses roles below the minimum", () => {
        expect(hasRole("viewer", "contributor")).toBe(false);
        expect(hasRole("admin", "owner")).toBe(false);
    });
});