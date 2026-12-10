/*
    errors.ts

    Purpose:
    Turns errors into clear replies the app can show.

    Responsibilities:
    - Answer requests for API addresses that don't exist with 404.
    - Answer problems with the data sent with 400 (or 409 for duplicates),
      saying what was wrong.
    - Answer an HttpError with the status code and message it carries.
    - Answer an upload that is too large with 413.
    - Answer anything unexpected with 500, and log it for the developer.
*/

// imports the types of a normal route function and an error-handling function
import type { ErrorRequestHandler, RequestHandler } from "express";

// imports the error the validation checks throw
import { ValidationError } from "./validation.ts";

// imports the largest upload allowed, for the "too large" message
import { MAX_FILE_SIZE_MB } from "../../src/data/files.ts";

// an error that becomes a reply with its own status code and message
// (e.g. throw new HttpError(403, "...") from anywhere in a route)
export class HttpError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

// describes the reply sent for one kind of database error
interface ErrorReply {
    status: number;
    message: string;
}

// PostgreSQL's codes for data it refused, and the reply each one gets
// (the full list: postgresql.org/docs/current/errcodes-appendix.html)
const DATABASE_ERRORS: Record<string, ErrorReply> = {
    "22P02": { status: 400, message: "A value has the wrong format." },
    "22007": { status: 400, message: "A date is not valid." },
    "22008": { status: 400, message: "A date is out of range." },
    "23502": { status: 400, message: "A required value is missing." },
    "23503": { status: 400, message: "The change refers to something that doesn't exist." },
    "23505": { status: 409, message: "Something with the same ID or number already exists." },
    "23514": { status: 400, message: "A value isn't one FrameForge allows." },
};

// answers requests for /api addresses that no route handles
export const handleUnknownRoute: RequestHandler = (_request, response) => {
    response.status(404).json({ error: "There is no API route at this address." });
};

// handles any error a route throws; Express knows it handles errors because it takes four values
export const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    // the data failed one of the checks in validation.ts
    if (error instanceof ValidationError) {
        response.status(400).json({ error: error.message });
        return;
    }

    // a route decided on the reply itself (e.g. 403 for a change the user's role doesn't allow)
    if (error instanceof HttpError) {
        response.status(error.status).json({ error: error.message });
        return;
    }

    // an upload was bigger than express.raw's limit allows (413 means "content too large")
    if (error.type === "entity.too.large") {
        response
            .status(413)
            .json({ error: `That file is too large. The limit is ${MAX_FILE_SIZE_MB} MB.` });
        return;
    }

    // express.json couldn't read the request body, because it wasn't valid JSON
    if (error.type === "entity.parse.failed") {
        response.status(400).json({ error: "The request body isn't valid JSON." });
        return;
    }

    // the database refused the data (the checks above should catch almost everything first)
    const databaseError: ErrorReply | undefined = DATABASE_ERRORS[error.code];
    if (databaseError) {
        response.status(databaseError.status).json({ error: databaseError.message });
        return;
    }

    // anything else is a bug or an outage, so the details are logged for the developer only
    console.error("Request failed:", error);
    response.status(500).json({ error: "Something went wrong on the server." });
};