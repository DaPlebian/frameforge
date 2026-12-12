/*
    projects.ts

    Purpose:
    Defines FrameForge's project and task data structures and
    provides the sample data shown on first launch.

    Responsibilities:
    - Define the structure of a project.
    - Define the structure of a production stage.
    - Define the structure of a task.
    - Define the structure of an asset and its versions.
    - Define the strucutre of a comment.
    - Define the structure of  an activity history entry.
    - Provide sample projects, stages, tasks, assets, comments, and activity.

    Note:
    The sample data is only used the first time FrameForge runs,
    before anything has been saved to localStorage. In Phase 15,
    projects and tasks will come from a database instead.
*/

// imports the helper that creates a project's stages from a template
import { createStagesFromTemplate } from "./templates.ts";

// imports the type that describes an uploaded file
import type { StoredFile } from "./files.ts";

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

// lists every kind of asset a project can contain
export const ASSET_CATEGORIES = [
    "3D Model",
    "Texture",
    "Animation",
    "Audio",
    "Concept Art",
    "Storyboard",
    "Script",
    "Reference",
    "Documentation",
] as const;

// defines the possible asset categories using the list above
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

// lists every possible asset status, in the order an asset usually moves through them
export const ASSET_STATUSES = [
    "Placeholder",
    "In Production",
    "Awaiting Review",
    "Approved",
    "Archived",
] as const;

// defines the possible asset statuses using the list above
export type AssetStatus = (typeof ASSET_STATUSES)[number];

// describes the information that every project must contain
export interface Project {
    // unique identifier (UUID)
    id: string;

    // counts saved changes, starting at 1 (a save made from an older revision is refused)
    revision: number;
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

    // counts saved changes, starting at 1 (a save made from an older revision is refused)
    revision: number;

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

    // counts saved changes, starting at 1 (a save made from an older revision is refused)
    revision: number;
    title: string;
    description: string;

    // the ID of the project this task belongs to
    projectId: string;

    // the ID of the production stage this task belongs to, or null if it has none
    stageId: string | null;

    // the user ID of the project member doing this task, or null if nobody is assigned
    assigneeId: string | null;

    // the IDs of the tasks (in the same project) that must be completed before this one
    dependsOn: string[];

    priority: TaskPriority;
    status: TaskStatus;

    // stored as "YYYY-MM-DD"
    startDate: string;

    // stored as "YYYY-MM-DD"
    dueDate: string;
}

// describes one saved version of an asset (e.g. version 2 of a character model)
export interface AssetVersion {
    // 1 for the first version, 2 for the second, and so on
    number: number;

    // where this version's file is kept: a file path or a link
    // (for an uploaded file, the file's name)
    fileLocation: string;

    // the uploaded file, or null when fileLocation is a typed path or link
    file: StoredFile | null;

    // what changed in this version
    note: string;

    // stored as "YYYY-MM-DD"
    createdAt: string;
}

// describes the information that every asset must contain
export interface Asset {
    // unique identifier (UUID)
    id: string;

    // counts saved changes, starting at 1 (a save made from an older revision is refused)
    revision: number;

    // the ID of the project this asset belongs to
    projectId: string;

    // the ID of the production stage this asset belongs to, or null if it has none
    stageId: string | null;

    // the IDs of the tasks (in the same project) this asset is used in
    taskIds: string[];

    name: string;
    description: string;
    category: AssetCategory;

    // the name of the person who made the asset (becomes a user account in Phase 16)
    creator: string;

    // the status of the newest version
    status: AssetStatus;

    // every version, oldest first: the last one is the newest
    versions: AssetVersion[];

    // the number of the most recently approved version, or null if none has been approved
    approvedVersion: number | null;

    // stored as "YYYY-MM-DD"
    updatedAt: string;
}

// describes the parts of an asset the user fills in on the asset form
export type AssetDetails = Pick<
    Asset,
    "name" | "description" | "category" | "creator" | "stageId" | "taskIds" | "status"
>;

// describes the parts of a version the user fills in: its file and what changed
export type VersionDetails = Pick<AssetVersion, "fileLocation" | "file" | "note">;

// the kinds of things a comment can be attached to
export type CommentTarget = "task" | "asset";

// describes a comment left on a task or an asset
export interface Comment {
    // unique identifier (UUID)
    id: string;

    // the ID of the project the commented task or asset belongs to
    projectId: string;

    // what the comment is attached to: its kind, and its ID
    targetType: CommentTarget;
    targetId: string;

    // the ID of the account that wrote it (null if that account has been deleted)
    authorId: string | null;

    // the name of the person who wrote it, as it was when they wrote it
    author: string;

    text: string;

    // the date and time it was posted, as an ISO timestamp (e.g. "2026-12-08T15:42:10.000Z")
    createdAt: string;
}

// describes the parts of a comment the page provides (App adds the ID, author, and time)
export type CommentDetails = Pick<Comment, "projectId" | "targetType" | "targetId" | "text">;

// describes a FrameForge account (the password never leaves the server)
export interface User {
    id: string;
    name: string;
    email: string;
}

// lists every project role, from least to most access
export const PROJECT_ROLES = ["viewer", "contributor", "admin", "owner"] as const;

// defines the possible project roles using the list above
export type ProjectRole = (typeof PROJECT_ROLES)[number];

// the roles a member can be given (a project's only owner is the person who created it)
export const ASSIGNABLE_ROLES = PROJECT_ROLES.filter((role) => role !== "owner");

// the name shown for each role
export const ROLE_LABELS: Record<ProjectRole, string> = {
    viewer: "Viewer",
    contributor: "Contributor",
    admin: "Administrator",
    owner: "Owner",
};

// checks whether a role allows at least as much as another
// (e.g. an admin can do everything a contributor can, so hasRole("admin", "contributor") is true)
export function hasRole(role: ProjectRole, minimum: ProjectRole): boolean {
    return PROJECT_ROLES.indexOf(role) >= PROJECT_ROLES.indexOf(minimum);
}

// returns a role's name with "a" or "an" in front (e.g. "a Viewer", "an Administrator")
export function getRoleWithArticle(role: ProjectRole): string {
    const label = ROLE_LABELS[role];
    return /^[AEIOU]/.test(label) ? `an ${label}` : `a ${label}`;
}

// describes one person's place in a project
export interface ProjectMember {
    projectId: string;
    userId: string;

    // the member's name and email, from their account
    name: string;
    email: string;

    role: ProjectRole;
}

// describes one entry in the activity history: something a person did, and when
// e.g. "You moved Rig the main character to In Progress"
export interface Activity {
    // unique identifier (UUID)
    id: string;

    // the ID of the project it happened in
    projectId: string;

    // the name of the person who did it (becomes a user account in Phase 16)
    author: string;

    // what they did, written to come before the item's name (e.g. "moved", "approved version 2 of")
    action: string;

    // the name of the stage, task, asset, or project it happened to, as it was at that moment
    targetName: string;

    // anything that comes after the name (e.g. "to In Progress"), or "" when nothing does
    detail: string;

    // the date and time it happened, as an ISO timestamp
    createdAt: string;
}

// the kinds of notification, which decide each one's icon
export const NOTIFICATION_KINDS = [
    "assigned",
    "task_updated",
    "comment",
    "version_added",
    "deadline",
] as const;

// one of the kinds of notification (e.g. "assigned")
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

// describes one notification: a message for one person about something that concerns them
// (named UserNotification because browsers already have a type called Notification)
export interface UserNotification {
    // unique identifier (UUID)
    id: string;

    // the project it is about
    projectId: string;

    kind: NotificationKind;

    // what it is about: a task or an asset, and its ID
    targetType: CommentTarget;
    targetId: string;

    // the message, e.g. 'Sam Patel assigned you "Rig the main character".'
    message: string;

