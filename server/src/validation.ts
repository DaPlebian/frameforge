/*
    validation.ts

    Purpose:
    Checks the data the app sends before any of it reaches the database.

    Responsibilities:
    - Report a problem with the data as a ValidationError, which the server answers with 400.
    - Check single values: text, IDs, dates, whole numbers, ID lists, and fixed choices.
    - Check whole projects, stages, tasks, assets, versions, and comments,
      and return them with only the fields FrameForge uses.

    Note:
    The app's forms check these things too, but anyone can send a request without using
    the app. The server checks everything again and never trusts request.body.
*/

// imports the lists of allowed values and the data types shared with the front end
import {
    ASSIGNABLE_ROLES,
    ASSET_CATEGORIES,
    ASSET_STATUSES,
    PROJECT_STATUSES,
    TASK_PRIORITIES,
    TASK_STATUSES,
    type Asset,
    type AssetStatus,
    type AssetVersion,
    type CommentDetails,
    type Project,
    type ProjectRole,
    type Stage,
    type Task,
    type TaskStatus,
} from "../../src/data/projects.ts";

// imports the upload rules shared with the front end
import { FILE_TYPES, getFileExtension, getFileType } from "../../src/data/files.ts";

// a problem with the data the app sent; the error handler answers it with 400 Bad Request
export class ValidationError extends Error {}

// an object whose fields haven't been checked yet
type Unchecked = Record<string, unknown>;

// matches IDs like "3f2b8c1e-5d4a-4c1b-9e2f-0a1b2c3d4e5f" (UUIDs)
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// matches dates like "2026-12-17"
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// the longest text any field accepts
const MAX_TEXT_LENGTH = 5000;

// the two kinds of item a comment can be on
const COMMENT_TARGETS = ["task", "asset"] as const;

// checks that a value is an object with named fields (not a list, text, or null)
function checkObject(value: unknown, name: string): Unchecked {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new ValidationError(`${name} must be an object.`);
    }

    return value as Unchecked;
}

// checks that a value is text; required text can't be empty or only spaces
function checkText(value: unknown, name: string, required = true): string {
    if (typeof value !== "string") {
        throw new ValidationError(`${name} must be text.`);
    }

    if (required && value.trim() === "") {
        throw new ValidationError(`${name} is required.`);
    }

    if (value.length > MAX_TEXT_LENGTH) {
        throw new ValidationError(
            `${name} is too long (the limit is ${MAX_TEXT_LENGTH} characters).`,
        );
    }

    return value;
}

// checks that a value is a valid ID
function checkId(value: unknown, name: string): string {
    if (typeof value !== "string" || !ID_PATTERN.test(value)) {
        throw new ValidationError(`${name} must be a valid ID.`);
    }

    return value;
}

// checks that a value is a valid ID, or null (for example, a task with no stage)
function checkOptionalId(value: unknown, name: string): string | null {
    return value === null ? null : checkId(value, name);
}

// checks that a value is a list of valid IDs, and removes any repeated IDs
function checkIdList(value: unknown, name: string): string[] {
    if (!Array.isArray(value)) {
        throw new ValidationError(`${name} must be a list.`);
    }

    // a Set keeps one copy of each ID, so the same link can't be saved twice
    return [...new Set(value.map((item) => checkId(item, `Every ID in ${name}`)))];
}

// checks that a value is a real calendar date written as "YYYY-MM-DD"
function checkDate(value: unknown, name: string): string {
    if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
        throw new ValidationError(`${name} must be a date written as YYYY-MM-DD.`);
    }

    // a real date reads back as the same text; "2026-02-30" would come back as March 2
    const date = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new ValidationError(`${name} is not a real date.`);
    }

    return value;
}

// checks that a value is a whole number no smaller than the given minimum
function checkWholeNumber(value: unknown, name: string, minimum: number): number {
    if (typeof value !== "number" || !Number.isInteger(value) || value < minimum) {
        throw new ValidationError(`${name} must be a whole number of at least ${minimum}.`);
    }

    return value;
}

