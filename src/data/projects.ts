/*
    projects.ts

    Purpose:
    Defines FrameForge's project and task data structures and
    provides the sample data shown on first launch.

    Responsibilities:
    - Define the structure of a project.
    - Define the structure of a production stage.
    - Define the structure of a task.
    - Provide sample projects, stages, tasks.

    Note:
    The sample data is only used the first time FrameForge runs,
    before anything has been saved to localStorage. In Phase 15,
    projects and tasks will come from a database instead.
*/

// imports the helper that creates a project's stages from a template
import { createStagesFromTemplate } from "./templates";

// lists every possible project status, in the order a project usually moves through them
export const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Completed", "Archived"] as const;

// defines the possible project statuses using the list above
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

// lists every possible task status, in workflow order
export const TASK_STATUSES = [
    "Not Started",
    "In Progress",
    "Under Review",
    "Revision Required",
    "Completed",
] as const;

// defines the possible task statuses using the list above
export type TaskStatus = (typeof TASK_STATUSES)[number];

// lists every possible task priority, from lowest to highest
export const TASK_PRIORITIES = ["Low", "Medium", "High"] as const;

// defines the possible task priorities using the list above
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

// describes the information that every project must contain
export interface Project {
    // unique identifier (UUID)
    id: string;
    name: string;
    description: string;
    category: string;
    status: ProjectStatus;

    // stored as "YYYY-MM-DD"
    startDate: string;

    // stored as "YYYY-MM-DD"
    deadline: string;
}

// describes a production stage: one step of a project's pipeline (e.g. "Modeling")
export interface Stage {
    // unique identifier (UUID)
    id: string;

    // the ID of the project this stage belongs to
    projectId: string;

    name: string;
    description: string;

    // position in the pipeline, starting at 0 for the first stage
    order: number;
}

// describes the parts of a stage the user fills in: its name and description
export type StageDetails = Pick<Stage, "name" | "description">;

// describes the information that every task must contain
export interface Task {
    // unique identifier (UUID)
    id: string;
    title: string;
    description: string;

    // the ID of the project this task belongs to
    projectId: string;

    // the ID of the production stage this task belongs to, or null if it has none
    stageId: string | null;

    // the IDs of the tasks (in the same project) that must be completed before this one
    dependsOn: string[];

    priority: TaskPriority;
    status: TaskStatus;

    // stored as "YYYY-MM-DD"
    startDate: string;

    // stored as "YYYY-MM-DD"
    dueDate: string;
}

// creates the sample project IDs first, so the sample tasks can refer to them
const sampleProjectIds = {
    shortFilm: crypto.randomUUID(),
    gamePrototype: crypto.randomUUID(),
    environments: crypto.randomUUID(),
    portfolio: crypto.randomUUID(),
};

// sample projects loaded when no saved projects exist
export const sampleProjects: Project[] = [
    {
        id: sampleProjectIds.shortFilm,
        name: "Animated Short Film",
        description: "A stylized 3D animated short film.",
        category: "Animation",
        status: "Active",
        startDate: "2026-11-02",
        deadline: "2026-12-18",
    },

    {
        id: sampleProjectIds.gamePrototype,
        name: "Indie Game Prototype",
        description: "Developing a playable game prototype.",
        category: "Game Development",
        status: "Active",
        startDate: "2026-11-06",
        deadline: "2027-01-12",
    },

    {
        id: sampleProjectIds.environments,
        name: "Environment Design",
        description: "Creating a collection of 3D environments.",
        category: "3D Art",
        status: "Active",
        startDate: "2026-10-26",
        deadline: "2026-12-10",
    },

    {
        id: sampleProjectIds.portfolio,
        name: "Portfolio Website",
        description: "Planning a personal creative portfolio.",
        category: "Web Design",
        status: "Planning",
        startDate: "2026-12-14",
        deadline: "2027-02-05",
    },
];

// creates each sample project's stages from the template that suits it
const sampleProjectStages = {
    shortFilm: createStagesFromTemplate("3d-animation", sampleProjectIds.shortFilm),
    gamePrototype: createStagesFromTemplate("game-development", sampleProjectIds.gamePrototype),
    environments: createStagesFromTemplate("general", sampleProjectIds.environments),
    portfolio: createStagesFromTemplate("general", sampleProjectIds.portfolio),
};

// sample stages loaded when no saved stages exist
export const sampleStages: Stage[] = [
    ...sampleProjectStages.shortFilm,
    ...sampleProjectStages.gamePrototype,
    ...sampleProjectStages.environments,
    ...sampleProjectStages.portfolio,
];

// creates the sample task IDs that other sample tasks depend on
const sampleTaskIds = {
    characterModel: crypto.randomUUID(),
};

// sample tasks loaded when no saved tasks exist
export const sampleTasks: Task[] = [
    {
        id: sampleTaskIds.characterModel,
        title: "Finish character modeling",
        description:
            "Complete the high-poly model of the main character and prepare it for retopology.",
        projectId: sampleProjectIds.shortFilm,
        // the "Modeling" stage
        stageId: sampleProjectStages.shortFilm[2].id,
        dependsOn: [],
        priority: "High",
        status: "In Progress",
        startDate: "2026-11-20",
        dueDate: "2026-12-03",
    },

    {
        id: crypto.randomUUID(),
        title: "Rig the main character",
        description: "Build the skeleton and controls so the character is ready for animation.",
        projectId: sampleProjectIds.shortFilm,
        // the "Rigging" stage
        stageId: sampleProjectStages.shortFilm[4].id,
        // can't start until the character model is finished
        dependsOn: [sampleTaskIds.characterModel],
        priority: "High",
        status: "Not Started",
        startDate: "2026-12-04",
        dueDate: "2026-12-12",
    },

    {
        id: crypto.randomUUID(),
        title: "Create player movement system",
        description: "Implement walking, running, and jumping with responsive controls.",
        projectId: sampleProjectIds.gamePrototype,
        // the "Prototyping" stage
        stageId: sampleProjectStages.gamePrototype[1].id,
        dependsOn: [],
        priority: "High",
        status: "Not Started",
        startDate: "2026-11-30",
        dueDate: "2026-12-05",
    },

    {
        id: crypto.randomUUID(),
        title: "Finalize environment lighting",
        description: "Balance the key, fill, and ambient lights across all three environments.",
        projectId: sampleProjectIds.environments,
        // the "Production" stage
        stageId: sampleProjectStages.environments[1].id,
        dependsOn: [],
        priority: "Medium",
        status: "In Progress",
        startDate: "2026-11-25",
        dueDate: "2026-12-06",
    },

    {
        id: crypto.randomUUID(),
        title: "Research website layouts",
        description: "Collect reference portfolios and note layouts that suit a creative showcase.",
        projectId: sampleProjectIds.portfolio,
        // the "Planning" stage
        stageId: sampleProjectStages.portfolio[0].id,
        dependsOn: [],
        priority: "Low",
        status: "Completed",
        startDate: "2026-11-21",
        dueDate: "2026-11-28",
    },
];
