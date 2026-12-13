/*
    load-data.ts

    Purpose:
    Reads the signed-in user's data from the database.

    Responsibilities:
    - Read only the projects the user belongs to, and what is in them.
    - Read every table, renaming the columns to match the front end's types.
    - Turn the join table rows back into lists (dependsOn, versions, taskIds).
    - Mark uploaded files that share their contents with another file, or are missing.
    - Return the data in the same shape the front end works with.
*/

// imports the database connection pool
import { pool } from "./db.ts";

// imports the function that checks whether an uploaded file is still on disk
import { fileExists } from "./file-storage.ts";

// imports the data types shared with the front end
import type {
    Activity,
    Asset,
    AssetVersion,
    Comment,
    FrameForgeData,
    Project,
    ProjectMember,
    Stage,
    Task,
} from "../../src/data/projects.ts";

// the most activity history entries sent to the app (matches the app's own limit)
const MAX_ACTIVITIES = 200;

// describes a task row: a task without its dependsOn list, which is stored in its own table
type TaskRow = Omit<Task, "dependsOn">;

// describes an asset row: an asset without its lists, which are stored in their own tables
type AssetRow = Omit<Asset, "versions" | "taskIds">;

// describes a task_dependencies row
interface DependencyRow {
    taskId: string;
    dependsOnId: string;
}

// describes an asset_versions row: a version plus the asset it belongs to
interface VersionRow extends AssetVersion {
    assetId: string;
}

// describes an asset_tasks row
interface AssetTaskRow {
    assetId: string;
    taskId: string;
}

// sorts rows into groups that share the same key (e.g. every version of the same asset)
function groupByKey<Row>(rows: Row[], getKey: (row: Row) => string): Map<string, Row[]> {
    const groups = new Map<string, Row[]>();

    for (const row of rows) {
        const key = getKey(row);
        const group = groups.get(key);

        // adds the row to its group, starting a new group the first time a key appears
        if (group) {
            group.push(row);
        } else {
            groups.set(key, [row]);
        }
    }

    return groups;
}

// the IDs of the projects the user belongs to ($1 is the user's ID), used to filter every query
const MY_PROJECTS = "SELECT project_id FROM project_members WHERE user_id = $1";

