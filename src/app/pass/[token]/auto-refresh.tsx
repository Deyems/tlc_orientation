"use client";

import { LoaderCircle, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

const EVERY_MS = 5_000;
const GIVE_UP_AFTER_MS = 30 * 60_000;

/**
 * While the pass is waiting for staff confirmation, re-checks the page every
 * 5 seconds so the QR appears on its own once an admin confirms. Pauses while
 * the screen is off or the tab is hidden, checks again as soon as it's back,
 * and stops after 30 minutes (a Check now button takes over).
 * Each check is one indexed lookup by pass token.
 */
export function AutoRefresh() {
  const router = useRouter();
  const [stopped, setStopped] = useState(false);
  const [checking, startCheck] = useTransition();

  useEffect(() => {
    if (stopped) return;
    const started = Date.now();
    const check = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - started > GIVE_UP_AFTER_MS) {
        setStopped(true);
        return;
      }
      router.refresh();
    };
    const timer = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, stopped]);

  if (!stopped) {
    return (
      <p className="flex items-center justify-center gap-2 text-xs text-stone-500" role="status">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> Checking for confirmation…
      </p>
    );
  }
  return (
    <button
      type="button"
      disabled={checking}
      onClick={() => {
        setStopped(false);
        startCheck(() => router.refresh());
      }}
      className="mx-auto flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-stone-50 disabled:opacity-60"
    >
      <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} aria-hidden /> Check now
    </button>
  );
}
