/*
    backup.ts

    Purpose:
    Copies the whole database into one compressed file in a private R2 bucket.

    Responsibilities:
    - Run pg_dump, which writes the tables and their data out as SQL.
    - Check the copy looks complete before keeping it.
    - Compress it, upload it to the backups bucket, and check that it arrived.

    Note:
    GitHub Actions runs this every night (.github/workflows/backup.yml). It never changes the
    database: pg_dump only reads. "npm run db:restore" puts a copy back (restore.ts).
*/

// imports the function that runs another program (pg_dump)
import { spawn } from "node:child_process";

// imports the function that waits for an event
import { once } from "node:events";

// imports the function that reads a whole stream into memory
import { buffer } from "node:stream/consumers";

// imports the function that compresses data with gzip
import { gzipSync } from "node:zlib";

// imports the tool that signs requests to R2 (as file-storage.ts does)
import { AwsClient } from "aws4fetch";

// imports the helpers for running PostgreSQL's programs
import { pgEnvironment, pgProgram } from "./pg-tools.ts";

// the settings this script needs (in GitHub, these are the repository's secrets)
const DATABASE_URL = process.env.DATABASE_URL;
const R2_ENDPOINT = process.env.R2_ENDPOINT;
const ACCESS_KEY_ID = process.env.BACKUP_ACCESS_KEY_ID;
const SECRET_ACCESS_KEY = process.env.BACKUP_SECRET_ACCESS_KEY;
const BUCKET = process.env.BACKUP_BUCKET ?? "frameforge-backups";

// stops straight away, naming every missing setting
const missing = Object.entries({
    DATABASE_URL,
    R2_ENDPOINT,
    BACKUP_ACCESS_KEY_ID: ACCESS_KEY_ID,
    BACKUP_SECRET_ACCESS_KEY: SECRET_ACCESS_KEY,
})
    .filter(([, value]) => !value)
    .map(([name]) => name);

if (missing.length > 0) {
    throw new Error(`The backup needs these settings: ${missing.join(", ")}.`);
}

// writes the database out as SQL, and returns it
// --no-owner and --no-privileges leave out who owns each table, so the copy can be put back
// into any database, whatever its user is called
async function dumpDatabase(): Promise<Buffer> {
    const args = ["--no-owner", "--no-privileges", "--dbname", DATABASE_URL!];

    const dump = spawn(pgProgram("pg_dump"), args, {
        // the settings for a checked SSL connection to the live database (see pg-tools.ts)
        env: pgEnvironment(),

        // pg_dump's SQL comes back through stdout; its error messages go straight to this terminal
        stdio: ["ignore", "pipe", "inherit"],
    });

    // reads all the SQL, and waits for pg_dump to finish
    const [sql, [exitCode]] = await Promise.all([buffer(dump.stdout), once(dump, "close")]);

    if (exitCode !== 0) {
        throw new Error(`pg_dump failed (exit code ${exitCode}), so nothing was uploaded.`);
    }

    return sql;
}

// refuses a copy that is missing the main tables (better no backup than a useless one)
function checkDump(sql: Buffer) {
    const text = sql.toString("utf8");

    for (const table of ["users", "projects", "schema_migrations"]) {
        if (!text.includes(`CREATE TABLE public.${table} `)) {
            throw new Error(`The copy has no ${table} table, so it wasn't uploaded.`);
        }
    }
}

const sql = await dumpDatabase();
checkDump(sql);

const compressed = gzipSync(sql);

// a name that sorts by time, e.g. frameforge-2026-12-15T03-17-02Z.sql.gz
// (the colons in the time become dashes, because some systems don't allow them in file names)
const time = new Date().toISOString().slice(0, 19).replaceAll(":", "-");
const fileName = `frameforge-${time}Z.sql.gz`;

const r2 = new AwsClient({
    accessKeyId: ACCESS_KEY_ID!,
    secretAccessKey: SECRET_ACCESS_KEY!,
    service: "s3",
    region: "auto",
});

const address = `${R2_ENDPOINT}/${BUCKET}/${fileName}`;

const upload = await r2.fetch(address, {
    method: "PUT",
    body: new Uint8Array(compressed),
    headers: { "Content-Type": "application/gzip" },
});

if (!upload.ok) {
    throw new Error(`R2 refused the backup (${upload.status}): ${await upload.text()}`);
}

// asks R2 for the file again, and checks that all of it arrived
const check = await r2.fetch(address, { method: "HEAD" });

if (!check.ok || Number(check.headers.get("content-length")) !== compressed.length) {
    throw new Error(`The backup ${fileName} didn't arrive whole in R2.`);
}

const sizeKb = (compressed.length / 1024).toFixed(1);
const fullKb = (sql.length / 1024).toFixed(1);
console.log(`Backup saved: ${BUCKET}/${fileName} (${sizeKb} KB, ${fullKb} KB before compressing).`);