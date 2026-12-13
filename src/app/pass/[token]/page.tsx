import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { BadgeCheck, CircleCheck, Hourglass, Info } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TOKEN_RE } from "@/lib/codes";
import { findByToken } from "@/lib/participants";
import { AutoRefresh } from "./auto-refresh";
import { PassActions } from "./pass-actions";

export const metadata: Metadata = {
  title: "Your pass · TLC 2026 orientation",
  robots: { index: false, follow: false },
};

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

export default async function PassPage({ params, searchParams }: PageProps<"/pass/[token]">) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();
  const participant = await findByToken(token);
  if (!participant) notFound();

  const { welcome } = await searchParams;
  const firstName = participant.fullName.split(" ")[0];
  if (!participant.confirmedAt) return <Waiting participant={participant} firstName={firstName} welcome={welcome} />;

  // Confirmed by orientation staff: the QR holds only the short pass code; the admin scanner looks it up.
  const qrSvg = await QRCode.toString(participant.code, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 0,
    color: { dark: "#0b1f19", light: "#ffffff" },
  });

  return (
    <div className="flex-1 bg-[radial-gradient(80%_50%_at_50%_0%,rgba(58,134,98,0.12),transparent)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 pb-16">
        {welcome === "new" && (
          <div className="animate-rise mb-5 flex items-start gap-3 rounded-2xl border border-pine-200 bg-pine-50 p-4">
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-pine-700" aria-hidden />
            <div>
              <p className="font-semibold text-pine-900">You&apos;re confirmed, {firstName}!</p>
              <p className="mt-0.5 text-sm text-pine-800/80">Save this pass now. You&apos;ll show it for accreditation on outreach day.</p>
            </div>
          </div>
        )}
        {welcome === "back" && (
          <div className="animate-rise mb-5 flex items-start gap-3 rounded-2xl border border-gold-300 bg-gold-300/20 p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-gold-500" aria-hidden />
            <div>
              <p className="font-semibold text-ink">Welcome back, {firstName}</p>
              <p className="mt-0.5 text-sm text-stone-600">You&apos;d already marked attendance, so here&apos;s your pass.</p>
            </div>
          </div>
        )}

        <article className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-xl shadow-pine-950/10" aria-label="Accreditation pass">
          <div className="night-sky px-6 pt-6 pb-16 text-white">
            <p className="text-xs font-semibold tracking-[0.18em] text-gold-300 uppercase">TLC 2026 · Accreditation pass</p>
            <h1 className="mt-2 font-display text-[28px] leading-tight font-semibold break-words">{participant.fullName}</h1>
            <p className="mt-1 text-sm text-white/70">{participant.unit ? `${participant.unit} unit` : "Any unit"}</p>
          </div>
          <div className="-mt-10 px-6 pb-6">
            <div className="mx-auto w-full max-w-[280px] rounded-2xl border border-stone-200 bg-white p-4 shadow-lg shadow-pine-950/5">
              <div
                role="img"
                aria-label={`QR code for pass ${participant.code}`}
                className="aspect-square w-full [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            </div>
            <p className="mt-4 text-center font-mono text-xl font-semibold tracking-[0.12em] text-pine-900">{participant.code}</p>
            <p className="mt-1 text-center text-xs text-stone-500">If the QR won&apos;t scan, read out this code.</p>

            {participant.accreditedAt && (
              <p className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-pine-50 px-3 py-2.5 text-sm font-medium text-pine-800">
                <BadgeCheck className="size-4" aria-hidden />
                Accredited {timeFmt.format(participant.accreditedAt)}
              </p>
            )}
          </div>
        </article>

        <PassActions code={participant.code} name={participant.fullName} unit={participant.unit} />

        <ul className="mt-6 space-y-2 text-[13px] leading-relaxed text-stone-600">
          <li>• Take a screenshot or use <strong className="font-medium text-ink">Save pass image</strong> so you have it offline.</li>
          <li>• Keep this page&apos;s link private. Anyone with it can see your pass.</li>
          <li>
            • Lost it? You can always{" "}
            <Link href="/find" className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2">
              find your pass
            </Link>{" "}
            with your email and phone number.
          </li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}

type Participant = NonNullable<Awaited<ReturnType<typeof findByToken>>>;

/**
 * Submitted but not yet confirmed by orientation staff: no QR and no pass code.
 * The participant shows this screen to a staff member, who confirms them in the
 * admin; the page re-checks on its own and turns into the pass.
 */
function Waiting({ participant, firstName, welcome }: { participant: Participant; firstName: string; welcome: string | string[] | undefined }) {
  return (
    <div className="flex-1 bg-[radial-gradient(80%_50%_at_50%_0%,rgba(58,134,98,0.12),transparent)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 pb-16">
        {welcome === "new" && (
          <div className="animate-rise mb-5 flex items-start gap-3 rounded-2xl border border-pine-200 bg-pine-50 p-4">
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-pine-700" aria-hidden />
            <div>
              <p className="font-semibold text-pine-900">Thanks, {firstName}! Your details are in.</p>
              <p className="mt-0.5 text-sm text-pine-800/80">One more step: an orientation staff member confirms you&apos;re here.</p>
            </div>
          </div>
        )}
        {welcome === "back" && (
          <div className="animate-rise mb-5 flex items-start gap-3 rounded-2xl border border-gold-300 bg-gold-300/20 p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-gold-500" aria-hidden />
            <div>
              <p className="font-semibold text-ink">Welcome back, {firstName}</p>
              <p className="mt-0.5 text-sm text-stone-600">You&apos;ve already sent your details. You&apos;re still waiting for a staff member to confirm you.</p>
            </div>
          </div>
        )}

        <article className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-xl shadow-pine-950/10" aria-label="Orientation attendance">
          <div className="night-sky px-6 pt-6 pb-8 text-white">
            <p className="text-xs font-semibold tracking-[0.18em] text-gold-300 uppercase">TLC 2026 · Orientation</p>
            <h1 className="mt-2 font-display text-[28px] leading-tight font-semibold break-words">{participant.fullName}</h1>
            <p className="mt-1 text-sm text-white/70">{participant.unit ? `${participant.unit} unit` : "Any unit"}</p>
          </div>
          <div className="space-y-4 px-6 py-6 text-center">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-gold-300/25 text-gold-500">
              <Hourglass className="size-6" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-ink">Waiting for confirmation</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                Show this screen to an orientation staff member. Once they confirm you&apos;re here, your QR pass appears on this page.
              </p>
            </div>
            <p className="text-xs text-stone-500">Sent {timeFmt.format(participant.createdAt)}</p>
            <AutoRefresh />
          </div>
        </article>

        <ul className="mt-6 space-y-2 text-[13px] leading-relaxed text-stone-600">
          <li>• Keep this page open. You don&apos;t need to fill in the form again.</li>
          <li>
            • Closed it? You can come back any time with{" "}
            <Link href="/find" className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2">
              find your pass
            </Link>{" "}
            (email and phone number).
          </li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
