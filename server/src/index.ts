/*
    index.ts

    Purpose:
    Starts the FrameForge API server.

    Responsibilities:
    - Listen for requests on the port set in .env, using the application built in app.ts.
*/

// imports the Express application, with all of its routes
import { app } from "./app.ts";

// the port the server listens on (3001 unless .env says otherwise)
const PORT = Number(process.env.PORT ?? 3001);

// starts listening for requests
app.listen(PORT, () => {
    console.log(`FrameForge API running at http://localhost:${PORT}`);
});