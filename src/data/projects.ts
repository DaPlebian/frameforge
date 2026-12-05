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
    id: number;
    name: string;
    description: string;
    category: string;
    status: ProjectStatus;
    // stored as "YYYY-MM-DD"
    deadline: string;
}

// describes the informatoin that every task must contain
export interface Task {
    id: number;
    title: string;
    projectId: number;
    priority: TaskPriority;
    status: TaskStatus;
    // stored as "YYYY-MM-DD"
    dueDate: string;
}

// sample projects loaded when no saved projects exist
export const sampleProjects: Project[] = [
    {
        id: 1,
        name: "Animated Short Film",
        description: "A stylized 3D animated short film.",
        category: "Animation",
        status: "Active",
        deadline: "2026-12-18",
    },

    {
        id: 2,
        name: "Indie Game Prototype",
        description: "Developing a playable game prototype.",
        category: "Game Development",
        status: "Active",
        deadline: "2027-01-12",
    },

    {
        id: 3,
        name: "Environment Design",
        description: "Creating a collection of 3D environments.",
        category: "3D Art",
        status: "Active",
        deadline: "2026-12-10",
    },

    {
        id: 4,
        name: "Portfolio Website",
        description: "Planning a personal creative portfolio.",
        category: "Web Design",
        status: "Planning",
        deadline: "2027-02-05",
    },
];

// sample tasks loaded when no saved tasks exist
export const sampleTasks: Task[] = [
    {
        id: 1,
        title: "Finish character modeling",
        projectId: 1,
        priority: "High",
        status: "In Progress",
        dueDate: "2026-12-03",
    },

    {
        id: 2,
        title: "Create player movement system",
        projectId: 2,
        priority: "High",
        status: "Not Started",
        dueDate: "2026-12-05",
    },

    {
        id: 3,
        title: "Finalize environment lighting",
        projectId: 3,
        priority: "Medium",
        status: "In Progress",
        dueDate: "2026-12-06",
    },

    {
        id: 4,
        title: "Research website layouts",
        projectId: 4,
        priority: "Low",
        status: "Completed",
        dueDate: "2026-11-28",
    },
];
