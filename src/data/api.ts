/*
    api.ts

    Purpose:
    Talks to the FrameForge server.

    Responsibilities:
    - Load all of FrameForge's data from the server.
    - Save every change: projects, stages, tasks, assets, versions, and comments.
    - Return the activity entries the server records for those changes.
    - Sign in, create accounts, sign out, and find out who is signed in.
    - Change the signed-in user's name, email, and password, and sign them out elsewhere.
    - Add, change, and remove project members.
    - Upload files, reporting how much has been sent.
    - Turn a failed request into an error the app can show, using the server's own explanation.
*/

// imports the data types
import type {
    Activity,
    Asset,
    AssetStatus,
    AssetVersion,
    Comment,
    CommentDetails,
    FrameForgeData,
    Project,
    ProjectMember,
    ProjectRole,
    Stage,
    Task,
    TaskStatus,
    User,
    UserNotification,
} from "./projects";

// imports the type that describes an uploaded file
import type { StoredFile } from "./files";

// describes where loading the data is up to ("signedOut" means nobody is signed in)
export type LoadStatus = "loading" | "ready" | "error" | "signedOut";

// describes what the server sends back from the account routes
interface UserReply {
    user: User | null;
}

// describes what the server sends back after other sessions are ended
interface EndedSessions {
    endedCount: number;
}

// describes what the server sends back after a member is added or their role changes
export interface SavedMember {
    member: ProjectMember;
    activity: Activity;
}

// describes what the server sends back after a new comment is saved
export interface SavedComment {
    comment: Comment;
    activity: Activity;
}

// an error the server explained (for example, "Task title is required."),
// so its message can be shown to the user as it is
export class ServerError extends Error {
    // the reply's status code (for example, 400 or 401)
    status: number;

    // a name for the kind of problem, when the app needs to react to it
    // (for example, "email_not_verified"), or undefined when the server didn't send one
    code?: string;

