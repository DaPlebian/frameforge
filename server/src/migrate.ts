/*
    migrate.ts

    Purpose:
    Brings the database's tables up to date, without deleting any data.

    Responsibilities:
    - Read the numbered SQL files in server/migrations, in order.
    - Run each file the database hasn't had yet, and record it in schema_migrations.
    - Refuse to continue if an applied file has been edited or deleted since.
    - Adopt a database created before migrations existed, without running 001 on it again.

    Note:
    The server runs this every time it starts (index.ts), and "npm run db:migrate" runs it
    by hand. A file that has run is never edited: a change goes in a new file.
*/

// imports the tool for hashing a file's contents from Node's crypto module
import { createHash } from "node:crypto";

// imports the functions that list a folder and read a file's text
import { readdir, readFile } from "node:fs/promises";

// imports the function that turns a file:// address into a normal path
import { fileURLToPath } from "node:url";

// imports the database connection pool
import { pool } from "./db.ts";

// the folder of migration files (server/migrations, one level up from this file)
export const MIGRATIONS_FOLDER = fileURLToPath(new URL("../migrations/", import.meta.url));

// the first migration: the tables as they were before migrations existed
const INITIAL_MIGRATION = "001_initial.sql";

// any number works, as long as every copy of the server uses the same one (see the lock below)
const MIGRATION_LOCK = 2121;

// describes one migration file
interface MigrationFile {
    name: string;
    sql: string;

    // a SHA-256 hash of the contents, to notice if the file is edited after it has run
    checksum: string;
}

// describes one row of schema_migrations
interface AppliedMigration {
    name: string;
    checksum: string;
}

// prints a message, except during the tests (whose output would fill up with them)
function log(message: string) {
    if (!process.env.VITEST) {
        console.log(message);
    }
}

// reads every .sql file in the folder, sorted by name (001_..., 002_..., ...)
async function readMigrationFiles(folder: string): Promise<MigrationFile[]> {
    const names = (await readdir(folder)).filter((name) => name.endsWith(".sql")).sort();

    return Promise.all(
        names.map(async (name) => {
            const sql = await readFile(`${folder}/${name}`, "utf8");
            const checksum = createHash("sha256").update(sql).digest("hex");

            return { name, sql, checksum };
        }),
    );
}

// runs every migration the database hasn't had yet, and returns the names of the ones it ran
// (the folder can be changed for the tests)
export async function runMigrations(folder = MIGRATIONS_FOLDER): Promise<string[]> {
    const files = await readMigrationFiles(folder);

    // borrows one connection, because the lock and each migration's transaction belong to it
    const client = await pool.connect();

    try {
        // waits if another copy of the server is migrating, so two never run the same file
        // (an "advisory" lock only means something to code that asks for it, like this)
        await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK]);

        // checks for a database made before migrations: it has tables, but no record of them
        const existing = await client.query<{ hasRecord: boolean; hasTables: boolean }>(
            `SELECT to_regclass('public.schema_migrations') IS NOT NULL AS "hasRecord",
                    to_regclass('public.users') IS NOT NULL AS "hasTables"`,
        );
        const { hasRecord, hasTables } = existing.rows[0];

        await client.query(
            `CREATE TABLE IF NOT EXISTS schema_migrations (
                 name       TEXT PRIMARY KEY,
                 checksum   TEXT NOT NULL,
                 applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
             )`,
        );

        // its tables already match 001 (they came from the same SQL), so 001 is only recorded:
        // running it would fail, because the tables already exist
        if (!hasRecord && hasTables) {
            const initial = files.find((file) => file.name === INITIAL_MIGRATION);

            if (!initial) {
                throw new Error(`${INITIAL_MIGRATION} is missing from ${folder}.`);
            }

            await client.query("INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)", [
                initial.name,
                initial.checksum,
            ]);
            log(`Migrations: recorded ${INITIAL_MIGRATION} as already applied (existing tables).`);
        }

        const applied = await client.query<AppliedMigration>(
            "SELECT name, checksum FROM schema_migrations",
        );

        // an applied file must still exist, unchanged: otherwise the database and the files
        // no longer agree, and running anything else could make it worse
        for (const row of applied.rows) {
            const file = files.find((candidate) => candidate.name === row.name);

            if (!file) {
                throw new Error(`Migration ${row.name} has been applied, but its file is missing.`);
            }

            if (file.checksum !== row.checksum) {
                throw new Error(
                    `Migration ${row.name} was edited after it was applied. ` +
                        "Put the change in a new migration file instead.",
                );
            }
        }

        const appliedNames = new Set(applied.rows.map((row) => row.name));
        const ranNow: string[] = [];

        for (const file of files) {
            if (appliedNames.has(file.name)) continue;

            // runs the file and records it together: if any statement fails, neither happens
            try {
                await client.query("BEGIN");
                await client.query(file.sql);
                await client.query(
                    "INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)",
                    [file.name, file.checksum],
                );
                await client.query("COMMIT");
            } catch (error) {
                await client.query("ROLLBACK");
                throw new Error(`Migration ${file.name} failed, so nothing in it was applied.`, {
                    cause: error,
                });
            }

            ranNow.push(file.name);
            log(`Migrations: applied ${file.name}`);
        }

        return ranNow;
    } finally {
        // lets the next server migrate, and returns the connection
        // (closing a connection would also release the lock, but this one goes back to the pool)
        await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK]);
        client.release();
    }
}

// when run as a command ("npm run db:migrate"), migrates, then closes the pool so it can finish
if (import.meta.main) {
    try {
        const ranNow = await runMigrations();

        if (ranNow.length === 0) {
            console.log("Migrations: the database is already up to date.");
        }
    } catch (error) {
        console.error(error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}