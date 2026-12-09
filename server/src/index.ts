/*
    index.ts

    Purpose:
    Starts the FrameForge API server.

    Responsibilities:
    - Create the Express application.
    - Define the API's routes: a health check, loading all data, and saving changes.
    - Turn any unexpected error into a 500 reply.
    - Listen for requests on the port set in .env.
*/

// imports the Express web framework, and the type of an error-handling function
import express, { type ErrorRequestHandler } from "express";

// imports the database connection pool
import { pool } from "./db.ts";

// imports the function that reads all of FrameForge's data
import { loadAllData } from "./load-data.ts";

// imports the routes that save projects, stages, and tasks
import { projectRoutes } from "./routes/projects.ts";
import { stageRoutes } from "./routes/stages.ts";
import { taskRoutes } from "./routes/tasks.ts";
import { assetRoutes } from "./routes/assets.ts";
import { commentRoutes } from "./routes/comments.ts";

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

// places each group of routes under its own address
app.use("/api/projects", projectRoutes);
app.use("/api/stages", stageRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/comments", commentRoutes);

// handles any error a route throws; Express knows it handles errors because it takes four values
const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error("Request failed:", error);
    response.status(500).json({ error: "Something went wrong on the server." });
};
app.use(handleError);

// starts listening for requests
app.listen(PORT, () => {
    console.log(`FrameForge API running at http://localhost:${PORT}`);
});
