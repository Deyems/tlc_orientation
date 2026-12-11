/**
 * Seeds fake orientation attendees for local testing.
 *   npm run db:seed            # 120 attendees: ~15% waiting for confirmation, ~40% accredited
 *   npm run db:seed -- 500
 * Refuses to run against a remote (Turso) database unless --allow-remote is passed.
 */
import { config } from "dotenv";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { randomBytes, randomInt } from "node:crypto";
import { participants } from "../src/db/schema";
import { UNIT_VALUES } from "../src/lib/options";

config({ path: ".env.local" });
config();

const url = process.env.TURSO_DATABASE_URL ?? "file:../tlc.db";
if (!url.startsWith("file:") && !process.argv.includes("--allow-remote")) {
  console.error(`Refusing to seed a remote database (${url.split("@").pop()}). Pass --allow-remote if you really mean it.`);
  process.exit(1);
}

const count = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 120);
const FIRST = ["Ada", "Chidi", "Tolu", "Kemi", "Emeka", "Ngozi", "Bisi", "Femi", "Amaka", "Segun", "Kwame", "Efua", "Yaw", "Aisha", "David", "Grace"];
const LAST = ["Okafor", "Adeyemi", "Balogun", "Eze", "Mensah", "Owusu", "Bello", "Okonkwo", "Adebayo", "Nwosu", "Danjuma", "Asante"];
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const pick = <T,>(a: readonly T[]) => a[randomInt(a.length)];

const db = drizzle(createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN }));
const now = Date.now();
const orientationDays = [now - 9 * 86_400_000, now - 2 * 86_400_000];

const rows = Array.from({ length: count }, (_, i) => {
  const first = pick(FIRST);
  const last = pick(LAST);
  let code = "";
  for (let k = 0; k < 8; k++) code += ALPHABET[randomInt(32)];
  const day = pick(orientationDays);
  const createdAt = new Date(day + randomInt(10 * 3_600_000));
  // ~15% still waiting for staff confirmation; of the confirmed, ~45% accredited.
  const confirmed = Math.random() >= 0.15;
  const accredited = confirmed && Math.random() < 0.45;
  return {
    code: `TLC-${code.slice(0, 4)}-${code.slice(4)}`,
    token: randomBytes(16).toString("base64url"),
    fullName: `${first} ${last}`,
    email: `${first}.${last}.${i}.${randomInt(1e6)}@example.test`.toLowerCase(),
    phone: `080${randomInt(10_000_000, 99_999_999)}`,
    unit: Math.random() < 0.25 ? null : pick(UNIT_VALUES),
    createdAt,
    confirmedAt: confirmed ? new Date(createdAt.getTime() + randomInt(1, 20) * 60_000) : null,
    confirmedBy: confirmed ? "seed@example.test" : null,
    accreditedAt: accredited ? new Date(now - randomInt(6 * 3_600_000)) : null,
    accreditedBy: accredited ? "seed@example.test" : null,
  };
});

async function main() {
  for (let i = 0; i < rows.length; i += 100) await db.insert(participants).values(rows.slice(i, i + 100));
  console.log(`Seeded ${rows.length} orientation attendees into ${url}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
