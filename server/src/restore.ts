/*
    restore.ts

    Purpose:
    Puts a backup made by backup.ts back into a database.

    Responsibilities:
    - Read the backup file (a .sql.gz downloaded from the backups bucket) and check it.
    - Ask for the database's name to be typed first, because everything in it is replaced.
    - Delete the current tables and load the backup in ONE transaction, so a failure
      changes nothing.

    Note:
    Run it with "npm run db:restore -- <path to the backup file>". Uploaded files aren't in
    the backup (they stay in R2), so a file deleted since then shows as missing.
*/

// imports the function that runs another program (psql)
import { spawn } from "node:child_process";

// imports the function that waits for an event
import { once } from "node:events";

// imports the function that reads a file
import { readFile } from "node:fs/promises";

// imports the tool for asking a question in the terminal, and the terminal's input and output
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

// imports the function that uncompresses gzip
import { gunzipSync } from "node:zlib";

// imports the database connection pool
import { pool } from "./db.ts";

// imports the helpers for running PostgreSQL's programs
import { pgEnvironment, pgProgram } from "./pg-tools.ts";

// the backup file, given after "--" in the npm command
const backupPath = process.argv[2];

// the database's name is the last part of its address (e.g. ".../neondb")
const databaseName = new URL(process.env.DATABASE_URL ?? "postgres://missing").pathname.slice(1);

if (!backupPath) {
    console.log("Give the backup file: npm run db:restore -- path/to/frameforge-....sql.gz");
    await pool.end();
    process.exit(1);
}

// reads the backup, uncompressing it if it ends in .gz
const file = await readFile(backupPath);
const sql = backupPath.endsWith(".gz") ? gunzipSync(file).toString("utf8") : file.toString("utf8");

if (!sql.includes("CREATE TABLE public.users ")) {
    console.log(`${backupPath} doesn't look like a FrameForge backup. Nothing was changed.`);
    await pool.end();
    process.exit(1);
}

// everything in the database is replaced, so its name must be typed first (live or not)
const terminal = createInterface({ input: stdin, output: stdout });
const answer = await terminal.question(
    `This REPLACES everything in the database "${databaseName}" with ${backupPath}. ` +
        "Type the database's name to continue: ",
);
terminal.close();

if (answer.trim() !== databaseName) {
    console.log("Restore cancelled. Nothing was changed.");
    await pool.end();
    process.exit(1);
}

// lists the current tables, so the same transaction can delete them before loading the backup
// (quote_ident wraps each name in quotes if it needs them; string_agg joins them with commas)
const tables = await pool.query<{ names: string | null }>(
    `SELECT string_agg('public.' || quote_ident(tablename), ', ') AS names
     FROM pg_tables WHERE schemaname = 'public'`,
);

const dropTables = tables.rows[0].names ? `DROP TABLE ${tables.rows[0].names} CASCADE;\n` : "";

// psql runs the backup's SQL (pg_dump's files need psql, not the pg package)
// --single-transaction: all or nothing; ON_ERROR_STOP: the first error stops (and undoes) it all
const psql = spawn(
    pgProgram("psql"),
    [
        "--no-psqlrc",
        "--quiet",
        "--single-transaction",
        "--set",
        "ON_ERROR_STOP=1",
        "--dbname",
        process.env.DATABASE_URL!,
    ],
    {
        // the settings for a checked SSL connection to the live database (see pg-tools.ts)
        env: pgEnvironment(),

        // the SQL goes in through stdin; psql's replies ("SET", "COPY 4") are ignored,
        // and its error messages go straight to this terminal
        stdio: ["pipe", "ignore", "inherit"],
    },
);

psql.stdin.end(dropTables + sql);
const [exitCode] = await once(psql, "close");

if (exitCode !== 0) {
    console.error("The restore failed (see the error above). Nothing was changed.");
    await pool.end();
    process.exit(1);
}

// shows what came back
const counts = await pool.query<{ users: number; projects: number; tasks: number }>(
    `SELECT (SELECT COUNT(*)::int FROM users) AS users,
            (SELECT COUNT(*)::int FROM projects) AS projects,
            (SELECT COUNT(*)::int FROM tasks) AS tasks`,
);
const { users, projects, tasks } = counts.rows[0];

console.log(`Restored ${databaseName}: ${users} accounts, ${projects} projects, ${tasks} tasks.`);
console.log(
    "Any migrations newer than the backup run the next time the server starts (or db:migrate).",
);

await pool.end();