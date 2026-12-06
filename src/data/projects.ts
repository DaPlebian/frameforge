/*
    projects.ts

    Purpose:
    Defines FrameForge's project and task data structures and
    provides the sample data shown on first launch.

    Responsibilities:
    - Define the structure of a project.
    - Define the structure of a task.
    - Provide sample projects and tasks.

    Note:
    The sample data is only used the first time FrameForge runs,
    before anything has been saved to localStorage. In Phase 15,
    projects and tasks will come from a database instead.
*/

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

// describes the information that every task must contain
export interface Task {
    // unique identifier (UUID)
    id: string;
    title: string;
    description: string;

    // the ID of the project this task belongs to
    projectId: string;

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

// sample tasks loaded when no saved tasks exist
export const sampleTasks: Task[] = [
        {
        id: crypto.randomUUID(),
        title: "Finish character modeling",
        description: "Complete the high-poly model of the main character and prepare it for retopology.",
        projectId: sampleProjectIds.shortFilm,
        priority: "High",
        status: "In Progress",
        startDate: "2026-11-20",
        dueDate: "2026-12-03",
    },

    {
        id: crypto.randomUUID(),
        title: "Create player movement system",
        description: "Implement walking, running, and jumping with responsive controls.",
        projectId: sampleProjectIds.shortFilm,
        priority: "High",
        status: "Not Started",
        startDate: "2026-11-30",
        dueDate: "2026-12-05",
    },

    {
        id: crypto.randomUUID(),
        title: "Finalize environment lighting",
        description: "Balance the key, fill, and ambient lights across all three environments.",
        projectId: sampleProjectIds.shortFilm,
        priority: "Medium",
        status: "In Progress",
        startDate: "2026-11-25",
        dueDate: "2026-12-06",
    },

    {
        id: crypto.randomUUID(),
        title: "Research website layouts",
        description: "Collect reference portfolios and note layouts that suit a creative showcase.",
        projectId: sampleProjectIds.shortFilm,
        priority: "Low",
        status: "Completed",
        startDate: "2026-11-21",
        dueDate: "2026-11-28",
    },
];
