/*
    index.ts

    Purpose:
    Starts the FrameForge API server.

    Responsibilities:
    - Create the Express application.
    - Define the API's routes: a health check, and loading all data.
    - Listen for requests on the port set in .env.
*/

// imports the Express web framework
import express from "express";

// imports the database connection pool
import { pool } from "./db.ts";

// imports the function that reads all of FrameForge's data
import { loadAllData } from "./load-data.ts";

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

// sends all of FrameForge's data, which the app loads when it starts
app.get("/api/data", async (_request, response) => {
    try {
        response.json(await loadAllData());
    } catch (error) {
        console.error("Loading data failed:", error);

        // 500 means "internal server error": something went wrong on the server's side
        response.status(500).json({ error: "Could not load data from the database." });
    }
});

// starts listening for requests
app.listen(PORT, () => {
    console.log(`FrameForge API running at http://localhost:${PORT}`);
});
