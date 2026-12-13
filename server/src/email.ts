/*
    email.ts

    Purpose:
    Sends FrameForge's emails: the links that verify an email address and reset a password.

    Responsibilities:
    - Send an email through Brevo's web API once deployed.
    - While developing (and in the tests), keep the email and print it in the terminal instead.

    Note:
    Render's free plan blocks the usual way of sending email (SMTP), so the email goes to
    Brevo as an ordinary HTTPS request, which Brevo then delivers.
*/

// the Brevo API key and the verified address emails come from (both empty while developing)
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM ?? "";

// the address of the app, which the emailed links point to
export const APP_URL = process.env.APP_URL ?? "http://localhost:5173";

// stops straight away if the key is set but the sender isn't
if (BREVO_API_KEY && !EMAIL_FROM) {
    throw new Error("BREVO_API_KEY is set, so EMAIL_FROM must be set too.");
}

// describes one email: a short message with one button-like link
export interface EmailMessage {
    to: string;
    subject: string;
    intro: string;
    linkLabel: string;
    link: string;
    outro: string;
}

// the emails "sent" while developing, newest last (the tests read their links from here)
export const sentEmails: EmailMessage[] = [];

// makes text safe to put inside HTML (so a name like "<b>" shows as text)
function escapeHtml(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

// sends an email (or, while developing, keeps it and prints it)
export async function sendEmail(message: EmailMessage) {
    // the plain-text version, for email apps that don't show HTML
    const text = `${message.intro}\n\n${message.linkLabel}: ${message.link}\n\n${message.outro}`;

    if (!BREVO_API_KEY) {
        sentEmails.push(message);

        // prints it in the server's terminal, so the link can be opened by hand
        // (but not during the tests, whose output would fill up with emails)
        if (!process.env.VITEST) {
            console.log(`\n--- Email to ${message.to}: ${message.subject} ---\n${text}\n`);
        }
        return;
    }

    const html =
        `<p>${escapeHtml(message.intro)}</p>` +
        `<p><a href="${escapeHtml(message.link)}">${escapeHtml(message.linkLabel)}</a></p>` +
        `<p>${escapeHtml(message.outro)}</p>`;

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            // the key proves the request comes from FrameForge's server
            "api-key": BREVO_API_KEY,
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({
            sender: { name: "FrameForge", email: EMAIL_FROM },
            to: [{ email: message.to }],
            subject: message.subject,
            htmlContent: html,
            textContent: text,
        }),
    });

    // throws with Brevo's explanation, so the server log shows what went wrong
    if (!response.ok) {
        const reason = await response.text();
        throw new Error(`Brevo could not send an email (${response.status}): ${reason}`);
    }
}