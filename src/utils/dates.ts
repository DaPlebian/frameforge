/*
    dates.ts

    Purpose:
    Provides helper functions for working with FrameForge dates.

    Responsibilities:
    - Get today's date in FrameForge's storage format.
    - Add days to a stored date.
    - Format stored dates for display.
    - Create and format timestamps (a date and a time).

    Note:
    FrameForge stores every date as a "YYYY-MM-DD" string (e.g. "2026-12-18").
    This is the same format HTML date inputs use, and dates in this format
    can be compared directly as text: "2026-12-03" < "2026-12-18".
*/

// converts a JavaScript Date into a "YYYY-MM-DD" string using the local time zone
function toISODate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// converts a "YYYY-MM-DD" string into a JavaScript Date at local midnight
function parseISODate(isoDate: string): Date {
    const [year, month, day] = isoDate.split("-").map(Number);

    // months start at 0 in JavaScript, so January is 0 and December is 11
    return new Date(year, month - 1, day);
}

// returns today's date as a "YYYY-MM-DD" string
export function getTodayISO(): string {
    return toISODate(new Date());
}

// returns the date a given number of days after a "YYYY-MM-DD" date
export function addDays(isoDate: string, days: number): string {
    const date = parseISODate(isoDate);
    date.setDate(date.getDate() + days);

    return toISODate(date);
}

// formats a "YYYY-MM-DD" date for display
// "short" gives "Dec 18, 2026" and "long" gives "December 18, 2026"
export function formatDate(isoDate: string, style: "short" | "long" = "short"): string {
    return parseISODate(isoDate).toLocaleDateString("en-US", {
        month: style,
        day: "numeric",
        year: "numeric",
    });
}

// returns the current date and time as an ISO timestamp (e.g. "2026-12-08T15:42:10:000Z")
export function getNowTimestamp(): string {
    return new Date().toISOString();
}

// formats an ISO timestamp for display in the user's local tme (e.g. "Dec 8, 2026. 3:42 PM")
export function formatDateTime(timestamp: string): string {
    return new Date(timestamp).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}