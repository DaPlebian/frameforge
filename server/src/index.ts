/*
    index.ts

    Purpose:
    Starts the FrameForge API server.

    Responsibilities:
    - Create the Express application.
    - Define the API's routes.
    - Listen for requests on the port set in .env.
*/

// imports the Express web framework
import express from "express";

// imports the database connection pool
import { pool } from "./db.ts";

// the port the server listens on (3001 unless .env says otherwise)
const PORT = Number(process.env.PORT ?? 3001);

// creates the Express application
const app = express();

// reads JSON sent in request bodies, so routes can use request.body
app.use(express.json());

// reports whether the server and the database are both working
app.get("/api/health", async (_request, response) => {
    try {
        // asks the database for its current time, which proves the connection works
        const result = await pool.query("SELECT NOW() AS time");

        response.json({ status: "ok", database: "connected", time: result.rows[0].time });
    } catch (error) {
        console.error("Database check failed:", error);

        // 503 means "service unavailable": the server is running, but the database is not reachable
        response.status(503).json({ status: "error", database: "unreachable" });
    }
});

// starts listening for requests
app.listen(PORT, () => {
    console.log(`FrameForge API running at http://localhost:${PORT}`);
});