// checks that a value is one of a fixed list of choices
// <Choice extends string> lets the result keep the exact type, like TaskStatus
function checkChoice<Choice extends string>(
    value: unknown,
    name: string,
    choices: readonly Choice[],
): Choice {
    if (!choices.includes(value as Choice)) {
        throw new ValidationError(`${name} must be one of: ${choices.join(", ")}.`);
    }

    return value as Choice;
}

// checks that an end date isn't before a start date
// "YYYY-MM-DD" text sorts in date order, so the dates can be compared as text
function checkDateOrder(startDate: string, endDate: string, message: string) {
    if (endDate < startDate) {
        throw new ValidationError(message);
    }
}

// checks a project
export function readProject(body: unknown): Project {
    const project = checkObject(body, "The project");

    const startDate = checkDate(project.startDate, "Start date");
    const deadline = checkDate(project.deadline, "Deadline");
    checkDateOrder(startDate, deadline, "The deadline can't be before the start date.");

    return {
        id: checkId(project.id, "Project ID"),
        revision: checkWholeNumber(project.revision, "Revision", 1),
        name: checkText(project.name, "Project name"),
        description: checkText(project.description, "Project description", false),
        category: checkText(project.category, "Project category"),
        status: checkChoice(project.status, "Project status", PROJECT_STATUSES),
        startDate,
        deadline,
    };
}

// checks a stage
export function readStage(body: unknown): Stage {
    const stage = checkObject(body, "The stage");

    return {
        id: checkId(stage.id, "Stage ID"),
        revision: checkWholeNumber(stage.revision, "Revision", 1),
        projectId: checkId(stage.projectId, "Project ID"),
        name: checkText(stage.name, "Stage name"),
        description: checkText(stage.description, "Stage description", false),
        order: checkWholeNumber(stage.order, "Stage position", 0),
    };
}

// checks a new project together with its template stages
export function readNewProject(body: unknown): { project: Project; stages: Stage[] } {
    const request = checkObject(body, "The request");
    const project = readProject(request.project);

    if (!Array.isArray(request.stages)) {
        throw new ValidationError("The project's stages must be a list.");
    }

    const stages = request.stages.map(readStage);

    // every stage must belong to the new project
    if (stages.some((stage) => stage.projectId !== project.id)) {
        throw new ValidationError("Every stage must belong to the new project.");
    }

    return { project, stages };
}

// checks the new positions of reordered stages
export function readStagePositions(body: unknown): Pick<Stage, "id" | "order">[] {
    const request = checkObject(body, "The request");

    if (!Array.isArray(request.positions)) {
        throw new ValidationError("The stage positions must be a list.");
    }

    return request.positions.map((item) => {
        const position = checkObject(item, "Each stage position");

        return {
            id: checkId(position.id, "Stage ID"),
            order: checkWholeNumber(position.order, "Stage position", 0),
        };
    });
}

// checks a task
export function readTask(body: unknown): Task {
    const task = checkObject(body, "The task");

    const id = checkId(task.id, "Task ID");
    const dependsOn = checkIdList(task.dependsOn, "the task's dependencies");
    if (dependsOn.includes(id)) {
        throw new ValidationError("A task can't depend on itself.");
    }

    const startDate = checkDate(task.startDate, "Start date");
    const dueDate = checkDate(task.dueDate, "Due date");
    checkDateOrder(startDate, dueDate, "The due date can't be before the start date.");

    return {
        id,
        revision: checkWholeNumber(task.revision, "Revision", 1),
        projectId: checkId(task.projectId, "Project ID"),
        stageId: checkOptionalId(task.stageId, "Stage ID"),
        assigneeId: checkOptionalId(task.assigneeId, "Assignee ID"),
        title: checkText(task.title, "Task title"),
        description: checkText(task.description, "Task description", false),
        dependsOn,
        priority: checkChoice(task.priority, "Priority", TASK_PRIORITIES),
        status: checkChoice(task.status, "Task status", TASK_STATUSES),
        startDate,
        dueDate,
    };
}

// checks a task's new status (sent by the Board tab)
export function readTaskStatus(body: unknown): TaskStatus {
    const request = checkObject(body, "The request");
    return checkChoice(request.status, "Task status", TASK_STATUSES);
}

// describes a version once it has been checked: only its file's ID is kept
// (the route looks the file up itself, rather than trusting the details the app sent)
export type CheckedVersion = Omit<AssetVersion, "file"> & { fileId: string | null };

// describes an asset once it has been checked, with its versions checked the same way
export type CheckedAsset = Omit<Asset, "versions"> & { versions: CheckedVersion[] };

// checks one version of an asset
export function readVersion(body: unknown): CheckedVersion {
    const version = checkObject(body, "The version");

    // the file is null for a typed path or link, or the uploaded file's details
    const file = version.file === null ? null : checkObject(version.file, "The version's file");

    return {
        number: checkWholeNumber(version.number, "Version number", 1),
        fileLocation: checkText(version.fileLocation, "File location"),
        fileId: file === null ? null : checkId(file.id, "File ID"),
        note: checkText(version.note, "Version note", false),
        createdAt: checkDate(version.createdAt, "Version date"),
    };
}

// checks an asset, including its versions
export function readAsset(body: unknown): CheckedAsset {
    const asset = checkObject(body, "The asset");

    if (!Array.isArray(asset.versions) || asset.versions.length === 0) {
        throw new ValidationError("An asset needs at least one version.");
    }

    const versions = asset.versions.map(readVersion);

    // the approved version must be one of the asset's versions
    const approvedVersion =
        asset.approvedVersion === null
            ? null
            : checkWholeNumber(asset.approvedVersion, "Approved version", 1);

    if (
        approvedVersion !== null &&
        !versions.some((version) => version.number === approvedVersion)
    ) {
        throw new ValidationError("The approved version must be one of the asset's versions.");
    }

    return {
        id: checkId(asset.id, "Asset ID"),
        revision: checkWholeNumber(asset.revision, "Revision", 1),
        projectId: checkId(asset.projectId, "Project ID"),
        stageId: checkOptionalId(asset.stageId, "Stage ID"),
        taskIds: checkIdList(asset.taskIds, "the asset's tasks"),
        name: checkText(asset.name, "Asset name"),
        description: checkText(asset.description, "Asset description", false),
        category: checkChoice(asset.category, "Asset category", ASSET_CATEGORIES),
        creator: checkText(asset.creator, "Creator"),
        status: checkChoice(asset.status, "Asset status", ASSET_STATUSES),
        versions,
        approvedVersion,
        updatedAt: checkDate(asset.updatedAt, "Updated date"),
    };
}

// describes what the app sends when it approves a version
export interface Approval {
    versionNumber: number;

    // the asset's status after the approval (Approved only if the newest version was approved)
    status: AssetStatus;

    // stored as "YYYY-MM-DD"
    updatedAt: string;

    // the asset's revision when the user approved, to notice changes made since
    revision: number;
}

// checks the approval of one of an asset's versions
export function readApproval(body: unknown): Approval {
    const approval = checkObject(body, "The approval");

    return {
        versionNumber: checkWholeNumber(approval.versionNumber, "Version number", 1),
        status: checkChoice(approval.status, "Asset status", ASSET_STATUSES),
        updatedAt: checkDate(approval.updatedAt, "Updated date"),
        revision: checkWholeNumber(approval.revision, "Revision", 1),
    };
}

// checks a new comment
export function readCommentDetails(body: unknown): CommentDetails {
    const details = checkObject(body, "The comment");

    return {
        projectId: checkId(details.projectId, "Project ID"),
        targetType: checkChoice(details.targetType, "Comment target", COMMENT_TARGETS),
        targetId: checkId(details.targetId, "Target ID"),
        text: checkText(details.text, "Comment text"),
    };
}

// matches email addresses: some text, @, some text, a dot, some text (e.g. "sam@frameforge.test")
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// the shortest and longest passwords accepted
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;

// describes what someone sends to create an account
export interface SignUpDetails {
    name: string;
    email: string;
    password: string;
}

// describes what someone sends to sign in
export type SignInDetails = Pick<SignUpDetails, "email" | "password">;

// checks an email address, and returns it in lowercase, so "Sam@Example.com" and
// "sam@example.com" are the same account
function checkEmail(value: unknown): string {
    const email = checkText(value, "Email").trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email)) {
        throw new ValidationError("Enter a valid email address.");
    }

    return email;
}

