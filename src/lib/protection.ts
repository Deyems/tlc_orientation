import "server-only";
import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { checkBotId } from "botid/server";
import { db, schema } from "@/db";

/**
 * Client IP for rate limiting. On Vercel `x-forwarded-for` is set by the
 * platform (client-supplied values are overwritten), so it can be trusted there.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

const hash = (v: string) => createHash("sha256").update(v).digest("base64url").slice(0, 32);

/**
 * Fixed-window rate limit stored in the database (works across all serverless
 * instances; no extra service). Returns true when the request is allowed.
 * Fails open: if the database call itself fails we don't block real users.
 */
export async function rateLimit(action: string, subject: string, limit: number, windowSeconds: number) {
  const key = `${action}:${hash(subject)}`;
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);
  try {
    const [row] = await db
      .insert(schema.rateLimits)
      .values({ key, windowStart, count: 1 })
      .onConflictDoUpdate({
        target: [schema.rateLimits.key, schema.rateLimits.windowStart],
        set: { count: sql`${schema.rateLimits.count} + 1` },
      })
      .returning({ count: schema.rateLimits.count });
    if (Math.random() < 0.01) {
      // Occasional cleanup of windows older than a day.
      await db.delete(schema.rateLimits).where(lt(schema.rateLimits.windowStart, now - 86_400));
    }
    return (row?.count ?? 0) <= limit;
  } catch (err) {
    console.error("rateLimit failed", err);
    return true;
  }
}

/**
 * Vercel BotID verdict. Only consulted on Vercel, where the BotID client script
 * (src/instrumentation-client.ts) attaches its signals; elsewhere returns false.
 */
export async function isBot(): Promise<boolean> {
  if (process.env.VERCEL !== "1") return false;
  try {
    const verdict = await checkBotId();
    return verdict.isBot;
  } catch (err) {
    console.error("checkBotId failed", err);
    return false;
  }
}
