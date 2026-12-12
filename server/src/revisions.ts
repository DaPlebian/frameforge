/*
    revisions.ts

    Purpose:
    Stops two people's changes from silently overwriting each other.

    Responsibilities:
    - Lock an item's row while it is being changed.
    - Refuse a change made from an out-of-date copy of the item.

    How It Works:
    Projects, stages, tasks, and assets each have a revision number that goes up by 1 with every
    saved change. The app sends the revision it has. If the database's revision is different,
    someone else saved a change first, so the save is refused with 409 instead of replacing it.
*/

// imports the connection type from the "pg" library
import type { PoolClient } from "pg";

// imports the error that becomes a reply with its own status code
import { HttpError } from "./errors.ts";

// the tables that have a revision column, and what their items are called in messages
const REVISED_ITEMS = {
    projects: "project",
    stages: "stage",
    tasks: "task",
    assets: "asset",
};

// locks an item's row until the transaction ends, and throws if the app's copy is out of date
export async function checkRevision(
    client: PoolClient,
    table: keyof typeof REVISED_ITEMS,
    id: string,
    revision: number,
) {
    // FOR UPDATE makes any other change to this row wait until this transaction has finished
    const result = await client.query<{ revision: number }>(
        `SELECT revision FROM ${table} WHERE id = $1 FOR UPDATE`,
        [id],
    );

    const row = result.rows[0];
    const item = REVISED_ITEMS[table];

    if (!row) {
        throw new HttpError(404, `That ${item} no longer exists.`);
    }

    if (row.revision !== revision) {
        throw new HttpError(
            409,
            `Someone else changed this ${item} while you were working on it. Their changes have now been loaded: check them, then try again.`,
        );
    }
}