/*
    users.ts

    Purpose:
    Provides helper functions for showing people's names.

    Responsibilities:
    - Turn a name into initials for an avatar circle.
    - Find a person's first name, for greetings.
*/

// returns up to two initials from a name (e.g. "Alex Morgan" gives "AM", "Sam" gives "S")
export function getInitials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("");
}

// returns the first word of a name (e.g. "Alex Morgan" gives "Alex")
export function getFirstName(name: string): string {
    return name.trim().split(/\s+/)[0];
}