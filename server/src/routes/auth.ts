/*
    auth.ts

    Purpose:
    The API routes for accounts: signing up, signing in, and signing out.

    Responsibilities:
    - Create an account with a hashed password, and sign the new user in.
    - Sign a user in when their email and password match.
    - Sign a user out by ending their session.
    - Tell the app who is signed in.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the database connection pool
import { pool } from "../db.ts";

// imports the functions that hash and check passwords
import { hashPassword, verifyPassword } from "../passwords.ts";

// imports the functions that start, find, and end sessions
import { endSession, getSessionUser, startSession } from "../sessions.ts";

// imports the functions that check the data the app sends
import { readSignIn, readSignUp } from "../validation.ts";

// imports the account type shared with the front end
import type { User } from "../../../src/data/projects.ts";

// describes a users row including its password hash, which never leaves the server
interface UserWithHash extends User {
    passwordHash: string;
}

// groups the account routes; index.ts places them under /api/auth
export const authRoutes = Router();

// POST /api/auth/signup: creates an account and signs the new user in
authRoutes.post("/signup", async (request, response) => {
    const { name, email, password } = readSignUp(request.body);

    // each email can only have one account
    const existing = await pool.query("SELECT 1 FROM users WHERE email = $1", [email]);
    if (existing.rowCount) {
        response.status(409).json({ error: "An account with this email already exists." });
        return;
    }

    // saves the account with the password's hash, never the password itself
    const result = await pool.query<User>(
        `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [name, email, await hashPassword(password)],
    );

    const user = result.rows[0];
    await startSession(response, user.id);

    response.status(201).json({ user });
});

// POST /api/auth/signin: signs a user in if their email and password match
authRoutes.post("/signin", async (request, response) => {
    const { email, password } = readSignIn(request.body);

    const result = await pool.query<UserWithHash>(
        `SELECT id, name, email, password_hash AS "passwordHash" FROM users WHERE email = $1`,
        [email],
    );

    const found = result.rows[0];

    // the same message for a wrong email and a wrong password, so the reply doesn't
    // reveal which emails have accounts
    if (!found || !(await verifyPassword(password, found.passwordHash))) {
        response.status(401).json({ error: "The email or password is incorrect." });
        return;
    }

    await startSession(response, found.id);

    // sends the user back without the password hash
    const user: User = { id: found.id, name: found.name, email: found.email };
    response.json({ user });
});

// POST /api/auth/signout: signs the current user out
authRoutes.post("/signout", async (request, response) => {
    await endSession(request, response);
    response.sendStatus(204);
});

// GET /api/auth/me: tells the app who is signed in ({ user: null } when nobody is)
authRoutes.get("/me", async (request, response) => {
    response.json({ user: await getSessionUser(request) });
});