    constructor(message: string, status: number, code?: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

// turns a failed reply into an error: the server's own explanation if it sent one,
// or a general error if it didn't (for example, when the server isn't running)
async function readError(response: Response): Promise<Error> {
    // .catch turns a reply with no JSON into null, instead of a second error
    const reply = await response.json().catch(() => null);

    if (typeof reply?.error === "string") {
        return new ServerError(reply.error, response.status, reply.code);
    }

    return new Error(`The server replied with status ${response.status}.`);
}

// asks the server for all of FrameForge's data
export async function fetchData(): Promise<FrameForgeData> {
    // sends the request; Vite passes anything starting with /api on to the server
    const response = await fetch("/api/data");

    // fetch only fails by itself when the server can't be reached at all,
    // so an error reply (like 500) has to be checked for here
    if (!response.ok) {
        throw await readError(response);
    }

    // reads the reply's JSON text back into objects
    return response.json();
}

// sends a change to the server, and returns what the server sends back
// throws an error if the server couldn't save the change
async function sendChange<Result = void>(
    method: "POST" | "PUT" | "PATCH" | "DELETE",
    url: string,
    body?: unknown,
): Promise<Result> {
    const response = await fetch(url, {
        method,

        // tells the server the body is JSON (only when there is a body)
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },

        // turns the data into JSON text, the only form a request can carry it in
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
        throw await readError(response);
    }

    // 204 means the server sent nothing back, so there is no JSON to read
    if (response.status === 204) {
        return undefined as Result;
    }

    return response.json();
}

// saves a new project together with its template stages
export function createProject(project: Project, stages: Stage[]) {
    return sendChange<Activity>("POST", "/api/projects", { project, stages });
}

// saves a project's edited details
export function updateProject(project: Project) {
    return sendChange<Activity>("PUT", `/api/projects/${project.id}`, project);
}

// deletes a project and everything in it
export function deleteProject(projectId: string) {
    return sendChange("DELETE", `/api/projects/${projectId}`);
}

// saves a new stage
export function createStage(stage: Stage) {
    return sendChange<Activity>("POST", "/api/stages", stage);
}

// saves a stage's edited name and description
export function updateStage(stage: Stage) {
    return sendChange<Activity>("PUT", `/api/stages/${stage.id}`, stage);
}

// saves new pipeline positions for reordered stages
export function saveStagePositions(positions: Pick<Stage, "id" | "order">[]) {
    return sendChange("PATCH", "/api/stages/positions", { positions });
}

// deletes a stage (its tasks and assets move to Unassigned)
export function deleteStage(stageId: string) {
    return sendChange<Activity>("DELETE", `/api/stages/${stageId}`);
}

// saves a new task
export function createTask(task: Task) {
    return sendChange<Activity>("POST", "/api/tasks", task);
}

// saves a task's edited details and dependencies
export function updateTask(task: Task) {
    return sendChange<Activity>("PUT", `/api/tasks/${task.id}`, task);
}

// saves a task's new status
export function updateTaskStatus(taskId: string, status: TaskStatus) {
    return sendChange<Activity>("PATCH", `/api/tasks/${taskId}`, { status });
}

// deletes a task (its dependencies, asset links, and comments go with it)
export function deleteTask(taskId: string) {
    return sendChange<Activity>("DELETE", `/api/tasks/${taskId}`);
}

// saves a new asset, with its first version
export function createAsset(asset: Asset) {
    return sendChange<Activity>("POST", "/api/assets", asset);
}

// saves an asset's edited details and linked tasks
export function updateAsset(asset: Asset) {
    return sendChange<Activity>("PUT", `/api/assets/${asset.id}`, asset);
}

// saves a new version of an asset
export function addAssetVersion(assetId: string, version: AssetVersion) {
    return sendChange<Activity>("POST", `/api/assets/${assetId}/versions`, version);
}

// saves the approval of one of an asset's versions, with the asset's new status
export function approveAssetVersion(
    assetId: string,
    versionNumber: number,
    status: AssetStatus,
    updatedAt: string,
    revision: number,
) {
    return sendChange<Activity>("PATCH", `/api/assets/${assetId}/approval`, {
        versionNumber,
        status,
        updatedAt,
        revision,
    });
}

// deletes an asset (its versions, task links, and comments go with it)
export function deleteAsset(assetId: string) {
    return sendChange<Activity>("DELETE", `/api/assets/${assetId}`);
}

// saves a new comment; the server adds its ID, author, and time
export function createComment(details: CommentDetails) {
    return sendChange<SavedComment>("POST", "/api/comments", details);
}

// deletes one of the current user's comments
export function deleteComment(commentId: string) {
    return sendChange("DELETE", `/api/comments/${commentId}`);
}

// asks the server who is signed in (null when nobody is)
export async function fetchCurrentUser(): Promise<User | null> {
    const response = await fetch("/api/auth/me");

    if (!response.ok) {
        throw await readError(response);
    }

    const reply: UserReply = await response.json();
    return reply.user;
}

// signs in; the server answers with the user and gives the browser a session cookie
export async function signIn(email: string, password: string) {
    const reply = await sendChange<UserReply>("POST", "/api/auth/signin", { email, password });
    return reply.user;
}

// creates an account; the server emails a link to verify it, so nobody is signed in yet
// returns the email the link was sent to (in lowercase, as the server saved it)
export async function signUp(name: string, email: string, password: string) {
    const reply = await sendChange<{ email: string }>("POST", "/api/auth/signup", {
        name,
        email,
        password,
    });
    return reply.email;
}

// verifies an email with the token from its link; the server then signs the user in
export async function verifyEmail(token: string) {
    const reply = await sendChange<UserReply>("POST", "/api/auth/verify-email", { token });
    return reply.user;
}

// asks the server to email a new verification link
// returns the server's message, which is the same whether or not the email has an account
export async function resendVerification(email: string) {
    const reply = await sendChange<{ message: string }>("POST", "/api/auth/resend-verification", {
        email,
    });
    return reply.message;
}

// asks the server to email a link for choosing a new password
// returns the server's message, which is the same whether or not the email has an account
export async function requestPasswordReset(email: string) {
    const reply = await sendChange<{ message: string }>("POST", "/api/auth/forgot-password", {
        email,
    });
    return reply.message;
}

// sets a new password with the token from a reset link
// returns the server's message
export async function resetPassword(token: string, password: string) {
    const reply = await sendChange<{ message: string }>("POST", "/api/auth/reset-password", {
        token,
        password,
    });
    return reply.message;
}

// signs the current user out, which ends their session on the server
export function signOut() {
    return sendChange("POST", "/api/auth/signout");
}

// changes the signed-in user's name and email
// the server answers with the updated user
export async function updateProfile(name: string, email: string) {
    const reply = await sendChange<{ user: User }>("PATCH", "/api/auth/me", { name, email });
    return reply.user;
}

// changes the signed-in user's password
// returns how many other browsers were signed out
export async function changePassword(currentPassword: string, newPassword: string) {
    const reply = await sendChange<EndedSessions>("PUT", "/api/auth/password", {
        currentPassword,
        newPassword,
    });

    return reply.endedCount;
}

// signs the signed-in user out of every other browser
// returns how many were signed out
export async function signOutOtherSessions() {
    const reply = await sendChange<EndedSessions>("DELETE", "/api/auth/sessions");
    return reply.endedCount;
}

// adds someone with a FrameForge account to a project
export function addMember(projectId: string, email: string, role: ProjectRole) {
    return sendChange<SavedMember>("POST", `/api/members/${projectId}`, { email, role });
}

// changes a member's role
export function changeMemberRole(projectId: string, userId: string, role: ProjectRole) {
    return sendChange<SavedMember>("PATCH", `/api/members/${projectId}/${userId}`, { role });
}

// removes a member from a project (or, with the user's own ID, leaves it)
export function removeMember(projectId: string, userId: string) {
    return sendChange<Activity>("DELETE", `/api/members/${projectId}/${userId}`);
}

// uploads a file to a project, calling onProgress with how much has been sent (0 to 100)
// fetch can't report an upload's progress, so this uses the older XMLHttpRequest instead
export function uploadFile(
    projectId: string,
    file: File,
    onProgress: (percent: number) => void,
): Promise<StoredFile> {
    // a Promise wraps XMLHttpRequest's events, so the upload can be awaited like fetch
    return new Promise((resolve, reject) => {
        const request = new XMLHttpRequest();

        // URLSearchParams writes the details safely into the address (e.g. spaces in the name)
        const details = new URLSearchParams({ projectId, name: file.name });
        request.open("POST", `/api/files?${details}`);

        // tells the server the body is a file, and asks for the reply as JSON
        request.setRequestHeader("Content-Type", "application/octet-stream");
        request.responseType = "json";

        // runs again and again while the file is being sent
        request.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                onProgress(Math.round((event.loaded / event.total) * 100));
            }
        };

        // runs once the server has replied
        request.onload = () => {
            if (request.status >= 200 && request.status < 300) {
                resolve(request.response);
                return;
            }

            // uses the server's own explanation if it sent one, like readError does
            const message = request.response?.error;
            reject(
                typeof message === "string"
                    ? new ServerError(message, request.status)
                    : new Error(`The server replied with status ${request.status}.`),
            );
        };

        // runs if the server couldn't be reached at all
        request.onerror = () => reject(new Error("The file couldn't be sent."));

        // sends the file itself as the request body
        request.send(file);
    });
}

// asks the server for the signed-in user's newest notifications (newest first)
export async function fetchNotifications(): Promise<UserNotification[]> {
    const response = await fetch("/api/notifications");

    if (!response.ok) {
        throw await readError(response);
    }

    return response.json();
}

// marks one notification as read
export function markNotificationRead(notificationId: string) {
    return sendChange("PATCH", `/api/notifications/${notificationId}/read`);
}

// marks all of the signed-in user's notifications as read
export function markAllNotificationsRead() {
    return sendChange("PATCH", "/api/notifications/read");
}