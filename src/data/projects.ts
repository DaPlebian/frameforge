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

// defines the possible statuses a project can have
export type ProjectStatus = "In Progress" | "Planning" | "Completed";

// describes the information that every task must contain
export type TaskStatus = "To Do" | "In Progress" | "Completed";

// defines the possible task priorities
export type TaskPriority = "Low" | "Medium" | "High";

// describes the information that every project must contain
export interface Project {
    id: number;
    name: string;
    description: string;
    category: string;
    progress: number;
    status: ProjectStatus;
    deadline: string;
}

// describes the informatoin that every task must contain
export interface Task {
    id: number;
    title: string;
    projectId: number;
    priority: TaskPriority;
    status: TaskStatus;
    dueDate: string;
}

// sample projects loaded when no saved projects exist
export const projects: Project[] = [
    {
        id: 1,
        name: "Animated Short Film",
        description: "A stylized 3D animated short film.",
        category: "Animation",
        progress: 65,
        status: "In Progress",
        deadline: "Dec 18, 2026",
    },

    {
        id: 2,
        name: "Indie Game Prototype",
        description: "Developing a playable game prototype.",
        category: "Game Development",
        progress: 30,
        status: "In Progress",
        deadline: "Jan 12, 2027",
    },

    {
        id: 3,
        name: "Environment Design",
        description: "Creating a collection of 3D environments.",
        category: "3D Art",
        progress: 85,
        status: "In Progress",
        deadline: "Dec 10, 2026",
    },

    {
        id: 4,
        name: "Portfolio Website",
        description: "Planning a personal creative portfolio.",
        category: "Web Design",
        progress: 0,
        status: "Planning",
        deadline: "Feb 05, 2027",
    },
];

// sample tasks loaded when no saved tasks exist
export const tasks: Task[] = [
    {
        id: 1,
        title: "Finish character modeling",
        projectId: 1,
        priority: "High",
        status: "In Progress",
        dueDate: "Dec 03",
    },

    {
        id: 2,
        title: "Create player movement system",
        projectId: 2,
        priority: "High",
        status: "To Do",
        dueDate: "Dec 05",
    },

    {
        id: 3,
        title: "Finalize environment lighting",
        projectId: 3,
        priority: "Medium",
        status: "In Progress",
        dueDate: "Dec 06",
    },

    {
        id: 4,
        title: "Research website layouts",
        projectId: 4,
        priority: "Low",
        status: "Completed",
        dueDate: "Nov 28",
    },
];
