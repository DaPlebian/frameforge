/*
    email-tokens.ts

    Purpose:
    Creates and checks the secret tokens inside the links FrameForge emails.

    Responsibilities:
    - Create a token for verifying an email address or resetting a password.
    - Limit how often emails are sent, so nobody can flood an inbox or use up the free plan.
    - Check a token from a link, and make sure it only works once.

    Note:
    Like session tokens, only a hash of each token is saved, so someone who could read the
    database still couldn't use the links.
*/

// imports the tool for random tokens from Node's crypto module
import { randomBytes } from "node:crypto";

// imports the database connection pool
import { pool } from "./db.ts";

// imports the error that becomes a reply with its own status code
import { HttpError } from "./errors.ts";

// imports the hashing used for session tokens, so both kinds are stored the same way
import { hashToken } from "./sessions.ts";

// what a link is for
export type LinkPurpose = "verify" | "reset";

// how long each kind of link works, in hours (a reset link is more powerful, so it's shorter)
const LINK_HOURS: Record<LinkPurpose, number> = { verify: 24, reset: 1 };

// the most emails FrameForge sends in a day, kept below Brevo's free daily limit (300)
const DAILY_EMAIL_LIMIT = 250;

// creates a link token for an account and its email address
// returns null if one was sent to the same address less than a minute ago (so it isn't sent again)
export async function createLinkToken(
    userId: string,
    email: string,
    purpose: LinkPurpose,
): Promise<string | null> {
    const recent = await pool.query(
        `SELECT 1 FROM email_tokens
         WHERE user_id = $1 AND email = $2 AND purpose = $3
           AND created_at > NOW() - INTERVAL '1 minute'`,
        [userId, email, purpose],
    );

    if (recent.rowCount) return null;

    // counts every email sent in the last 24 hours (each one created a token)
    const today = await pool.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM email_tokens
         WHERE created_at > NOW() - INTERVAL '1 day'`,
    );

    if (today.rows[0].count >= DAILY_EMAIL_LIMIT) {
        throw new HttpError(
            503,
            "FrameForge has sent as many emails as it can today. Please try again tomorrow.",
        );
    }

    // older links of the same kind stop working: only the newest one counts
    await pool.query(
        `UPDATE email_tokens SET used_at = NOW()
         WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL`,
        [userId, purpose],
    );

    // forgets tokens older than a week, so the table doesn't grow forever
    await pool.query("DELETE FROM email_tokens WHERE created_at < NOW() - INTERVAL '7 days'");

    // 32 random bytes, written as URL-safe text, like a session token
    const token = randomBytes(32).toString("base64url");

    await pool.query(
        `INSERT INTO email_tokens (token_hash, user_id, purpose, email, expires_at)
         VALUES ($1, $2, $3, $4, NOW() + make_interval(hours => $5))`,
        [hashToken(token), userId, purpose, email, LINK_HOURS[purpose]],
    );

    return token;
}

// uses up a link token, and returns its account's ID
// returns null if the token is wrong, expired, already used, or for an email the account no
// longer has; the UPDATE both checks and uses it, so two clicks at once can't both succeed
export async function useLinkToken(token: string, purpose: LinkPurpose): Promise<string | null> {
    const result = await pool.query<{ userId: string }>(
        `UPDATE email_tokens t SET used_at = NOW()
         FROM users u
         WHERE t.token_hash = $1 AND t.purpose = $2
           AND t.used_at IS NULL AND t.expires_at > NOW()
           AND u.id = t.user_id AND u.email = t.email
         RETURNING t.user_id AS "userId"`,
        [hashToken(token), purpose],
    );

    return result.rows[0]?.userId ?? null;
}