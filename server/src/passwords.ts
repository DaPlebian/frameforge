/*
    passwords.ts

    Purpose:
    Stores passwords safely, so the database never holds the real password.

    Responsibilities:
    - Turn a password into a salted hash before it is saved.
    - Check whether a password matches a saved hash.

    How It Works:
    scrypt (built into Node) turns a password plus a random "salt" into a long key.
    The same password and salt always give the same key, but the key can't be turned
    back into the password, and scrypt is deliberately slow, so guessing is slow too.
    The salt is different for every password, so two people with the same password
    still get different hashes. A saved hash looks like "scrypt:<salt>:<key>".
*/

// imports the tools for random bytes, scrypt, and comparing secrets safely, from Node's crypto module
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// the length of each key scrypt creates, in bytes
const KEY_LENGTH = 64;

// runs scrypt and waits for its result
// (scrypt reports back through a callback, so this wraps it in a Promise that await can use)
function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scrypt(password, salt, KEY_LENGTH, (error, key) => {
            if (error) reject(error);
            else resolve(key);
        });
    });
}

// turns a password into the text that is saved in the database
export async function hashPassword(password: string): Promise<string> {
    // 16 random bytes, different for every password
    const salt = randomBytes(16);
    const key = await deriveKey(password, salt);

    return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

// checks whether a password matches a saved hash
export async function verifyPassword(password: string, savedHash: string): Promise<boolean> {
    const [method, saltHex, keyHex] = savedHash.split(":");
    if (method !== "scrypt" || !saltHex || !keyHex) return false;

    // creates the key again from the password being checked and the saved salt
    const savedKey = Buffer.from(keyHex, "hex");
    const key = await deriveKey(password, Buffer.from(saltHex, "hex"));

    // timingSafeEqual takes the same time whether the keys differ early or late,
    // so the time taken reveals nothing about the saved key
    return key.length === savedKey.length && timingSafeEqual(key, savedKey);
}