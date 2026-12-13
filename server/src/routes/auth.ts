/*
    auth.ts

    Purpose:
    The API routes for accounts: signing up, verifying an email, signing in, resetting a
    forgotten password, signing out, and account settings.

    Responsibilities:
    - Create an account with a hashed password, and email a link to verify its address.
    - Verify an email address from its link, and sign the user in.
    - Sign a user in when their email and password match and their email is verified.
    - Email a link to reset a forgotten password, and set the new password from it.
    - Sign a user out by ending their session.
    - Tell the app who is signed in.
    - Change the signed-in user's name, email (which must then be verified again), or password.
    - Sign the signed-in user out of every other browser.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the database connection pool
import { pool } from "../db.ts";

// imports the functions that hash and check passwords
import { hashPassword, verifyPassword } from "../passwords.ts";

// imports the functions that send emails, and the app's address for the links in them
import { APP_URL, sendEmail } from "../email.ts";

// imports the functions that create and use the tokens in emailed links
import { createLinkToken, useLinkToken, type LinkPurpose } from "../email-tokens.ts";

import {
    endOtherSessions,
    endSession,
    getSessionUser,
    requireSignIn,
    startSession,
} from "../sessions.ts";

import {
    readEmailOnly,
    readLinkToken,
    readPasswordChange,
    readPasswordReset,
    readProfile,
    readSignIn,
    readSignUp,
} from "../validation.ts";

// imports the account type shared with the front end
import type { User } from "../../../src/data/projects.ts";

// describes a users row including its password hash, which never leaves the server
interface UserWithHash extends User {
    passwordHash: string;
    emailVerified: boolean;
}

// the reply to "forgot password" and "send the link again", whether or not the email has an
// account, so the replies don't reveal which emails are signed up
const LINK_SENT_REPLY = {
    message:
        "If that email has an account, a link is on its way. Check your inbox and spam folder.",
};

// describes one kind of emailed link: the app page it opens, and what the email says
interface LinkEmail {
    page: string;
    subject: string;
    intro: string;
    label: string;
    outro: string;
}

// what each kind of email says
const LINK_EMAILS: Record<LinkPurpose, LinkEmail> = {
    verify: {
        page: "verify-email",
        subject: "Verify your FrameForge email",
        intro: "Welcome to FrameForge! Open this link to verify your email address and sign in.",
        label: "Verify my email",
        outro:
            "The link works for 24 hours. " +
            "If you didn't create a FrameForge account, you can ignore this email.",
    },
    reset: {
        page: "reset-password",
        subject: "Reset your FrameForge password",
        intro:
            "Someone asked to reset the password for your FrameForge account. " +
            "Open this link to choose a new one.",
        label: "Choose a new password",
        outro:
            "The link works for 1 hour. " +
            "If you didn't ask for this, you can ignore this email: your password stays the same.",
    },
};

// emails a user a link for verifying their email or resetting their password
// (does nothing if the same link was sent less than a minute ago, so it can't be spammed)
async function sendLinkEmail(user: User, purpose: LinkPurpose) {
    const token = await createLinkToken(user.id, user.email, purpose);
    if (!token) return;

    const content = LINK_EMAILS[purpose];

    await sendEmail({
        to: user.email,
        subject: content.subject,
        intro: `Hi ${user.name}! ${content.intro}`,
        linkLabel: content.label,
        link: `${APP_URL}/${content.page}?token=${token}`,
        outro: content.outro,
    });
}

// finds an account by its email (null when there is none)
async function findUserByEmail(email: string) {
    const result = await pool.query<User & { emailVerified: boolean }>(
        `SELECT id, name, email, email_verified_at IS NOT NULL AS "emailVerified"
         FROM users WHERE email = $1`,
        [email],
    );

    return result.rows[0] ?? null;
}

// groups the account routes; index.ts places them under /api/auth
export const authRoutes = Router();

// POST /api/auth/signup: creates an account and emails a link to verify its address
// (nobody is signed in until the link is opened, so only real, reachable emails get accounts)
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

    // if the email can't be sent, the account is removed again, so signing up can simply be retried
    try {
        await sendLinkEmail(user, "verify");
    } catch (error) {
        await pool.query("DELETE FROM users WHERE id = $1", [user.id]);
        throw error;
    }

    response.status(201).json({ email: user.email });
});

// POST /api/auth/verify-email: verifies an email address with the token from its link,
// then signs the user in
authRoutes.post("/verify-email", async (request, response) => {
    const userId = await useLinkToken(readLinkToken(request.body), "verify");

    if (!userId) {
        response.status(400).json({
            error: "This link has expired or has already been used. Sign in to get a new one.",
        });
        return;
    }

    const result = await pool.query<User>(
        `UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = $1
         RETURNING id, name, email`,
        [userId],
    );

    const user = result.rows[0];
    await startSession(response, user.id);

    response.json({ user });
});

// POST /api/auth/resend-verification: emails a new verification link
authRoutes.post("/resend-verification", async (request, response) => {
    const user = await findUserByEmail(readEmailOnly(request.body));

    // only unverified accounts get a link; the reply is the same either way
    if (user && !user.emailVerified) {
        await sendLinkEmail(user, "verify");
    }

    response.json(LINK_SENT_REPLY);
});

// POST /api/auth/forgot-password: emails a link for choosing a new password
authRoutes.post("/forgot-password", async (request, response) => {
    const user = await findUserByEmail(readEmailOnly(request.body));

    if (user) {
        await sendLinkEmail(user, "reset");
    }

    response.json(LINK_SENT_REPLY);
});

// POST /api/auth/reset-password: sets a new password with the token from a reset link,
// then signs the account out everywhere, so anyone using the old password is signed out
authRoutes.post("/reset-password", async (request, response) => {
    const { token, password } = readPasswordReset(request.body);
    const userId = await useLinkToken(token, "reset");

    if (!userId) {
        response.status(400).json({
            error:
                "This link has expired or has already been used. " +
                "Ask for a new one from the sign-in page.",
        });
        return;
    }

    // opening the emailed link also proves the email is theirs, so it counts as verified
    await pool.query(
        `UPDATE users SET password_hash = $2, email_verified_at = COALESCE(email_verified_at, NOW())
         WHERE id = $1`,
        [userId, await hashPassword(password)],
    );

    await pool.query("DELETE FROM sessions WHERE user_id = $1", [userId]);

    response.json({ message: "Your password has been changed. You can sign in with it now." });
});

// POST /api/auth/signin: signs a user in if their email and password match
authRoutes.post("/signin", async (request, response) => {
    const { email, password } = readSignIn(request.body);

    const result = await pool.query<UserWithHash>(
        `SELECT id, name, email, password_hash AS "passwordHash",
                email_verified_at IS NOT NULL AS "emailVerified"
         FROM users WHERE email = $1`,
        [email],
    );

    const found = result.rows[0];

    // the same message for a wrong email and a wrong password, so the reply doesn't
    // reveal which emails have accounts
    if (!found || !(await verifyPassword(password, found.passwordHash))) {
        response.status(401).json({ error: "The email or password is incorrect." });
        return;
    }

    // the password was right, so it's safe to say the email still needs verifying
    // (code lets the app offer to send the link again)
    if (!found.emailVerified) {
        response.status(403).json({
            error: "Verify your email before signing in. Check your inbox for the link we sent.",
            code: "email_not_verified",
        });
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
// (a new email must be verified again: the user stays signed in here, but can't sign in
// anywhere else until they open the link sent to the new address)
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

    const emailChanged = email !== response.locals.user.email;

    const result = await pool.query<User>(
        `UPDATE users SET name = $2, email = $3,
             email_verified_at = CASE WHEN $4 THEN NULL ELSE email_verified_at END
         WHERE id = $1
         RETURNING id, name, email`,
        [userId, name, email, emailChanged],
    );

    const user = result.rows[0];

    if (emailChanged) {
        await sendLinkEmail(user, "verify");
    }

    response.json({ user, verificationSent: emailChanged });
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