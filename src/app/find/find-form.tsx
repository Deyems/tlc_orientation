"use client";

import { CircleAlert, LoaderCircle, Search } from "lucide-react";
import { useState, useTransition } from "react";
import { describedBy, Field } from "@/components/form/field";
import { fieldErrors, findSchema, type FieldErrors } from "@/lib/validation";
import { findPass } from "../actions";

export function FindForm() {
  const [values, setValues] = useState({ email: "", phone: "", website: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = findSchema.safeParse(values);
    const errs = parsed.success ? {} : fieldErrors(parsed.error);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    startTransition(async () => {
      try {
        const res = await findPass(values);
        if (res && !res.ok) {
          setErrors(res.errors ?? {});
          setFormError(res.formError ?? null);
        }
      } catch (err) {
        console.error(err);
        setFormError("We couldn't reach the server. Check your connection and try again.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <Field id="email" label="Email address" required error={errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          onChange={(e) => setValues({ ...values, email: e.target.value })}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("email", { error: errors.email })}
          className="input-base"
        />
      </Field>
      <Field id="phone" label="Phone number" required error={errors.phone}>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={values.phone}
          onChange={(e) => setValues({ ...values, phone: e.target.value })}
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={describedBy("phone", { error: errors.phone })}
          className="input-base"
        />
      </Field>
      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => setValues({ ...values, website: e.target.value })} />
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
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-pine-800 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-pine-900 disabled:opacity-70"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
        {pending ? "Looking…" : "Show my pass"}
      </button>
    </form>
  );
}
