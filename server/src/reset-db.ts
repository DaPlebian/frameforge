/*
    reset-db.ts

    Purpose:
    Rebuilds the FrameForge database and fills it with the sample data.

    Responsibilities:
    - Ask for the database's name to be typed first, when it is the live (SSL) database.
    - Delete every table, then run all the migrations to create empty ones.
    - Insert the sample accounts, projects, stages, tasks, assets, comments, and activity,
      in one transaction.
    - Delete every uploaded file, since the database no longer knows about them.

    Note:
    This DELETES all data in the database. Run it with "npm run db:reset".
    To change the tables WITHOUT losing data, add a migration instead (see migrate.ts).
*/

// imports the tool for asking a question in the terminal, and the terminal's input and output
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

// imports the database connection pool
import { pool } from "./db.ts";

// imports the function that creates the tables from the migration files
import { runMigrations } from "./migrate.ts";

// imports the function that hashes passwords
import { hashPassword } from "./passwords.ts";

// imports the function that deletes every uploaded file
import { deleteAllFiles } from "./file-storage.ts";

// imports the sample data shared with the front end
import {
    sampleActivities,
    sampleAssets,
    sampleComments,
    sampleMemberships,
    sampleProjects,
    sampleStages,
    sampleTasks,
    sampleUsers,
} from "../../src/data/projects.ts";

// the password every sample account uses, so they are easy to try
// (fine for sample data; real accounts each choose their own)
const SAMPLE_PASSWORD = "frameforge123";

// the database's name is the last part of its address (e.g. ".../neondb")
const databaseName = new URL(process.env.DATABASE_URL ?? "postgres://missing").pathname.slice(1);

// the live database is the only one reached over SSL (DATABASE_SSL=true, in .env.production),
// so wiping it needs its name typed first: a slip of the wrong settings file can't do it
if (process.env.DATABASE_SSL === "true") {
    const terminal = createInterface({ input: stdin, output: stdout });
    const answer = await terminal.question(
        `This DELETES everything in the LIVE database "${databaseName}". ` +
            "Type its name to continue: ",
    );
    terminal.close();

    if (answer.trim() !== databaseName) {
        console.log("Reset cancelled. Nothing was changed.");
        await pool.end();
        process.exit(1);
    }
}

// deletes every table in the database (with its data), however many there are now
// (quote_ident wraps each name in quotes if it needs them; string_agg joins them with commas)
const tables = await pool.query<{ names: string | null }>(
    `SELECT string_agg(quote_ident(tablename), ', ') AS names
     FROM pg_tables WHERE schemaname = 'public'`,
);

if (tables.rows[0].names) {
    await pool.query(`DROP TABLE ${tables.rows[0].names} CASCADE`);
}

// creates the empty tables, exactly as every other database gets them
await runMigrations();

// borrows one connection from the pool, because every query in a transaction must use the same one
const client = await pool.connect();

