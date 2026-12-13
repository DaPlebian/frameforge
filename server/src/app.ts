/*
    app.ts

    Purpose:
    Builds the FrameForge API: the Express application and all of its routes.

    Responsibilities:
    - Create the Express application.
    - Define the API's routes: a wake-up ping, a health check, loading all data, saving changes,
      files, and accounts.
    - Answer unknown addresses and error with clear replies (see errors.ts).

    Note:
    This file only builds the application. index.ts starts it on a port, and the tests in
    server/test start their own copy on a free port, so the two never get in each other's way.
*/

// imports the Express web framework, and the type of an error-handling function
import express from "express";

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

// imports the routes for signing up, signing in, and signing out
import { authRoutes } from "./routes/auth.ts";

// imports the routes that manage project members
import { memberRoutes } from "./routes/members.ts";

// imports the routes that upload and send files
import { fileRoutes } from "./routes/files.ts";

// imports the notification routes
import { notificationRoutes } from "./routes/notifications.ts";

// imports the function that turns away anyone who isn't signed in
import { requireSignIn } from "./sessions.ts";

// imports the functions that answer unknown addresses and errors
import { handleError, handleUnknownRoute } from "./errors.ts";

// creates the Express application ("export" lets index.ts and the tests use it)
export const app = express();

// stops Express from announcing itself in every reply (no need to tell attackers what runs here)
app.disable("x-powered-by");

// tells browsers and Vercel's proxy never to keep a copy of an API reply,
// since replies hold each user's own data
app.use("/api", (_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
});

// reads JSON sent in request bodies, so routes can use request.body
app.use(express.json());

// answers straight away WITHOUT using the database: a scheduled ping every 10 minutes
// keeps the free server awake, while the database can still sleep (and save its free
// hours) between visits
app.get("/api/ping", (_request, response) => {
    response.json({ status: "awake" });
});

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
app.get("/api/data", requireSignIn, async (_request, response) => {
    try {
        // only the projects the signed-in user belongs to, and everything in them
        response.json(await loadAllData(response.locals.user.id));
    } catch (error) {
        console.error("Loading data failed:", error);

        // 500 means "internal server error": something went wrong on the server's side
        response.status(500).json({ error: "Could not load data from the database." });
    }
});

// places each group of routes under its own address
// (requireSignIn runs first, so only signed-in users reach these routes)
app.use("/api/projects", requireSignIn, projectRoutes);
app.use("/api/stages", requireSignIn, stageRoutes);
app.use("/api/tasks", requireSignIn, taskRoutes);
app.use("/api/assets", requireSignIn, assetRoutes);
app.use("/api/comments", requireSignIn, commentRoutes);
app.use("/api/members", requireSignIn, memberRoutes);
app.use("/api/files", requireSignIn, fileRoutes);
app.use("/api/notifications", requireSignIn, notificationRoutes);

// the account routes stay open, since people have to reach them to sign in
app.use("/api/auth", authRoutes);

// answers any other /api address with 404, as JSON (after every route, so it only gets the leftovers)
app.use("/api", handleUnknownRoute);

// handles any error a route throws (always added last)
app.use(handleError);