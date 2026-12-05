/*
    storage.ts

    Purpose:
    Saves and loads all FrameForge data using the browser's localStorage.

    Responsibilities:
    - Load saved projects and tasks, or the sample data if nothing is saved.
    - Save projects and tasks.
    - Protect the app from missing or corrupted saved data.
    - Upgrade data saved by older versions of FrameForge.

    Note:
    This is the only file that knows how data is stored. In Phase 15, it will
    be changed to use the PostgreSQL backend, and the rest of the app will not
    need to change.
*/

// imports the sample data and the Project and Task types
import { sampleProjects, sampleTasks, type Project, type Task } from "./projects";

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
const CURRENT_VERSION = 5;

// describes the projects and tasks the rest of the app works with
export interface FrameForgeData {
    projects: Project[];
    tasks: Task[];
}

/*
    Describes data as it is saved in localStorage.
    Its projects and tasks are 'unknown' because data saved by an older version
    may not match the current Project and Task interfaces until it is upgraded.
*/
interface SavedData {
    version: number;
    projects: unknown[];
    tasks: unknown[];
}

// a saved project or task whose fields can be read and changed during an upgrade
type SavedRecord = Record<string, unknown>;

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

    // version 3 → 4: adds start dates to projects, and descriptions and start dates to tasks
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
        const tasks = data.tasks = data.tasks.map((task) => {
            const upgradedTask = { ...(task as SavedRecord) };

            upgradedTask.id = crypto.randomUUID();
            upgradedTask.projectId = 
                newProjectIds.get(upgradedTask.projectId) ?? String(upgradedTask.projectId);

            return upgradedTask;
        });

        return { version: 5, projects, tasks };
    },
};

// upgrades saved data one version at a time until it reaches the current version
function upgradedData(data: SavedData): FrameForgeData {
    let upgraded = data;

    while (upgraded.version < CURRENT_VERSION) {
        upgraded = migrations[upgraded.version](upgraded);
    }

    // the upgraded data now matches the current Project and Task interfaces
    return {
        projects: upgraded.projects as Project[],
        tasks: upgraded.tasks as Task[],
    };
}

// reads the saved data, converting the older two-key format if necessary
function readSavedData(): SavedData | null {
    const saved = localStorage.getItem(STORAGE_KEY);

    // data saved in the current format
    if (saved) {
        const data = JSON.parse(saved) as SavedData;

        // stops if the saved data is missing its project or task lists
        if (!Array.isArray(data.projects) || !Array.isArray(data.tasks)) {
            throw new Error("Saved data is missing its project or tasks.");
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

// loads all saved projects and tasks, falling back to the sample data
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

    return { projects: sampleProjects, tasks: sampleTasks };
}

// saves all projects and tasks in the current format
export function saveData(data: FrameForgeData): void {
    const savedData: SavedData = {
        version: CURRENT_VERSION,
        projects: data.projects,
        tasks: data.tasks,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData));

    // removes the older two-key format now that the data is saved in the new one
    localStorage.removeItem(OLD_PROJECTS_KEY);
    localStorage.removeItem(OLD_TASKS_KEY);
}
