/*
    auth.test.ts

    Purpose:
    Tests signing up, verifying an email, signing in, resetting a password, and signing out
    through the API.
*/

// imports the test tools
import { describe, expect, it } from "vitest";

// imports the test server tools
import { send, signIn, startTestServer } from "./helpers.ts";

// imports the database connection pool, and the list of emails the server "sent"
// (during the tests they are kept, not sent)
import { pool } from "../src/db.ts";
import { sentEmails } from "../src/email.ts";

// reads the token from the newest link emailed to an address
function tokenFromLastEmail(email: string): string {
    const message = sentEmails.findLast((sent) => sent.to === email);
    if (!message) throw new Error(`No email was sent to ${email}.`);

    return new URL(message.link).searchParams.get("token") ?? "";
}

// starts the API for this file's tests
startTestServer();

describe("signing in", () => {
    it("turns away requests from someone who isn't signed in", async () => {
        const reply = await send("GET", "/api/data");

        expect(reply.status).toBe(401);
    });

    it("refuses a wrong password, without saying which part was wrong", async () => {
        const reply = await send("POST", "/api/auth/signin", {
            body: { email: "alex@frameforge.test", password: "not-the-password" },
        });

        expect(reply.status).toBe(401);
        expect(reply.body.error).toBe("The email or password is incorrect.");
        expect(reply.cookie).toBeNull();
    });

    it("remembers who signed in, using the session cookie", async () => {
        const cookie = await signIn("alex");

        const reply = await send("GET", "/api/auth/me", { cookie });

        expect(reply.body.user.name).toBe("Alex Morgan");
    });

    it("forgets the session after signing out", async () => {
        const cookie = await signIn("alex");

        await send("POST", "/api/auth/signout", { cookie });
        const reply = await send("GET", "/api/data", { cookie });

        expect(reply.status).toBe(401);
    });
});

describe("signing up", () => {
    it("creates an account and emails a link, without signing the user in yet", async () => {
        const reply = await send("POST", "/api/auth/signup", {
            body: { name: "  Casey Test ", email: "Casey@FrameForge.test", password: "longenough" },
        });

        expect(reply.status).toBe(201);

        // the email is lowercased before it is saved
        expect(reply.body.email).toBe("casey@frameforge.test");
        expect(reply.cookie).toBeNull();

        // the email greets them by their trimmed name, and links to the app's verify page
        const message = sentEmails.findLast((sent) => sent.to === "casey@frameforge.test");
        expect(message?.intro).toContain("Hi Casey Test!");
        expect(message?.link).toMatch(/\/verify-email\?token=/);
    });

    it("refuses to sign in until the email is verified", async () => {
        const reply = await send("POST", "/api/auth/signin", {
            body: { email: "casey@frameforge.test", password: "longenough" },
        });

        expect(reply.status).toBe(403);
        expect(reply.body.code).toBe("email_not_verified");
        expect(reply.cookie).toBeNull();
    });

    it("verifies the email from the link and signs the user in, but only once", async () => {
        const token = tokenFromLastEmail("casey@frameforge.test");

        const reply = await send("POST", "/api/auth/verify-email", { body: { token } });

        expect(reply.status).toBe(200);
        expect(reply.body.user.name).toBe("Casey Test");
        expect(reply.cookie).not.toBeNull();

        // the same link doesn't work a second time
        const again = await send("POST", "/api/auth/verify-email", { body: { token } });
        expect(again.status).toBe(400);

        // and the password now signs in
        const signInReply = await send("POST", "/api/auth/signin", {
            body: { email: "casey@frameforge.test", password: "longenough" },
        });
        expect(signInReply.status).toBe(200);
    });

    it("refuses a made-up verification link", async () => {
        const reply = await send("POST", "/api/auth/verify-email", {
            body: { token: "not-a-real-token" },
        });

        expect(reply.status).toBe(400);
    });

    it("sends a new link on request, and only the newest link works", async () => {
        await send("POST", "/api/auth/signup", {
            body: { name: "Drew", email: "drew@frameforge.test", password: "longenough" },
        });
        const firstToken = tokenFromLastEmail("drew@frameforge.test");

        // a request straight away is answered, but no second email is sent (at most one a minute)
        const reply = await send("POST", "/api/auth/resend-verification", {
            body: { email: "drew@frameforge.test" },
        });
        expect(reply.status).toBe(200);
        expect(tokenFromLastEmail("drew@frameforge.test")).toBe(firstToken);

        // once the minute has passed (moved back here, rather than waiting), a new link is sent
        await pool.query("UPDATE email_tokens SET created_at = created_at - INTERVAL '2 minutes'");
        await send("POST", "/api/auth/resend-verification", {
            body: { email: "drew@frameforge.test" },
        });
        const secondToken = tokenFromLastEmail("drew@frameforge.test");
        expect(secondToken).not.toBe(firstToken);

        // the first link has stopped working, and the second one works
        const oldLink = await send("POST", "/api/auth/verify-email", {
            body: { token: firstToken },
        });
        expect(oldLink.status).toBe(400);

        const newLink = await send("POST", "/api/auth/verify-email", {
            body: { token: secondToken },
        });
        expect(newLink.status).toBe(200);
    });

    it("gives the same answer for an email without an account", async () => {
        const count = sentEmails.length;

        const reply = await send("POST", "/api/auth/resend-verification", {
            body: { email: "nobody@frameforge.test" },
        });

        expect(reply.status).toBe(200);
        expect(reply.body.message).toContain("If that email has an account");
        expect(sentEmails.length).toBe(count);
    });

    it("refuses a second account with the same email, in any capitals", async () => {
        const reply = await send("POST", "/api/auth/signup", {
            body: { name: "Copy", email: "SAM@frameforge.test", password: "longenough" },
        });

        expect(reply.status).toBe(409);
    });

    it("refuses a password that is too short", async () => {
        const reply = await send("POST", "/api/auth/signup", {
            body: { name: "Short", email: "short@frameforge.test", password: "short" },
        });

        expect(reply.status).toBe(400);
        expect(reply.body.error).toContain("8 to 200 characters");
    });
});

