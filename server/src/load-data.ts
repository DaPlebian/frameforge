/*
    load-data.ts

    Purpose:
    Reads all of FrameForge's data from the database.

    Responsibilities:
    - Read every table, renaming the columns to match the front end's types.
    - Turn the join table rows back into lists (dependsOn, versions, taskIds).
    - Return the data in the same shape the front end works with.
*/

// imports the database connection pool
import { pool } from "./db.ts";

// imports the data types shared with the front end
import type {
    Activity,
    Asset,
    AssetVersion,
    Comment,
    FrameForgeData,
    Project,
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

// reads every table and returns all of FrameForge's data
export async function loadAllData(): Promise<FrameForgeData> {
    // runs all nine queries at the same time and waits until every one has finished
    const [
        projectResult,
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
            `SELECT id, name, description, category, status,
                    start_date AS "startDate", deadline
             FROM projects
             ORDER BY name`,
        ),
        pool.query<Stage>(
            `SELECT id, project_id AS "projectId", name, description, position AS "order"
             FROM stages
             ORDER BY project_id, position`,
        ),
        pool.query<TaskRow>(
            `SELECT id, project_id AS "projectId", stage_id AS "stageId", title, description,
                    priority, status, start_date AS "startDate", due_date AS "dueDate"
             FROM tasks
             ORDER BY due_date, title`,
        ),
        pool.query<DependencyRow>(
            `SELECT task_id AS "taskId", depends_on_id AS "dependsOnId"
             FROM task_dependencies`,
        ),
        pool.query<AssetRow>(
            `SELECT id, project_id AS "projectId", stage_id AS "stageId", name, description,
                    category, creator, status, approved_version AS "approvedVersion",
                    updated_at AS "updatedAt"
             FROM assets
             ORDER BY name`,
        ),
        pool.query<VersionRow>(
            `SELECT asset_id AS "assetId", number, file_location AS "fileLocation", note,
                    created_at AS "createdAt"
             FROM asset_versions
             ORDER BY number`,
        ),
        pool.query<AssetTaskRow>(
            `SELECT asset_id AS "assetId", task_id AS "taskId"
             FROM asset_tasks`,
        ),
        pool.query<Comment>(
            `SELECT id, project_id AS "projectId",
                    CASE WHEN task_id IS NOT NULL THEN 'task' ELSE 'asset' END AS "targetType",
                    COALESCE(task_id, asset_id) AS "targetId",
                    author_id AS "authorId", author, text, created_at AS "createdAt"
             FROM comments
             ORDER BY created_at`,
        ),
        pool.query<Activity>(
            `SELECT id, project_id AS "projectId", author, action,
                    target_name AS "targetName", detail, created_at AS "createdAt"
             FROM activities
             ORDER BY created_at DESC
             LIMIT $1`,
            [MAX_ACTIVITIES],
        ),
    ]);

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
            note: row.note,
            createdAt: row.createdAt,
        })),
        taskIds: (assetTasksByAsset.get(asset.id) ?? []).map((row) => row.taskId),
    }));

    return {
        projects: projectResult.rows,
        stages: stageResult.rows,
        tasks,
        assets,
        comments: commentResult.rows,
        activities: activityResult.rows,
    };
}