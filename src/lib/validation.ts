import { z } from "zod";
import { UNIT_VALUES } from "./options";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .max(200, "That email address is too long")
  .pipe(z.email("Enter a valid email address, like name@example.com"));

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your phone number")
  .max(30, "That phone number is too long")
  .refine((v) => /^\+?[\d\s()-]+$/.test(v), "Use digits only, with an optional + at the start")
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }, "Enter a valid phone number (7 to 15 digits)");

export const attendanceSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Enter your full name")
    .max(120, "That name is too long")
    .refine((v) => v.split(/\s+/).filter(Boolean).length >= 2, "Enter your first and last name")
    .transform((v) => v.replace(/\s+/g, " ")),
  phone: phoneSchema,
  email: emailSchema,
  unit: z
    .union([z.enum(UNIT_VALUES), z.literal("")])
    .optional()
    .transform((v) => v || null),
  attendanceCode: z.string().trim().max(60).optional(),
  /** Agreement to the privacy notice (NDPA 2023). Must be ticked; stored as consented_at. */
  consent: z.literal(true, { error: "Please tick this box to agree and continue" }),
});

/** What the client sends; untrusted, re-validated on the server. */
export type AttendanceInput = {
  fullName: string;
  phone: string;
  email: string;
  unit?: string;
  attendanceCode?: string;
  consent?: boolean;
  website?: string;
};
export type AttendanceData = z.output<typeof attendanceSchema>;
export type FieldErrors = Partial<Record<"fullName" | "phone" | "email" | "unit" | "attendanceCode" | "consent", string>>;

export const findSchema = z.object({ email: emailSchema, phone: phoneSchema });

/** First error message per field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out as FieldErrors;
}

/**
 * Two phone numbers are treated as the same person's if their last 10 digits
 * match, so "0803 123 4567" and "+234 803 123 4567" are equal.
 */
export function samePhone(a: string, b: string) {
  const tail = (v: string) => v.replace(/\D/g, "").slice(-10);
  return tail(a).length >= 7 && tail(a) === tail(b);
}
