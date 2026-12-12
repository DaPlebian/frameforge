/*
    auth.test.ts

    Purpose:
    Tests signing up, signing in, and signing out through the API.
*/

// imports the test tools
import { describe, expect, it } from "vitest";

// imports the test server tools
import { send, signIn, startTestServer } from "./helpers.ts";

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
    it("creates an account and signs the new user in", async () => {
        const reply = await send("POST", "/api/auth/signup", {
            body: { name: "  Casey Test ", email: "Casey@FrameForge.test", password: "longenough" },
        });

        expect(reply.status).toBe(201);

        // the name is trimmed and the email lowercased before they are saved
        expect(reply.body.user).toMatchObject({
            name: "Casey Test",
            email: "casey@frameforge.test",
        });
        expect(reply.cookie).not.toBeNull();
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