    // false until the user opens it, or marks every notification as read
    read: boolean;

    // the date and time it was created, as an ISO timestamp
    createdAt: string;
}

// describes all of FrameForge's data together (what the server sends when the app loads)
export interface FrameForgeData {
    projects: Project[];
    members: ProjectMember[];
    stages: Stage[];
    tasks: Task[];
    assets: Asset[];
    comments: Comment[];
    activities: Activity[];
}

// creates the sample account IDs first, so sample comments can point at their authors
const sampleUserIds = {
    alex: crypto.randomUUID(),
    sam: crypto.randomUUID(),
    jordan: crypto.randomUUID(),
    riley: crypto.randomUUID(),
};

// the sample accounts created by "npm run db:reset"
// (their shared password is set in server/src/reset-db.ts)
export const sampleUsers: User[] = [
    { id: sampleUserIds.alex, name: "Alex Morgan", email: "alex@frameforge.test" },
    { id: sampleUserIds.sam, name: "Sam Patel", email: "sam@frameforge.test" },
    { id: sampleUserIds.jordan, name: "Jordan Lee", email: "jordan@frameforge.test" },
    { id: sampleUserIds.riley, name: "Riley Chen", email: "riley@frameforge.test" },
];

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
        revision: 1,
        name: "Animated Short Film",
        description: "A stylized 3D animated short film.",
        category: "Animation",
        status: "Active",
        startDate: "2026-11-02",
        deadline: "2026-12-18",
    },

    {
        id: sampleProjectIds.gamePrototype,
        revision: 1,
        name: "Indie Game Prototype",
        description: "Developing a playable game prototype.",
        category: "Game Development",
        status: "Active",
        startDate: "2026-11-06",
        deadline: "2027-01-12",
    },

    {
        id: sampleProjectIds.environments,
        revision: 1,
        name: "Environment Design",
        description: "Creating a collection of 3D environments.",
        category: "3D Art",
        status: "Active",
        startDate: "2026-10-26",
        deadline: "2026-12-10",
    },

    {
        id: sampleProjectIds.portfolio,
        revision: 1,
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
        revision: 1,
        title: "Finish character modeling",
        description:
            "Complete the high-poly model of the main character and prepare it for retopology.",
        projectId: sampleProjectIds.shortFilm,
        // the "Modeling" stage
        stageId: sampleProjectStages.shortFilm[2].id,
        assigneeId: sampleUserIds.jordan,
        dependsOn: [],
        priority: "High",
        status: "In Progress",
        startDate: "2026-11-20",
        dueDate: "2026-12-03",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        title: "Rig the main character",
        description: "Build the skeleton and controls so the character is ready for animation.",
        projectId: sampleProjectIds.shortFilm,
        // the "Rigging" stage
        stageId: sampleProjectStages.shortFilm[4].id,
        assigneeId: sampleUserIds.sam,
        // can't start until the character model is finished
        dependsOn: [sampleTaskIds.characterModel],
        priority: "High",
        status: "Not Started",
        startDate: "2026-12-04",
        dueDate: "2026-12-12",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        title: "Create player movement system",
        description: "Implement walking, running, and jumping with responsive controls.",
        projectId: sampleProjectIds.gamePrototype,
        // the "Prototyping" stage
        stageId: sampleProjectStages.gamePrototype[1].id,
        assigneeId: sampleUserIds.alex,
        dependsOn: [],
        priority: "High",
        status: "Not Started",
        startDate: "2026-11-30",
        dueDate: "2026-12-05",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        title: "Finalize environment lighting",
        description: "Balance the key, fill, and ambient lights across all three environments.",
        projectId: sampleProjectIds.environments,
        // the "Production" stage
        stageId: sampleProjectStages.environments[1].id,
        assigneeId: sampleUserIds.sam,
        dependsOn: [],
        priority: "Medium",
        status: "In Progress",
        startDate: "2026-11-25",
        dueDate: "2026-12-06",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        title: "Research website layouts",
        description: "Collect reference portfolios and note layouts that suit a creative showcase.",
        projectId: sampleProjectIds.portfolio,
        // the "Planning" stage
        stageId: sampleProjectStages.portfolio[0].id,
        assigneeId: sampleUserIds.alex,
        dependsOn: [],
        priority: "Low",
        status: "Completed",
        startDate: "2026-11-21",
        dueDate: "2026-11-28",
    },
];

