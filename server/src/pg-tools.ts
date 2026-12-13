/*
    pg-tools.ts

    Purpose:
    Helps backup.ts and restore.ts run PostgreSQL's own programs (pg_dump and psql).

    Responsibilities:
    - Find a program, in PG_BIN when it's set, otherwise on the PATH.
    - Give the programs the settings for a checked SSL connection to the live database.

    Note:
    The programs don't use Node, so they don't automatically trust what db.ts trusts. Node's
    list of trusted authorities is written to a file for them, which works on Windows and
    Linux alike (PostgreSQL's own "system" option can't read the Windows list).
*/

// imports the function that writes a file
import { writeFileSync } from "node:fs";

// imports the system's folder for temporary files
import { tmpdir } from "node:os";

// imports Node's list of trusted certificate authorities
import { rootCertificates } from "node:tls";

// returns the full name of a PostgreSQL program, e.g. pg_dump
export function pgProgram(name: string): string {
    return process.env.PG_BIN ? `${process.env.PG_BIN}/${name}` : name;
}

// returns the settings to run a PostgreSQL program with
export function pgEnvironment(): NodeJS.ProcessEnv {
    // locally there's no SSL, so nothing needs adding
    if (process.env.DATABASE_SSL !== "true") {
        return process.env;
    }

    // a file of trusted authorities, unless PGSSLROOTCERT already names one
    let rootCertFile = process.env.PGSSLROOTCERT;

    if (!rootCertFile) {
        rootCertFile = `${tmpdir()}/frameforge-trusted-authorities.pem`;
        writeFileSync(rootCertFile, rootCertificates.join("\n"));
    }

    // "verify-full" encrypts the connection AND checks that the certificate was signed by a
    // trusted authority and matches the database's address, as ssl: true does in db.ts
    return { ...process.env, PGSSLMODE: "verify-full", PGSSLROOTCERT: rootCertFile };
}