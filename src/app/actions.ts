"use server";

import { redirect } from "next/navigation";
import { logError } from "@/lib/log";
import { createParticipant, findByEmail, recordConsentIfMissing } from "@/lib/participants";
import { clientIp, isBot, rateLimit } from "@/lib/protection";
import { attendanceCodeValid } from "@/lib/settings";
import {
  attendanceSchema,
  fieldErrors,
  findSchema,
  samePhone,
  type AttendanceInput,
  type FieldErrors,
} from "@/lib/validation";

export type ActionResult = { ok: false; errors?: FieldErrors; formError?: string };

const BOT_ERROR = "We couldn't verify your browser. Refresh the page and try again.";
const BUSY_ERROR = "Too many attempts from this network. Wait a few minutes and try again.";
const SERVER_ERROR = "We couldn't save your details just now. Please try again in a moment.";

/**
 * Marks orientation attendance and redirects to the participant's QR pass.
 * One attendance per email. Submitting again with the same email AND phone
 * just reopens the existing pass, so a lost pass is never a dead end.
 */
export async function markAttendance(input: AttendanceInput): Promise<ActionResult> {
  // Honeypot: real people never see or fill the "website" field.
  if (input.website) return { ok: false, formError: "Something went wrong. Please try again." };
  if (await isBot()) return { ok: false, formError: BOT_ERROR };

  // Generous per-network limit: a whole venue may share one Wi-Fi or carrier IP.
  const ip = await clientIp();
  if (!(await rateLimit("attend-ip", ip, 300, 600))) return { ok: false, formError: BUSY_ERROR };

  const parsed = attendanceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  if (!attendanceCodeValid(data.attendanceCode)) {
    return {
      ok: false,
      errors: { attendanceCode: data.attendanceCode ? "That code isn't right. Check the code announced at the venue." : "Enter the code announced at the venue" },
    };
  }
  if (!(await rateLimit("attend-email", data.email, 10, 600))) return { ok: false, formError: BUSY_ERROR };

  // Database work is wrapped so a failure is logged without personal data;
  // redirect() runs outside the try (it works by throwing).
  let target: string | null = null;
  try {
    let existing = await findByEmail(data.email);
    if (!existing) {
      const created = await createParticipant(data);
      if (created.ok) target = `/pass/${created.token}?welcome=new`;
      else existing = await findByEmail(data.email); // lost a race with a simultaneous submission
    }
    if (!target && existing && samePhone(existing.phone, data.phone)) {
      await recordConsentIfMissing(existing.id);
      target = `/pass/${existing.token}?welcome=back`;
    }
  } catch (err) {
    logError("markAttendance failed", err);
    return { ok: false, formError: SERVER_ERROR };
  }
  if (target) redirect(target);

  return {
    ok: false,
    errors: {
      email:
        "This email has already been used to mark attendance with a different phone number. Use the phone number you entered the first time, or ask an orientation volunteer for help.",
    },
  };
}

export type FindResult = ActionResult;

/** Reopens a pass from email + phone. Same answer for "no such email" and "wrong phone". */
export async function findPass(input: { email: string; phone: string; website?: string }): Promise<FindResult> {
  if (input.website) return { ok: false, formError: "Something went wrong. Please try again." };
  if (await isBot()) return { ok: false, formError: BOT_ERROR };

  const parsed = findSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const ip = await clientIp();
  const [ipOk, emailOk] = await Promise.all([
    rateLimit("find-ip", ip, 60, 900),
    rateLimit("find-email", parsed.data.email, 8, 900),
  ]);
  if (!ipOk || !emailOk) return { ok: false, formError: BUSY_ERROR };

  let row;
  try {
    row = await findByEmail(parsed.data.email);
  } catch (err) {
    logError("findPass failed", err);
    return { ok: false, formError: "We couldn't look up your pass just now. Please try again in a moment." };
  }
  if (row && samePhone(row.phone, parsed.data.phone)) redirect(`/pass/${row.token}`);

  await new Promise((r) => setTimeout(r, 300));
  return {
    ok: false,
    formError:
      "We couldn't find a pass with that email and phone number. Check for typos, or mark your attendance if you haven't yet.",
  };
}
