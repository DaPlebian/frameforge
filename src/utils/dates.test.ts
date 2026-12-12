/*
    dates.test.ts

    Purpose:
    Tests the date helpers in dates.ts, especially at the edges of months and years.
*/

// imports the test tools
import { describe, expect, it } from "vitest";

// imports the helpers being tested
import { addDays, addMonths, formatDate, getCalendarDays } from "./dates";

describe("addDays", () => {
    it("moves into the next month and the next year", () => {
        expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
        expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    });

    it("goes backwards with a negative number", () => {
        expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    });

    it("knows about leap years", () => {
        expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    });
});

describe("addMonths", () => {
    it("moves between years in both directions", () => {
        expect(addMonths("2026-12-01", 1)).toBe("2027-01-01");
        expect(addMonths("2026-01-01", -1)).toBe("2025-12-01");
    });
});

describe("formatDate", () => {
    it("formats dates in the short and long styles", () => {
        expect(formatDate("2026-12-17")).toBe("Dec 17, 2026");
        expect(formatDate("2026-12-17", "long")).toBe("December 17, 2026");
    });
});

describe("getCalendarDays", () => {
    it("fills whole weeks from Sunday to Saturday", () => {
        // December 2026 starts on a Tuesday and ends on a Thursday
        const days = getCalendarDays("2026-12-01");

        expect(days).toHaveLength(35);
        expect(days[0]).toBe("2026-11-29");
        expect(days[2]).toBe("2026-12-01");
        expect(days.at(-1)).toBe("2027-01-02");
    });
});