// creates the sample asset IDs that the sample comments refer to
const sampleAssetIds = {
    characterModel: crypto.randomUUID(),
};

// sample assets loaded when no saved assets exist
export const sampleAssets: Asset[] = [
    {
        id: sampleAssetIds.characterModel,
        revision: 1,
        projectId: sampleProjectIds.shortFilm,
        // the "Modeling" stage
        stageId: sampleProjectStages.shortFilm[2].id,
        // used in the character modeling task
        taskIds: [sampleTaskIds.characterModel],
        name: "Main Character Model",
        description: "The high-poly 3D model of the film's main character.",
        category: "3D Model",
        creator: "Jordan Lee",
        status: "Awaiting Review",
        versions: [
            {
                number: 1,
                file: null,
                fileLocation: "models/hero_v001.blend",
                note: "Blockout of the main shapes and proportions.",
                createdAt: "2026-11-24",
            },
            {
                number: 2,
                file: null,
                fileLocation: "models/hero_v002.blend",
                note: "Added facial detail and clothing.",
                createdAt: "2026-12-02",
            },
        ],
        // version 2 is waiting for review, so version 1 is still the approved one
        approvedVersion: 1,
        updatedAt: "2026-12-02",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        projectId: sampleProjectIds.shortFilm,
        // the "Pre-production" stage
        stageId: sampleProjectStages.shortFilm[0].id,
        taskIds: [],
        name: "Character Concept Sheet",
        description: "Front, side, and back views of the main character.",
        category: "Concept Art",
        creator: "Sam Patel",
        status: "Approved",
        versions: [
            {
                number: 1,
                file: null,
                fileLocation: "concept/hero_sheet_v001.png",
                note: "First complete character sheet.",
                createdAt: "2026-11-05",
            },
        ],
        approvedVersion: 1,
        updatedAt: "2026-11-08",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        projectId: sampleProjectIds.shortFilm,
        // the "Storyboarding" stage
        stageId: sampleProjectStages.shortFilm[1].id,
        taskIds: [],
        name: "Opening Scene Storyboard",
        description: "Storyboard panels for the film's opening sequence.",
        category: "Storyboard",
        creator: "Sam Patel",
        status: "In Production",
        versions: [
            {
                number: 1,
                file: null,
                fileLocation: "storyboards/opening_v001.pdf",
                note: "First pass of shots 1 to 12.",
                createdAt: "2026-11-15",
            },
        ],
        approvedVersion: null,
        updatedAt: "2026-11-15",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        projectId: sampleProjectIds.gamePrototype,
        // the "Prototyping" stage
        stageId: sampleProjectStages.gamePrototype[1].id,
        taskIds: [],
        name: "Player Footstep Sounds",
        description: "Footstep sound effects for walking and running.",
        category: "Audio",
        creator: "Riley Chen",
        status: "Placeholder",
        versions: [
            {
                number: 1,
                file: null,
                fileLocation: "audio/footsteps_temp.wav",
                note: "Temporary sounds until the final ones are recorded.",
                createdAt: "2026-12-01",
            },
        ],
        approvedVersion: null,
        updatedAt: "2026-12-01",
    },

    {
        id: crypto.randomUUID(),
        revision: 1,
        projectId: sampleProjectIds.environments,
        // the "Production" stage
        stageId: sampleProjectStages.environments[1].id,
        taskIds: [],
        name: "Forest Ground Texture",
        description: "A tiling texture of moss, soil, and fallen leaves.",
        category: "Texture",
        creator: "Jordan Lee",
        status: "Approved",
        versions: [
            {
                number: 1,
                file: null,
                fileLocation: "textures/forest_ground_v001.png",
                note: "First version of the texture.",
                createdAt: "2026-11-18",
            },
            {
                number: 2,
                file: null,
                fileLocation: "textures/forest_ground_v002.png",
                note: "Removed the visible seams where the texture repeats.",
                createdAt: "2026-11-27",
            },
        ],
        approvedVersion: 2,
        updatedAt: "2026-11-29",
    },
];

