/*
    index.ts

    Purpose:
    Starts the FrameForge API server.

    Responsibilities:
    - Bring the database's tables up to date (migrate.ts).
    - Then listen for requests on the port set in .env, using the application built in app.ts.
*/

// imports the Express application, with all of its routes
import { app } from "./app.ts";

// imports the function that brings the tables up to date
import { runMigrations } from "./migrate.ts";

// the port the server listens on (3001 unless .env says otherwise)
const PORT = Number(process.env.PORT ?? 3001);

// updates the tables BEFORE answering anything, so new code never meets old tables
// (if a migration fails, the server stops here; on Render the previous version keeps running)
await runMigrations();

// starts listening for requests
app.listen(PORT, () => {
    console.log(`FrameForge API running at http://localhost:${PORT}`);
});