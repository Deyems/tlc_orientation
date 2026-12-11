import Link from "next/link";
import { ClipboardCheck, QrCode, ScanLine, UserCheck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { attendanceCodeRequired } from "@/lib/settings";
import { AttendanceForm } from "./attendance-form";

const STEPS = [
  { icon: UserCheck, title: "Fill in your details", body: "Here at orientation, on your own phone." },
  { icon: ClipboardCheck, title: "Get confirmed", body: "Show your screen to an orientation staff member, who confirms you're here." },
  { icon: QrCode, title: "Save your pass", body: "Your QR pass then appears. Screenshot it or save the image." },
  { icon: ScanLine, title: "Get accredited", body: "Show the QR on TLC outreach day to be accredited." },
];

export default function Home() {
  return (
    <>
      <section className="night-sky relative text-white">
        <SiteHeader
          tone="dark"
          action={
            <Link href="/find" className="rounded-full border border-white/20 px-3.5 py-1.5 text-sm font-medium text-white/85 hover:bg-white/10">
              Find my pass
            </Link>
          }
        />
        <div className="mx-auto max-w-5xl px-5 pt-6 pb-28 sm:px-8 sm:pt-10 sm:pb-36">
          <p className="animate-rise text-sm font-medium tracking-wide text-gold-300">Touching Lives at Christmas 2026</p>
          <h1 className="animate-rise mt-3 max-w-2xl font-display text-4xl leading-[1.08] font-semibold tracking-tight [animation-delay:60ms] sm:text-6xl">
            Welcome to orientation
          </h1>
          <p className="animate-rise mt-4 max-w-xl text-base leading-relaxed text-white/75 [animation-delay:120ms] sm:text-lg">
            Mark your attendance to confirm you&apos;re coming on the outreach. It takes under a minute. Once a staff member
            confirms you&apos;re here, you&apos;ll get a QR pass for accreditation on the day.
          </p>
        </div>
      </section>

      <main className="relative z-10 mx-auto -mt-20 w-full max-w-5xl flex-1 px-4 pb-16 sm:-mt-24 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xl shadow-pine-950/5 sm:p-8">
            <AttendanceForm codeRequired={attendanceCodeRequired()} />
          </div>

          <aside className="space-y-3 lg:pt-32">
            <h2 className="px-1 text-xs font-semibold tracking-wider text-stone-500 uppercase">How it works</h2>
            <ol className="space-y-3">
              {STEPS.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="flex gap-3.5 rounded-2xl border border-stone-200/80 bg-white p-4">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-pine-50 text-pine-700">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      {i + 1}. {title}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-relaxed text-stone-600">{body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="px-1 text-[13px] text-stone-500">
              Lost your pass?{" "}
              <Link href="/find" className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2">
                Find it with your email and phone
              </Link>
              .
            </p>
          </aside>
        </div>
      </main>

      <footer className="border-t border-stone-200/80 py-6 text-center text-xs text-stone-500">
        © 2026 The Kingdom Projects · Your details are used only to organise TLC 2026.
      </footer>
    </>
  );
}
