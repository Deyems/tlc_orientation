"use client";

import { Baby, Check, CircleAlert, HandHeart, HandHelping, LoaderCircle, MessageCircleHeart, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition, type ComponentType } from "react";
import { describedBy, Field } from "@/components/form/field";
import { UNITS } from "@/lib/options";
import { attendanceSchema, fieldErrors, type FieldErrors } from "@/lib/validation";
import { markAttendance } from "./actions";

const UNIT_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Welfare: HandHeart,
  Children: Baby,
  Medical: Stethoscope,
  Prayer: HandHelping,
  Counselling: MessageCircleHeart,
};

type Values = { fullName: string; phone: string; email: string; unit: string; attendanceCode: string; consent: boolean; website: string };
const EMPTY: Values = { fullName: "", phone: "", email: "", unit: "", attendanceCode: "", consent: false, website: "" };
const FIELD_ORDER = ["fullName", "phone", "email", "unit", "attendanceCode", "consent"] as const;

function validate(values: Values, codeRequired: boolean): FieldErrors {
  const parsed = attendanceSchema.safeParse(values);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  if (codeRequired && !values.attendanceCode.trim()) errors.attendanceCode = "Enter the code announced at the venue";
  return errors;
}

export function AttendanceForm({ codeRequired }: { codeRequired: boolean }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    // Once a field has shown an error, re-check it as the person fixes it.
    if (key in errors) {
      const fresh = validate(next, codeRequired);
      setErrors((prev) => {
        const copy = { ...prev };
        const k = key as keyof FieldErrors;
        if (fresh[k]) copy[k] = fresh[k];
        else delete copy[k];
        return copy;
      });
    }
  };

  const focusFirstError = (errs: FieldErrors) => {
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs = validate(values, codeRequired);
    setErrors(errs);
    if (Object.keys(errs).length) {
      focusFirstError(errs);
      return;
    }
    startTransition(async () => {
      try {
        // On success the action redirects to the pass page.
        const res = await markAttendance(values);
        if (res && !res.ok) {
          if (res.errors) {
            setErrors(res.errors);
            focusFirstError(res.errors);
          }
          if (res.formError) setFormError(res.formError);
        }
      } catch (err) {
        console.error(err);
        setFormError("We couldn't reach the server. Check your connection and try again.");
      }
    });
  };

  const input = (key: "fullName" | "phone" | "email" | "attendanceCode") => ({
    id: key,
    name: key,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
    "aria-invalid": errors[key] ? true : undefined,
    className: "input-base",
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight">Your details</h2>
        <p className="mt-1 text-sm text-stone-500">Use an email and phone number you can access. You&apos;ll need them to find your pass again.</p>
      </div>

      <Field id="fullName" label="Full name" required error={errors.fullName}>
        <input {...input("fullName")} autoComplete="name" placeholder="e.g. Ada Okafor" aria-describedby={describedBy("fullName", { error: errors.fullName })} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="phone" label="Phone number" required error={errors.phone}>
          <input
            {...input("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="e.g. 0803 123 4567"
            aria-describedby={describedBy("phone", { error: errors.phone })}
          />
        </Field>
        <Field id="email" label="Email address" required error={errors.email}>
          <input
            {...input("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@example.com"
            aria-describedby={describedBy("email", { error: errors.email })}
          />
        </Field>
      </div>

      <Field id="unit" as="fieldset" label="Unit you'd like to serve in" hint="Choose one, or skip this if you're happy to serve anywhere." error={errors.unit}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {UNITS.map((u) => {
            const Icon = UNIT_ICONS[u.value] ?? HandHeart;
            const checked = values.unit === u.value;
            return (
              <label
                key={u.value}
                className={`relative flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition select-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20 ${
                  checked ? "border-pine-700 bg-pine-50 ring-1 ring-pine-700" : "border-stone-300 bg-white hover:border-pine-400"
                }`}
              >
                <input
                  type="radio"
                  name="unit"
                  value={u.value}
                  checked={checked}
                  // Clicking the chosen unit again clears it (the field is optional).
                  onClick={() => checked && set("unit", "")}
                  onChange={() => set("unit", u.value)}
                  className="sr-only"
                />
                <span
                  className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition ${
                    checked ? "bg-pine-700 text-white" : "bg-pine-50 text-pine-700"
                  }`}
                  aria-hidden
                >
                  {checked ? <Check className="size-4" strokeWidth={3} /> : <Icon className="size-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">{u.value}</span>
                  <span className="block text-xs leading-snug text-stone-500">{u.description}</span>
                </span>
              </label>
            );
          })}
          <label
            className={`relative flex cursor-pointer items-center justify-center rounded-xl border p-3 text-center text-sm font-medium transition select-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20 ${
              values.unit === "" ? "border-pine-700 bg-pine-50 text-pine-900 ring-1 ring-pine-700" : "border-dashed border-stone-300 bg-white text-stone-600 hover:border-pine-400"
            }`}
          >
            <input type="radio" name="unit" value="" checked={values.unit === ""} onChange={() => set("unit", "")} className="sr-only" />
            No preference
          </label>
        </div>
      </Field>

      {codeRequired && (
        <Field id="attendanceCode" label="Venue code" required hint="Announced or displayed at the orientation venue." error={errors.attendanceCode}>
          <input
            {...input("attendanceCode")}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="input-base max-w-xs font-mono tracking-wider uppercase"
            aria-describedby={describedBy("attendanceCode", { hint: true, error: errors.attendanceCode })}
          />
        </Field>
      )}

      <div>
        <label
          className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20 ${
            values.consent ? "border-pine-300 bg-pine-50/60" : errors.consent ? "border-berry-500/40 bg-berry-50" : "border-stone-200 bg-stone-50"
          }`}
        >
          <input
            type="checkbox"
            name="consent"
            checked={values.consent}
            onChange={(e) => set("consent", e.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-0.5 size-5 shrink-0 accent-pine-700"
          />
          <span className="text-sm leading-relaxed text-stone-700">
            I agree to The Kingdom Projects using these details to confirm my attendance, issue my QR pass and accredit me
            on outreach day, and storing them with its providers outside Nigeria, as explained in the{" "}
            <Link
              href="/privacy"
              target="_blank"
              className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2 hover:text-pine-900"
            >
              privacy notice
            </Link>
            . If I&apos;m under 18, my parent or guardian has agreed too.
          </span>
        </label>
        {errors.consent && (
          <p id="consent-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-berry-600">
            <CircleAlert className="size-3.5" aria-hidden />
            {errors.consent}
          </p>
        )}
      </div>

      {/* Honeypot: hidden from people and assistive tech; bots tend to fill every field. */}
      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set("website", e.target.value)} />
        </label>
      </div>

      {formError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-berry-500/30 bg-berry-50 px-4 py-3 text-sm font-medium text-berry-600">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-pine-800 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-pine-900/15 transition hover:bg-pine-900 focus-visible:ring-4 focus-visible:ring-pine-600/30 focus-visible:outline-none disabled:opacity-70 sm:w-auto"
      >
        {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
        {pending ? "Marking attendance…" : "Mark my attendance"}
      </button>
    </form>
  );
}
