import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { FindForm } from "./find-form";

export const metadata: Metadata = { title: "Find my pass · TLC 2026 orientation" };

export default function FindPage() {
  return (
    <div className="flex-1 bg-[radial-gradient(80%_50%_at_50%_0%,rgba(58,134,98,0.10),transparent)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 pt-4 pb-16">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Find my pass</h1>
        <p className="mt-2 text-[15px] text-stone-600">
          Enter the email and phone number you used when you marked attendance at orientation.
        </p>
        <div className="mt-6 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xl shadow-pine-950/5 sm:p-7">
          <FindForm />
        </div>
        <p className="mt-5 text-center text-sm text-stone-500">
          Haven&apos;t marked attendance yet?{" "}
          <Link href="/" className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2">
            Do it now
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
