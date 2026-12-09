/*
    db.ts

    Purpose:
    Connects the server to the FrameForge PostgreSQL database.

    Responsibilities:
    - Create the connection pool every query goes through.
    - Read the database's address from the DATABASE_URL setting in .env.
    - Make dates and times come back as the same text the front end uses.
*/

// imports the connection pool and the type converters from the "pg" PostgreSQL library
import { Pool, types } from "pg";

// stops straight away with a clear message if the database address is missing
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Add it to server/.env (see .env.example).");
}

// keeps DATE values as "YYYY-MM-DD" text, instead of turning them into JavaScript Dates
types.setTypeParser(types.builtins.DATE, (value) => value);

// turns TIMESTAMPTZ values into ISO timestamps (e.g. "2026-12-09T14:30:00.000Z")
const parseTimestamp = types.getTypeParser(types.builtins.TIMESTAMPTZ);
types.setTypeParser(types.builtins.TIMESTAMPTZ, (value) => parseTimestamp(value).toISOString());

// a pool keeps a few database connections open and shares them between requests
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
