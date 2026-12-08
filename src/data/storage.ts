/*
    storage.ts

    Purpose:
    Saves and loads all FrameForge data using the browser's localStorage.

    Responsibilities:
    - Load all saved data (projects, stages, tasks, assets, comments, and activity),
      or the sample data if nothing is saved.
    - Save all of that data.
    - Protect the app from missing or corrupted saved data.
    - Upgrade data saved by older versions of FrameForge.

    Note:
    This is the only file that knows how data is stored. In Phase 15, it will
    be changed to use the PostgreSQL backend, and the rest of the app will not
    need to change.
*/

// imports the sample data and the data types
import {
    sampleActivities,
    sampleAssets,
    sampleComments,
    sampleProjects,
    sampleStages,
    sampleTasks,
    type Activity,
    type Asset,
    type Comment,
    type Project,
    type Stage,
    type Task,
} from "./projects";

// imports the helper that creates a project's stages from a template
import { createStagesFromTemplate } from "./templates";

// the localStorage key all FrameForge data is saved under
const STORAGE_KEY = "frameforge-data";

// the key unreadable saved data is copied to, so it is never silently lost
const BACKUP_KEY = "frameforge-data-backup";

// the keys used by older versions of FrameForge, which saved projects and tasks separately
const OLD_PROJECTS_KEY = "frameforge-projects";
const OLD_TASKS_KEY = "frameforge-tasks";

/*
    The current version of FrameForge's saved data.
    Increase this by 1 whenever the shape of a saved project or task changes,
    and add a matching upgrade step to 'migrations' below.
*/
const CURRENT_VERSION = 10;

// describes all of the data the rest of the app works with
export interface FrameForgeData {
    projects: Project[];
    stages: Stage[];
    tasks: Task[];
    assets: Asset[];
    comments: Comment[];
    activities: Activity[];
}

/*
    Describes data as it is saved in localStorage.
    Its projects and tasks are 'unknown' because data saved by an older version
    may not match the current interfaces until it is upgraded.
    'stages' is optional because data saved before version 6 has none,
    'assets' is optional because data saved before version 8 has none,
    'comments' is optional because data saved before version 9 has none,
    and 'activities' is optional because data saved before version 10 has none.
*/
interface SavedData {
    version: number;
    projects: unknown[];
    stages?: unknown[];
    tasks: unknown[];
    assets?: unknown[];
    comments?: unknown[];
    activities?: unknown[];
}

// a saved project or task whose fields can be read and changed during an upgrade
type SavedRecord = Record<string, unknown>;

// the template whose stages each project category receives when upgrading to version 6
// categories not listed here receive the general template's stages
const CATEGORY_TEMPLATES: Record<string, string> = {
    Animation: "3d-animation",
    "3D Animation": "3d-animation",
    "2D Animation": "2d-animation",
    "Game Development": "game-development",
    "Visual Effects": "visual-effects",
};

/*
    Upgrade steps, one per version.
    'migrations[0]' upgrades version 0 data to version 1, 'migrations[1]' will
    upgrade version 1 to version 2, and so on.
*/
const migrations: Record<number, (data: SavedData) => SavedData> = {
    // version 0 -> 1: removes the unused 'progress' field from projects
    0: (data) => ({
        version: 1,
        projects: data.projects.map((project) => {
            const upgradedProject = { ...(project as SavedRecord) };
            delete upgradedProject.progress;
            return upgradedProject;
        }),
        tasks: data.tasks,
    }),

    // version 1 -> 2: renames the "To Do" task status to "Not Started"
    1: (data) => ({
        version: 2,
        projects: data.projects,
        tasks: data.tasks.map((task) => {
            const upgradedTask = { ...(task as SavedRecord) };

            if (upgradedTask.status === "To Do") {
                upgradedTask.status = "Not Started";
            }

            return upgradedTask;
        }),
    }),

    // version 2 -> 3: renames the "In Progress" project status to "Active"
    2: (data) => ({
        version: 3,
        projects: data.projects.map((project) => {
            const upgradedProject = { ...(project as SavedRecord) };

            if (upgradedProject.status === "In Progress") {
                upgradedProject.status = "Active";
            }

            return upgradedProject;
        }),
        tasks: data.tasks,
    }),

    // version 3 -> 4: adds start dates to projects, and descriptions and start dates to tasks
    3: (data) => ({
        version: 4,
        projects: data.projects.map((project) => {
            const upgradedProject = { ...(project as SavedRecord) };

            upgradedProject.startDate ??= upgradedProject.deadline;

            return upgradedProject;
        }),
        tasks: data.tasks.map((task) => {
            const upgradedTask = { ...(task as SavedRecord) };

            upgradedTask.description ??= "";
            upgradedTask.startDate ??= upgradedTask.dueDate;

            return upgradedTask;
        }),
    }),

    // version 4 -> 5: replaces number IDs with UUIDs and keeps every task linked to its project
    4: (data) => {
        // remembers which new ID replaced each old project ID
        const newProjectIds = new Map<unknown, string>();

        // gives every project a new ID, recording the change
        const projects = data.projects.map((project) => {
            const upgradedProject = { ...(project as SavedRecord) };
            const newId = crypto.randomUUID();

            newProjectIds.set(upgradedProject.id, newId);
            upgradedProject.id = newId;

            return upgradedProject;
        });

        // gives every task a new ID and points it to its project's new ID
        const tasks = data.tasks.map((task) => {
            const upgradedTask = { ...(task as SavedRecord) };

            upgradedTask.id = crypto.randomUUID();
            upgradedTask.projectId =
                newProjectIds.get(upgradedTask.projectId) ?? String(upgradedTask.projectId);

            return upgradedTask;
        });

        return { version: 5, projects, tasks };
    },

    // version 5 -> 6: adds production stages, giving each project the stages of the
    // template that matches its category, and leaves every existing task without a stage
    5: (data) => {
        // creates the stages for every project and joins them into one list
        const stages = data.projects.flatMap((project) => {
            const { id, category } = project as SavedRecord;
            const templateId = CATEGORY_TEMPLATES[String(category)] ?? "general";

            return createStagesFromTemplate(templateId, String(id));
        });

        // gives every task an empty stage
        const tasks = data.tasks.map((task) => ({ ...(task as SavedRecord), stageId: null }));

        return { version: 6, projects: data.projects, stages, tasks };
    },

    // version 6 -> 7: adds the task dependencies, starting every existing task with none
    6: (data) => ({
        ...data,
        version: 7,
        tasks: data.tasks.map((task) => ({ ...(task as SavedRecord), dependsOn: [] })),
    }),

    // version 7 -> 8: adds the asset library, starting with no assets
    7: (data) => ({
        ...data,
        version: 8,
        assets: [],
    }),

    // version 8 -> 9: adds comments, starting with none
    8: (data) => ({
        ...data,
        version: 9,
        comments: [],
    }),

    // version 9 -> 10: adds the activity history, starting empty
    9: (data) => ({
        ...data,
        version: 10,
        activities: [],
    }),
};