try {
    // starts the transaction: nothing below is saved until COMMIT
    await client.query("BEGIN");

    // inserts the sample accounts, each with its own hash of the sample password
    // (already verified, because nobody can receive email at the sample addresses)
    for (const user of sampleUsers) {
        await client.query(
            `INSERT INTO users (id, name, email, password_hash, email_verified_at)
             VALUES ($1, $2, $3, $4, NOW())`,
            [user.id, user.name, user.email, await hashPassword(SAMPLE_PASSWORD)],
        );
    }

    // inserts the projects
    for (const project of sampleProjects) {
        await client.query(
            `INSERT INTO projects (id, name, description, category, status, start_date, deadline)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
                project.id,
                project.name,
                project.description,
                project.category,
                project.status,
                project.startDate,
                project.deadline,
            ],
        );
    }

    // inserts the stages ("order" is called "position" in the database)
    for (const stage of sampleStages) {
        await client.query(
            `INSERT INTO stages (id, project_id, name, description, position)
             VALUES ($1, $2, $3, $4, $5)`,
            [stage.id, stage.projectId, stage.name, stage.description, stage.order],
        );
    }

    // inserts the tasks
    for (const task of sampleTasks) {
        await client.query(
            `INSERT INTO tasks (id, project_id, stage_id, assignee_id, title, description,
                                priority, status, start_date, due_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
                task.id,
                task.projectId,
                task.stageId,
                task.assigneeId,
                task.title,
                task.description,
                task.priority,
                task.status,
                task.startDate,
                task.dueDate,
            ],
        );
    }

    // inserts the dependencies after every task exists, since each one points at two tasks
    for (const task of sampleTasks) {
        for (const dependsOnId of task.dependsOn) {
            await client.query(
                "INSERT INTO task_dependencies (task_id, depends_on_id) VALUES ($1, $2)",
                [task.id, dependsOnId],
            );
        }
    }

    // inserts the assets, with their versions and the tasks they are used in
    for (const asset of sampleAssets) {
        await client.query(
            `INSERT INTO assets (id, project_id, stage_id, name, description, category, creator,
                                 status, approved_version, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
                asset.id,
                asset.projectId,
                asset.stageId,
                asset.name,
                asset.description,
                asset.category,
                asset.creator,
                asset.status,
                asset.approvedVersion,
                asset.updatedAt,
            ],
        );

        for (const version of asset.versions) {
            await client.query(
                `INSERT INTO asset_versions (asset_id, number, file_location, note, created_at)
                 VALUES ($1, $2, $3, $4, $5)`,
                [asset.id, version.number, version.fileLocation, version.note, version.createdAt],
            );
        }

        for (const taskId of asset.taskIds) {
            await client.query("INSERT INTO asset_tasks (asset_id, task_id) VALUES ($1, $2)", [
                asset.id,
                taskId,
            ]);
        }
    }

    // inserts the comments, filling in task_id or asset_id depending on what each is on
    for (const comment of sampleComments) {
        await client.query(
            `INSERT INTO comments (id, project_id, task_id, asset_id, author_id, author, text,
                                   created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                comment.id,
                comment.projectId,
                comment.targetType === "task" ? comment.targetId : null,
                comment.targetType === "asset" ? comment.targetId : null,
                comment.authorId,
                comment.author,
                comment.text,
                comment.createdAt,
            ],
        );
    }

    // inserts who belongs to each project, and their roles
    for (const membership of sampleMemberships) {
        await client.query(
            "INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3)",
            [membership.projectId, membership.userId, membership.role],
        );
    }

    // inserts the activity history, linking each entry to the sample account with its author's name
    for (const activity of sampleActivities) {
        const author = sampleUsers.find((user) => user.name === activity.author);

        await client.query(
            `INSERT INTO activities (id, project_id, author_id, author, action, target_name, detail,
                                     created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                activity.id,
                activity.projectId,
                author?.id ?? null,
                activity.author,
                activity.action,
                activity.targetName,
                activity.detail,
                activity.createdAt,
            ],
        );
    }

    // saves everything at once
    await client.query("COMMIT");

    // the files table is empty again, so the uploaded files go too
    await deleteAllFiles();

    console.log(
        `Database reset: ${sampleUsers.length} accounts, ` +
            `${sampleProjects.length} projects, ${sampleMemberships.length} memberships, ` +
            `${sampleStages.length} stages, ` +
            `${sampleTasks.length} tasks, ${sampleAssets.length} assets, ` +
            `${sampleComments.length} comments, ${sampleActivities.length} activity entries.`,
    );
    console.log(
        `Sample accounts use the password "${SAMPLE_PASSWORD}" (e.g. alex@frameforge.test).`,
    );
} catch (error) {
    // undoes everything since BEGIN, leaving the database exactly as it was
    await client.query("ROLLBACK");

    // (the tables were already emptied above, so running the reset again starts afresh)
    console.error("Adding the sample data failed. Run the reset again.", error);
    process.exitCode = 1;
} finally {
    // returns the connection, then closes the pool so the script can finish
    client.release();
    await pool.end();
}