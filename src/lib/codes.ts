import "server-only";
import { randomBytes, randomInt } from "node:crypto";

// Crockford base32: no I, L, O or U, so codes can be read aloud and typed without confusion.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Pass code shown under the QR and encoded in it, e.g. "TLC-7KQ4-M2XP" (40 random bits). */
export function newPassCode() {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `TLC-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Secret for the pass URL (128 random bits). */
export function newPassToken() {
  return randomBytes(16).toString("base64url");
}

export const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
