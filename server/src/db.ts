/*
    db.ts

    Purpose:
    Connects the server to the FrameForge PostgreSQL database.

    Responsibilities:
    - Create the connection pool every query goes through.
    - Read the database's address from the DATABASE_URL setting in .env.
    - Make dates and times come back as the same text the front end uses.
    - Provide a helper for running several queries as one transaction.
*/

// imports the connection pool, the type converters, and the connection type from the "pg" PostgreSQL library
import { Pool, types, type PoolClient } from "pg";

// imports the function that reads a file's text
import { readFileSync } from "node:fs";

// stops straight away with a clear message if the database address is missing
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Add it to server/.env (see .env.example).");
}

// keeps DATE values as "YYYY-MM-DD" text, instead of turning them into JavaScript Dates
types.setTypeParser(types.builtins.DATE, (value) => value);

// turns TIMESTAMPTZ values into ISO timestamps (e.g. "2026-12-09T14:30:00.000Z")
const parseTimestamp = types.getTypeParser(types.builtins.TIMESTAMPTZ);
types.setTypeParser(types.builtins.TIMESTAMPTZ, (value) => parseTimestamp(value).toISOString());

// the certificate that proves the database server is the real one (Supabase gives each project
// one); DATABASE_CA_FILE names it, inside the server folder, and is only set once deployed
const caFile = process.env.DATABASE_CA_FILE;
const ca = caFile ? readFileSync(new URL(`../${caFile}`, import.meta.url), "utf8") : null;

// a pool keeps a few database connections open and shares them between requests
export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    // with a certificate: encrypts the connection, and refuses a server that can't prove
    // it's the real one; without one (while developing): an ordinary local connection
    ssl: ca ? { ca } : undefined,
});

// runs several queries as one transaction: either all of their changes are saved, or none are
export async function withTransaction<Result>(
    work: (client: PoolClient) => Promise<Result>,
): Promise<Result> {
    // borrows one connection, because every query in a transaction must use the same one
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        const result = await work(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        // undoes every change since BEGIN, then passes the error on to the route
        await client.query("ROLLBACK");
        throw error;
    } finally {
        // always returns the connection to the pool, whether or not there was an error
        client.release();
    }
}