// who belongs to each sample project (Alex owns them all; Riley only views the short film)
export const sampleMemberships: Pick<ProjectMember, "projectId" | "userId" | "role">[] = [
    { projectId: sampleProjectIds.shortFilm, userId: sampleUserIds.alex, role: "owner" },
    { projectId: sampleProjectIds.shortFilm, userId: sampleUserIds.sam, role: "admin" },
    { projectId: sampleProjectIds.shortFilm, userId: sampleUserIds.jordan, role: "contributor" },
    { projectId: sampleProjectIds.shortFilm, userId: sampleUserIds.riley, role: "viewer" },
    { projectId: sampleProjectIds.gamePrototype, userId: sampleUserIds.alex, role: "owner" },
    { projectId: sampleProjectIds.gamePrototype, userId: sampleUserIds.jordan, role: "viewer" },
    { projectId: sampleProjectIds.environments, userId: sampleUserIds.alex, role: "owner" },
    { projectId: sampleProjectIds.environments, userId: sampleUserIds.sam, role: "contributor" },
    { projectId: sampleProjectIds.portfolio, userId: sampleUserIds.alex, role: "owner" },
];

// sample comments loaded when no saved comments exist
export const sampleComments: Comment[] = [
    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        targetType: "task",
        targetId: sampleTaskIds.characterModel,
        authorId: sampleUserIds.sam,
        author: "Sam Patel",
        text: "The silhouette reads really well now. Could we soften the shoulders a little before retopology?",
        createdAt: "2026-12-01T14:20:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        targetType: "task",
        targetId: sampleTaskIds.characterModel,
        authorId: sampleUserIds.jordan,
        author: "Jordan Lee",
        text: "Good call. I'll adjust them in the next pass.",
        createdAt: "2026-12-01T16:05:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        targetType: "asset",
        targetId: sampleAssetIds.characterModel,
        authorId: sampleUserIds.sam,
        author: "Sam Patel",
        text: "Version 2 looks great. Just checking the jacket folds before I approve it.",
        createdAt: "2026-12-03T10:30:00.000Z",
    },
];

// sample activity loaded when no saved activity exists, newest first
export const sampleActivities: Activity[] = [
    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        author: "Sam Patel",
        action: "commented on",
        targetName: "Main Character Model",
        detail: "",
        createdAt: "2026-12-03T10:30:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        author: "Jordan Lee",
        action: "added version 2 of",
        targetName: "Main Character Model",
        detail: "",
        createdAt: "2026-12-02T18:10:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        author: "Jordan Lee",
        action: "commented on",
        targetName: "Finish character modeling",
        detail: "",
        createdAt: "2026-12-01T16:05:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        author: "Sam Patel",
        action: "commented on",
        targetName: "Finish character modeling",
        detail: "",
        createdAt: "2026-12-01T14:20:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.environments,
        author: "Sam Patel",
        action: "approved version 2 of",
        targetName: "Forest Ground Texture",
        detail: "",
        createdAt: "2026-11-29T15:45:00.000Z",
    },

    {
        id: crypto.randomUUID(),
        projectId: sampleProjectIds.shortFilm,
        author: "Jordan Lee",
        action: "moved",
        targetName: "Finish character modeling",
        detail: "to In Progress",
        createdAt: "2026-11-20T09:00:00.000Z",
    },
];