// upgrades saved data one version at a time until it reaches the current version
function upgradedData(data: SavedData): FrameForgeData {
    let upgraded = data;

    while (upgraded.version < CURRENT_VERSION) {
        upgraded = migrations[upgraded.version](upgraded);
    }

    // the upgraded data now matches the current interfaces
    return {
        projects: upgraded.projects as Project[],
        stages: (upgraded.stages ?? []) as Stage[],
        tasks: upgraded.tasks as Task[],
        assets: (upgraded.assets ?? []) as Asset[],
        comments: (upgraded.comments ?? []) as Comment[],
        activities: (upgraded.activities ?? []) as Activity[],
    };
}

// reads the saved data, converting the older two-key format if necessary
function readSavedData(): SavedData | null {
    const saved = localStorage.getItem(STORAGE_KEY);

    // data saved in the current format
    if (saved) {
        const data = JSON.parse(saved) as SavedData;

        // stops if the saved data is missing its project or task lists,
        // or has a stage, asset, comment, or activity list that is not actually a list
        if (
            !Array.isArray(data.projects) ||
            !Array.isArray(data.tasks) ||
            (data.stages !== undefined && !Array.isArray(data.stages)) ||
            (data.assets !== undefined && !Array.isArray(data.assets)) ||
            (data.comments !== undefined && !Array.isArray(data.comments)) ||
            (data.activities !== undefined && !Array.isArray(data.activities))
        ) {
            throw new Error("Saved data is missing its projects or tasks.");
        }

        return data;
    }

    // data saved by older versions under two separate keys (treated as version 0)
    const oldProjects = localStorage.getItem(OLD_PROJECTS_KEY);
    const oldTasks = localStorage.getItem(OLD_TASKS_KEY);

    if (oldProjects || oldTasks) {
        return {
            version: 0,
            projects: JSON.parse(oldProjects ?? "[]"),
            tasks: JSON.parse(oldTasks ?? "[]"),
        };
    }

    // nothing has been saved yet
    return null;
}

// loads all saved data, falling back to the sample data
export function loadData(): FrameForgeData {
    try {
        const savedData = readSavedData();

        if (savedData) {
            return upgradedData(savedData);
        }
    } catch (error) {
        // keeps a copy of the unreadable data before it gets replaced
        const unreadable = localStorage.getItem(STORAGE_KEY);

        if (unreadable) {
            localStorage.setItem(BACKUP_KEY, unreadable);
        }

        console.error(
            "FrameForge could not read its saved data. Loading the sample data instead.",
            error,
        );
    }

    return {
        projects: sampleProjects,
        stages: sampleStages,
        tasks: sampleTasks,
        assets: sampleAssets,
        comments: sampleComments,
        activities: sampleActivities,
    };
}

// saves all projects, stages, tasks, assets, and comments in the current format
export function saveData(data: FrameForgeData): void {
    const savedData: SavedData = {
        version: CURRENT_VERSION,
        projects: data.projects,
        stages: data.stages,
        tasks: data.tasks,
        assets: data.assets,
        comments: data.comments,
        activities: data.activities,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData));

    // removes the older two-key format now that the data is saved in the new one
    localStorage.removeItem(OLD_PROJECTS_KEY);
    localStorage.removeItem(OLD_TASKS_KEY);
}