describe("resetting a forgotten password", () => {
    it("emails a reset link, and the new password works", async () => {
        const sessionCookie = await signIn("riley");

        const reply = await send("POST", "/api/auth/forgot-password", {
            body: { email: "Riley@FrameForge.test" },
        });
        expect(reply.status).toBe(200);

        const token = tokenFromLastEmail("riley@frameforge.test");
        const reset = await send("POST", "/api/auth/reset-password", {
            body: { token, password: "a-new-password" },
        });
        expect(reset.status).toBe(200);

        // the old password no longer works, and the new one does
        const oldPassword = await send("POST", "/api/auth/signin", {
            body: { email: "riley@frameforge.test", password: "frameforge123" },
        });
        expect(oldPassword.status).toBe(401);

        const newPassword = await send("POST", "/api/auth/signin", {
            body: { email: "riley@frameforge.test", password: "a-new-password" },
        });
        expect(newPassword.status).toBe(200);

        // the browser that was signed in before the reset has been signed out
        const oldSession = await send("GET", "/api/data", { cookie: sessionCookie });
        expect(oldSession.status).toBe(401);

        // the link only works once
        const again = await send("POST", "/api/auth/reset-password", {
            body: { token, password: "another-password" },
        });
        expect(again.status).toBe(400);

        // puts the sample password back for the other test files (moving the first email back
        // past the one-a-minute limit, so a second reset email is sent)
        await pool.query("UPDATE email_tokens SET created_at = created_at - INTERVAL '2 minutes'");
        await send("POST", "/api/auth/forgot-password", {
            body: { email: "riley@frameforge.test" },
        });
        const restored = await send("POST", "/api/auth/reset-password", {
            body: { token: tokenFromLastEmail("riley@frameforge.test"), password: "frameforge123" },
        });
        expect(restored.status).toBe(200);
    });

    it("refuses an expired link", async () => {
        await pool.query("UPDATE email_tokens SET created_at = created_at - INTERVAL '2 minutes'");
        await send("POST", "/api/auth/forgot-password", { body: { email: "sam@frameforge.test" } });
        const token = tokenFromLastEmail("sam@frameforge.test");

        // a reset link works for 1 hour, so this moves its end into the past
        await pool.query("UPDATE email_tokens SET expires_at = NOW() - INTERVAL '1 second'");

        const reply = await send("POST", "/api/auth/reset-password", {
            body: { token, password: "a-new-password" },
        });

        expect(reply.status).toBe(400);
    });

    it("refuses a new password that is too short", async () => {
        const reply = await send("POST", "/api/auth/reset-password", {
            body: { token: "anything", password: "short" },
        });

        expect(reply.status).toBe(400);
        expect(reply.body.error).toContain("8 to 200 characters");
    });

    it("gives the same answer for an email without an account", async () => {
        const count = sentEmails.length;

        const reply = await send("POST", "/api/auth/forgot-password", {
            body: { email: "nobody@frameforge.test" },
        });

        expect(reply.status).toBe(200);
        expect(sentEmails.length).toBe(count);
    });
});

describe("changing your email", () => {
    it("needs the new email verified before it can be used to sign in", async () => {
        // a new account, so the sample accounts stay as they are
        await send("POST", "/api/auth/signup", {
            body: { name: "Emery", email: "emery@frameforge.test", password: "longenough" },
        });
        const verified = await send("POST", "/api/auth/verify-email", {
            body: { token: tokenFromLastEmail("emery@frameforge.test") },
        });
        const cookie = verified.cookie ?? "";

        const reply = await send("PATCH", "/api/auth/me", {
            cookie,
            body: { name: "Emery", email: "emery.new@frameforge.test" },
        });
        expect(reply.status).toBe(200);
        expect(reply.body.verificationSent).toBe(true);

        // still signed in here, but signing in elsewhere waits for the new email's link
        const me = await send("GET", "/api/auth/me", { cookie });
        expect(me.body.user.email).toBe("emery.new@frameforge.test");

        const signInReply = await send("POST", "/api/auth/signin", {
            body: { email: "emery.new@frameforge.test", password: "longenough" },
        });
        expect(signInReply.status).toBe(403);

        await send("POST", "/api/auth/verify-email", {
            body: { token: tokenFromLastEmail("emery.new@frameforge.test") },
        });
        const afterVerifying = await send("POST", "/api/auth/signin", {
            body: { email: "emery.new@frameforge.test", password: "longenough" },
        });
        expect(afterVerifying.status).toBe(200);
    });

    it("stops an old link working once the email has changed", async () => {
        await send("POST", "/api/auth/signup", {
            body: { name: "Finley", email: "finley@frameforge.test", password: "longenough" },
        });
        const firstToken = tokenFromLastEmail("finley@frameforge.test");
        const verified = await send("POST", "/api/auth/verify-email", {
            body: { token: firstToken },
        });

        // asks for a reset link, then changes the email before using it
        await send("POST", "/api/auth/forgot-password", {
            body: { email: "finley@frameforge.test" },
        });
        const resetToken = tokenFromLastEmail("finley@frameforge.test");

        await send("PATCH", "/api/auth/me", {
            cookie: verified.cookie ?? "",
            body: { name: "Finley", email: "finley.new@frameforge.test" },
        });

        const reply = await send("POST", "/api/auth/reset-password", {
            body: { token: resetToken, password: "a-new-password" },
        });
        expect(reply.status).toBe(400);
    });
});