// reads the projects the user belongs to, and everything in them
export async function loadAllData(userId: string): Promise<FrameForgeData> {
    // runs all ten queries at the same time and waits until every one has finished
    const [
        projectResult,
        memberResult,
        stageResult,
        taskResult,
        dependencyResult,
        assetResult,
        versionResult,
        assetTaskResult,
        commentResult,
        activityResult,
    ] = await Promise.all([
        pool.query<Project>(
            `SELECT id, revision, name, description, category, status,
                    start_date AS "startDate", deadline
             FROM projects
             WHERE id IN (${MY_PROJECTS})
             ORDER BY name`,
            [userId],
        ),
        pool.query<ProjectMember>(
            `SELECT m.project_id AS "projectId", m.user_id AS "userId", u.name, u.email, m.role
             FROM project_members m
             JOIN users u ON u.id = m.user_id
             WHERE m.project_id IN (${MY_PROJECTS})
             ORDER BY u.name`,
            [userId],
        ),
        pool.query<Stage>(
            `SELECT id, revision, project_id AS "projectId", name, description,
                    position AS "order"
             FROM stages
             WHERE project_id IN (${MY_PROJECTS})
             ORDER BY project_id, position`,
            [userId],
        ),
        pool.query<TaskRow>(
            `SELECT id, revision, project_id AS "projectId", stage_id AS "stageId",
                    assignee_id AS "assigneeId", title, description, priority, status,
                    start_date AS "startDate", due_date AS "dueDate"
             FROM tasks
             WHERE project_id IN (${MY_PROJECTS})
             ORDER BY due_date, title`,
            [userId],
        ),
        pool.query<DependencyRow>(
            `SELECT task_id AS "taskId", depends_on_id AS "dependsOnId"
             FROM task_dependencies
             WHERE task_id IN (SELECT id FROM tasks WHERE project_id IN (${MY_PROJECTS}))`,
            [userId],
        ),
        pool.query<AssetRow>(
            `SELECT id, revision, project_id AS "projectId", stage_id AS "stageId", name,
                    description, category, creator, status, approved_version AS "approvedVersion",
                    updated_at AS "updatedAt"
             FROM assets
             WHERE project_id IN (${MY_PROJECTS})
             ORDER BY name`,
            [userId],
        ),
        // LEFT JOIN keeps versions without an uploaded file (their file is null);
        // json_build_object turns the file's columns into one object, named like StoredFile
        // duplicateOf is the oldest other file in the project with the same hash (the same contents),
        // and missing is checked on disk below
        pool.query<VersionRow>(
            `SELECT v.asset_id AS "assetId", v.number, v.file_location AS "fileLocation",
                    v.note, v.created_at AS "createdAt",
                    CASE WHEN f.id IS NULL THEN NULL ELSE json_build_object(
                        'id', f.id, 'projectId', f.project_id, 'name', f.name,
                        'type', f.type, 'size', f.size, 'createdAt', f.created_at,
                        'duplicateOf', (SELECT d.name FROM files d
                                        WHERE d.project_id = f.project_id AND d.hash = f.hash
                                            AND d.id <> f.id
                                        ORDER BY d.created_at LIMIT 1),
                        'missing', false
                    ) END AS file
             FROM asset_versions v
             LEFT JOIN files f ON f.id = v.file_id
             WHERE v.asset_id IN (SELECT id FROM assets WHERE project_id IN (${MY_PROJECTS}))
             ORDER BY v.number`,
            [userId],
        ),
        pool.query<AssetTaskRow>(
            `SELECT asset_id AS "assetId", task_id AS "taskId"
             FROM asset_tasks
             WHERE asset_id IN (SELECT id FROM assets WHERE project_id IN (${MY_PROJECTS}))`,
            [userId],
        ),
        pool.query<Comment>(
            `SELECT id, project_id AS "projectId",
                    CASE WHEN task_id IS NOT NULL THEN 'task' ELSE 'asset' END AS "targetType",
                    COALESCE(task_id, asset_id) AS "targetId",
                    author_id AS "authorId", author, text, created_at AS "createdAt"
             FROM comments
             WHERE project_id IN (${MY_PROJECTS})
             ORDER BY created_at`,
            [userId],
        ),
        pool.query<Activity>(
            `SELECT id, project_id AS "projectId", author, action,
                    target_name AS "targetName", detail, created_at AS "createdAt"
             FROM activities
             WHERE project_id IN (${MY_PROJECTS})
             ORDER BY created_at DESC
             LIMIT $2`,
            [userId, MAX_ACTIVITIES],
        ),
    ]);

    // checks that every uploaded file is still in storage, all at the same time
    // (once deployed, each check is a request to Supabase, so waiting for each in turn is slow)
    await Promise.all(
        versionResult.rows.map(async (row) => {
            if (row.file) {
                row.file.missing = !(await fileExists(row.file.id));
            }
        }),
    );

    // groups the join table rows by the task or asset they belong to
    const dependenciesByTask = groupByKey(dependencyResult.rows, (row) => row.taskId);
    const versionsByAsset = groupByKey(versionResult.rows, (row) => row.assetId);
    const assetTasksByAsset = groupByKey(assetTaskResult.rows, (row) => row.assetId);

    // gives each task its dependsOn list ([] when it waits on nothing)
    const tasks: Task[] = taskResult.rows.map((task) => ({
        ...task,
        dependsOn: (dependenciesByTask.get(task.id) ?? []).map((row) => row.dependsOnId),
    }));

    // gives each asset its versions and the tasks it is used in
    const assets: Asset[] = assetResult.rows.map((asset) => ({
        ...asset,
        versions: (versionsByAsset.get(asset.id) ?? []).map((row) => ({
            number: row.number,
            fileLocation: row.fileLocation,
            file: row.file,
            note: row.note,
            createdAt: row.createdAt,
        })),
        taskIds: (assetTasksByAsset.get(asset.id) ?? []).map((row) => row.taskId),
    }));

    return {
        projects: projectResult.rows,
        members: memberResult.rows,
        stages: stageResult.rows,
        tasks,
        assets,
        comments: commentResult.rows,
        activities: activityResult.rows,
    };
}