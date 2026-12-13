/*
    sessions.ts

    Purpose:
    Remembers who is signed in, using a cookie and the sessions table.

    Responsibilities:
    - Start a session when someone signs in, and give their browser a cookie for it.
    - Find the signed-in user from the cookie a request carries.
    - End a session when someone signs out.
    - End every other session of a user, to sign them out everywhere else.
    - Turn away requests from anyone who isn't signed in.

    How It Works:
    Signing in creates a long random token. The browser keeps the token in a cookie and
    sends it with every request. The database only keeps a hash of the token, so even
    someone who could read the sessions table couldn't use it to sign in.
*/

// imports the tools for random tokens and hashing from Node's crypto module
import { createHash, randomBytes } from "node:crypto";

// imports the types of a request, a response, and a middleware function
import type { Request, RequestHandler, Response } from "express";

// imports the database connection pool
import { pool } from "./db.ts";

// imports the account type shared with the front end
import type { User } from "../../src/data/projects.ts";

// tells TypeScript that response.locals can hold the signed-in user (requireSignIn puts it there)
declare global {
    // Express's own types are written as a namespace, so adding to them needs one too
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Locals {
            user: User;
        }
    }
}

// the cookie's name
const SESSION_COOKIE = "frameforge_session";

// how long a session lasts before the user has to sign in again
const SESSION_DAYS = 30;

// turns a token into the hash stored in the database (SHA-256 is fast, which is fine here,
// because the token is long and random, unlike a password)
// (email-tokens.ts hashes its link tokens the same way)
export function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

// reads one cookie from a request ("name=value; other=value" in the Cookie header)
function readCookie(request: Request, name: string): string | null {
    for (const part of (request.headers.cookie ?? "").split(";")) {
        const [key, value] = part.trim().split("=");
        if (key === name && value) return value;
    }

    return null;
}

// starts a session for a user and sends their browser the cookie for it
export async function startSession(response: Response, userId: string) {
    // 32 random bytes, written as URL-safe text
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

    // removes expired sessions while it's here, so the table doesn't grow forever
    await pool.query("DELETE FROM sessions WHERE expires_at < NOW()");

    await pool.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
        hashToken(token),
        userId,
        expiresAt,
    ]);

    response.cookie(SESSION_COOKIE, token, {
        // JavaScript in the page can't read it, so injected scripts can't steal it
        httpOnly: true,

        // only sent with requests from FrameForge's own pages
        sameSite: "lax",

        // only sent over HTTPS once the app is deployed (Phase 18)
        secure: process.env.NODE_ENV === "production",

        path: "/",
        expires: expiresAt,
    });
}

// returns the user signed in on this request, or null if there isn't one
export async function getSessionUser(request: Request): Promise<User | null> {
    const token = readCookie(request, SESSION_COOKIE);
    if (!token) return null;

    // JOIN combines each session with its user's row; expired sessions don't count
    const result = await pool.query<User>(
        `SELECT users.id, users.name, users.email
         FROM sessions
         JOIN users ON users.id = sessions.user_id
         WHERE sessions.token_hash = $1 AND sessions.expires_at > NOW()`,
        [hashToken(token)],
    );

    return result.rows[0] ?? null;
}

// ends the session on this request (if there is one) and removes the browser's cookie
export async function endSession(request: Request, response: Response) {
    const token = readCookie(request, SESSION_COOKIE);

    if (token) {
        await pool.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
    }

    response.clearCookie(SESSION_COOKIE, { path: "/" });
}

// ends all of a user's sessions except the one on this request, and returns how many it ended
export async function endOtherSessions(request: Request, userId: string):
Promise<number> {
    const token = readCookie(request, SESSION_COOKIE) ?? "";

    const result = await pool.query(
        "DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2",
        [userId, hashToken(token)],
    );

    return result.rowCount ?? 0;
}

// runs before the routes it protects: turns away anyone who isn't signed in,
// and hands the signed-in user to the route in response.locals.user
export const requireSignIn: RequestHandler = async (request, response, next) => {
    const user = await getSessionUser(request);

    if (!user) {
        // 401 means "not signed in"
        response.status(401).json({ error: "Please sign in to continue." });
        return;
    }

    response.locals.user = user;

    // passes the request on to the next function, the route itself
    next();
};