/*
    migrations.test.ts

    Purpose:
    Tests the migration runner (migrate.ts) on the test database.

    Note:
    Each test uses its own temporary folder of migration files, starting with a copy of the
    real 001_initial.sql, and puts the database back the way it found it.
*/

// imports the functions that copy, create, write, and delete files and folders
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";

// imports the system's folder for temporary files
import { tmpdir } from "node:os";

// imports the test tools
import { afterAll, afterEach, describe, expect, it } from "vitest";

// imports the database connection pool, and the migration runner and its real folder
import { pool } from "../src/db.ts";
import { MIGRATIONS_FOLDER, runMigrations } from "../src/migrate.ts";

// the temporary folders made by the tests, deleted after each test
const folders: string[] = [];

// makes a temporary migrations folder holding 001_initial.sql plus the given extra files
async function makeFolder(extraFiles: Record<string, string> = {}): Promise<string> {
    const folder = await mkdtemp(`${tmpdir()}/frameforge-migrations-`);
    folders.push(folder);

    await copyFile(`${MIGRATIONS_FOLDER}/001_initial.sql`, `${folder}/001_initial.sql`);

    for (const [name, sql] of Object.entries(extraFiles)) {
        await writeFile(`${folder}/${name}`, sql);
    }

    return folder;
}

// checks whether a table exists
async function tableExists(name: string): Promise<boolean> {
    const result = await pool.query<{ exists: boolean }>(
        "SELECT to_regclass($1) IS NOT NULL AS exists",
        [`public.${name}`],
    );
    return result.rows[0].exists;
}

// lists the recorded migrations, in order
async function recordedMigrations(): Promise<string[]> {
    const result = await pool.query<{ name: string }>(
        "SELECT name FROM schema_migrations ORDER BY name",
    );
    return result.rows.map((row) => row.name);
}

afterEach(async () => {
    // removes anything a test added, so the next test (and file) starts from the real state
    await pool.query("DROP TABLE IF EXISTS migration_test");
    await pool.query("DELETE FROM schema_migrations WHERE name <> '001_initial.sql'");

    for (const folder of folders.splice(0)) {
        await rm(folder, { recursive: true, force: true });
    }
});

// closes the database connections, so the test run can finish
afterAll(async () => {
    await pool.end();
});

describe("migrations", () => {
    it("has nothing to do on an up-to-date database", async () => {
        expect(await runMigrations()).toEqual([]);
    });

    it("runs a new migration once, and records it", async () => {
        const folder = await makeFolder({
            "002_test.sql": "CREATE TABLE migration_test (id INT PRIMARY KEY);",
        });

        expect(await runMigrations(folder)).toEqual(["002_test.sql"]);
        expect(await tableExists("migration_test")).toBe(true);
        expect(await recordedMigrations()).toEqual(["001_initial.sql", "002_test.sql"]);

        // a second run finds nothing new
        expect(await runMigrations(folder)).toEqual([]);
    });

    it("leaves nothing behind when a migration fails", async () => {
        const folder = await makeFolder({
            "002_broken.sql": "CREATE TABLE migration_test (id INT); SELECT * FROM no_such_table;",
        });

        await expect(runMigrations(folder)).rejects.toThrow("002_broken.sql failed");

        // the table from its first statement was undone, and it wasn't recorded
        expect(await tableExists("migration_test")).toBe(false);
        expect(await recordedMigrations()).toEqual(["001_initial.sql"]);
    });

    it("refuses to run when an applied migration has been edited", async () => {
        const folder = await makeFolder({ "002_test.sql": "SELECT 1;" });
        await runMigrations(folder);

        // the same name, with different contents
        await writeFile(`${folder}/002_test.sql`, "SELECT 2;");

        await expect(runMigrations(folder)).rejects.toThrow("was edited after it was applied");
    });

    it("refuses to run when an applied migration's file is missing", async () => {
        const folder = await makeFolder({ "002_test.sql": "SELECT 1;" });
        await runMigrations(folder);

        await rm(`${folder}/002_test.sql`);

        await expect(runMigrations(folder)).rejects.toThrow("its file is missing");
    });

    it("adopts a database made before migrations, without running 001 on it", async () => {
        // a database from before Phase 21: all the tables, but no record of migrations
        await pool.query("DROP TABLE schema_migrations");

        // running 001 again would fail ("relation users already exists"), so this
        // only passes if 001 is recorded instead of run
        expect(await runMigrations()).toEqual([]);
        expect(await recordedMigrations()).toEqual(["001_initial.sql"]);

        // the sample data is still there
        const users = await pool.query("SELECT 1 FROM users");
        expect(users.rowCount).toBeGreaterThan(0);
    });
});