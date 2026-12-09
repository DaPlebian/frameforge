/*
    auth.ts

    Purpose:
    The API routes for accounts: signing up, signing in, signing out, and account settings.

    Responsibilities:
    - Create an account with a hashed password, and sign the new user in.
    - Sign a user in when their email and password match.
    - Sign a user out by ending their session.
    - Tell the app who is signed in.
    - Change the signed-in user's name, email, or password.
    - Sign the signed-in user out of every other browser.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the database connection pool
import { pool } from "../db.ts";

// imports the functions that hash and check passwords
import { hashPassword, verifyPassword } from "../passwords.ts";

import {
    endOtherSessions,
    endSession,
    getSessionUser,
    requireSignIn,
    startSession,
} from "../sessions.ts";

import { readPasswordChange, readProfile, readSignIn, readSignUp } from "../validation.ts";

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

// PATCH /api/auth/me: changes the signed-in user's name and email
// (requireSignIn runs first, because only this route and the ones below need a signed-in user)
authRoutes.patch("/me", requireSignIn, async (request, response) => {
    const { name, email } = readProfile(request.body);
    const userId = response.locals.user.id;

    // the new email can't belong to someone else (keeping your own is fine)
    const taken = await pool.query("SELECT 1 FROM users WHERE email = $1 AND id <> $2", [
        email,
        userId,
    ]);

    if (taken.rowCount) {
        response.status(409).json({ error: "Another account already uses this email." });
        return;
    }

    const result = await pool.query<User>(
        `UPDATE users SET name = $2, email = $3 WHERE id = $1
         RETURNING id, name, email`,
        [userId, name, email],
    );

    response.json({ user: result.rows[0] });
});

// PUT /api/auth/password: changes the signed-in user's password, after checking the current one,
// then signs them out of every other browser
authRoutes.put("/password", requireSignIn, async (request, response) => {
    const { currentPassword, newPassword } = readPasswordChange(request.body);
    const userId = response.locals.user.id;

    const result = await pool.query<{ passwordHash: string }>(
        `SELECT password_hash AS "passwordHash" FROM users WHERE id = $1`,
        [userId],
    );

    // 400, not 401: the user IS signed in, and a 401 would send them to the sign-in page
    if (!(await verifyPassword(currentPassword, result.rows[0].passwordHash))) {
        response.status(400).json({ error: "Your current password is incorrect." });
        return;
    }

    await pool.query("UPDATE users SET password_hash = $2 WHERE id = $1", [
        userId,
        await hashPassword(newPassword),
    ]);

    // anyone signed in elsewhere with the old password is signed out
    const endedCount = await endOtherSessions(request, userId);

    response.json({ endedCount });
});

// DELETE /api/auth/sessions: signs the signed-in user out of every other browser
authRoutes.delete("/sessions", requireSignIn, async (request, response) => {
    const endedCount = await endOtherSessions(request, response.locals.user.id);

    response.json({ endedCount });
});