// checks a password someone is choosing (for a new account, or a password change)
function checkNewPassword(value: unknown, name: string): string {
    const password = checkText(value, name);

    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
        throw new ValidationError(
            `${name} must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters long.`,
        );
    }

    return password;
}

// checks the details for a new account
export function readSignUp(body: unknown): SignUpDetails {
    const details = checkObject(body, "The sign-up details");

    return {
        name: checkText(details.name, "Name").trim(),
        email: checkEmail(details.email),
        password: checkNewPassword(details.password, "Password"),
    };
}

// checks the details for signing in
export function readSignIn(body: unknown): SignInDetails {
    const details = checkObject(body, "The sign-in details");

    return {
        email: checkEmail(details.email),
        password: checkText(details.password, "Password"),
    };
}

// describes what someone sends to change their name and email
export type ProfileDetails = Pick<SignUpDetails, "name" | "email">;

// checks a new name and email for the signed-in user
export function readProfile(body: unknown): ProfileDetails {
    const details = checkObject(body, "The profile details");

    return {
        name: checkText(details.name, "Name").trim(),
        email: checkEmail(details.email),
    };
}

// describes what someone sends to change their password
export interface PasswordChange {
    currentPassword: string;
    newPassword: string;
}

// checks a password change: the current password (to prove it's really them) and the new one
export function readPasswordChange(body: unknown): PasswordChange {
    const details = checkObject(body, "The password change");

    return {
        currentPassword: checkText(details.currentPassword, "Current password"),
        newPassword: checkNewPassword(details.newPassword, "New password"),
    };
}

// checks a request that only carries an email address (forgot password, send the link again)
export function readEmailOnly(body: unknown): string {
    const details = checkObject(body, "The request");
    return checkEmail(details.email);
}

// checks the token from an emailed link (it's the part after "token=" in the link)
export function readLinkToken(body: unknown): string {
    const details = checkObject(body, "The request");
    return checkText(details.token, "The link's token");
}

// describes what someone sends to choose a new password from a reset link
export interface PasswordReset {
    token: string;
    password: string;
}

// checks a password reset: the link's token and the new password
export function readPasswordReset(body: unknown): PasswordReset {
    const details = checkObject(body, "The password reset");

    return {
        token: checkText(details.token, "The link's token"),
        password: checkNewPassword(details.password, "New password"),
    };
}

// describes what an administrator sends to add someone to a project
export interface NewMemberDetails {
    email: string;
    role: ProjectRole;
}

// checks the details for adding a member: their account's email, and their role
export function readNewMember(body: unknown): NewMemberDetails {
    const details = checkObject(body, "The member details");

    return {
        email: checkEmail(details.email),
        role: checkChoice(details.role, "Role", ASSIGNABLE_ROLES),
    };
}

// checks a member's new role
export function readMemberRole(body: unknown): ProjectRole {
    const details = checkObject(body, "The role change");
    return checkChoice(details.role, "Role", ASSIGNABLE_ROLES);
}

// describes an uploaded file, once it has been checked
export interface FileUpload {
    projectId: string;
    name: string;
    type: string;
    contents: Buffer;
}

// checks an upload: the details come in the address (?projectId=...&name=...),
// and the file's contents are the whole request body
export function readFileUpload(query: unknown, body: unknown): FileUpload {
    const details = checkObject(query, "The upload details");
    const name = checkText(details.name, "File name").trim();
    const type = getFileType(name);

    // refuses file types FrameForge doesn't accept, and explains which ones it does
    if (!type) {
        const extension = getFileExtension(name);

        throw new ValidationError(
            `${extension ? `.${extension} files` : "Files without an extension"} can't be uploaded. ` +
                `FrameForge accepts: ${Object.keys(FILE_TYPES).join(", ")}.`,
        );
    }

    // express.raw only gives a Buffer (raw bytes) when the request was sent as a file
    if (!Buffer.isBuffer(body) || body.length === 0) {
        throw new ValidationError("The file is empty, or wasn't sent as a file.");
    }

    return {
        projectId: checkId(details.projectId, "Project ID"),
        name,
        type,
        contents: body,
    };
}