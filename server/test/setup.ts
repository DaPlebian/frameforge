/*
    setup.ts

    Purpose:
    Prepares the test database once, before any test runs.

    Responsibilities:
    - Refuse to continue unless DATABASE_URL points at a database whose name ends in "_test",
      so the tests can never wipe the real FrameForge database.
    - Reset the test database with the same script as "npm run db:reset".
*/

// imports the function that runs another program and waits for it to finish
import { execFileSync } from "node:child_process";

// Vitest runs this function once, before the first test file
export default function setup() {
    // the database's name is the last part of its address (e.g. ".../frameforge_test")
    const address = new URL(process.env.DATABASE_URL ?? "postgres://missing");
    const databaseName = address.pathname.slice(1);

    if (!databaseName.endsWith("_test")) {
        throw new Error(
            `The tests delete everything in their database, so they only run on one whose ` +
                `name ends in "_test". DATABASE_URL in .env.test names "${databaseName}".`,
        );
    }

    // runs reset-db.ts with Node, as "npm run db:reset" does; it gets this process's settings,
    // which came from .env.test (stdio: "inherit" shows its messages in this terminal)
    execFileSync(process.execPath, ["src/reset-db.ts"], { stdio: "inherit" });
}