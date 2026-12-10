import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { newPassCode, newPassToken } from "./codes";
import type { AttendanceData } from "./validation";

const p = schema.participants;

export async function findByEmail(email: string) {
  const [row] = await db.select().from(p).where(eq(p.email, email)).limit(1);
  return row ?? null;
}

export async function findByToken(token: string) {
  const [row] = await db.select().from(p).where(eq(p.token, token)).limit(1);
  return row ?? null;
}

/** True when the error is a UNIQUE constraint failure on the given column. */
function isUniqueViolation(err: unknown, column: string): boolean {
  for (let e: unknown = err; e; e = (e as { cause?: unknown }).cause) {
    const msg = String((e as { message?: unknown }).message ?? "");
    if (msg.includes("UNIQUE constraint failed") && msg.includes(`participants.${column}`)) return true;
  }
  return false;
}

export type CreateResult = { ok: true; token: string } | { ok: false; reason: "DUPLICATE_EMAIL" };

/** Inserts a participant. The unique index on email is the final guard against duplicates (and races). */
export async function createParticipant(data: AttendanceData): Promise<CreateResult> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const token = newPassToken();
    try {
      await db.insert(p).values({
        code: newPassCode(),
        token,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        unit: data.unit,
      });
      return { ok: true, token };
    } catch (err) {
      if (isUniqueViolation(err, "email")) return { ok: false, reason: "DUPLICATE_EMAIL" };
      if (isUniqueViolation(err, "code") || isUniqueViolation(err, "token")) continue; // astronomically rare: retry
      throw err;
    }
  }
  throw new Error("Could not generate a unique pass code");
}
