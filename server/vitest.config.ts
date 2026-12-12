/*
    vitest.config.ts

    Purpose:
    Settings for the server's tests (npm test, in the server folder).
*/

// imports Vitest's configuration helper
import { defineConfig } from "vitest/config";

// reads .env.test into process.env, so the tests use the test database instead of the real one
// (it stops with an error if .env.test is missing, rather than falling back to .env)
process.loadEnvFile(".env.test");

export default defineConfig({
    test: {
        // runs once before any test: empties the test database and adds the sample data
        globalSetup: "./test/setup.ts",

        // runs the test files one at a time, because they share one database
        fileParallelism: false,
    },
});