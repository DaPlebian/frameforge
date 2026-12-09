/*
    db.ts

    Purpose:
    Connects the server to the FrameForge PostgreSQL database.

    Responsibilities:
    - Create the connection pool every query goes through.
    - Read the database's address from the DATABASE_URL setting in .env.
*/

// imports the connection pool from the "pg" PostgreSQL library
import { Pool } from "pg";

// stops straight away with a clear message if the database address is missing
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Add it to server/.env (see .env.example).");
}

// a pool keeps a few database connections open and shares them between requests
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });