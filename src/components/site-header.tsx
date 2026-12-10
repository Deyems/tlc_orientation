import Link from "next/link";
import { TreePine } from "lucide-react";

export function SiteHeader({ tone = "light", action }: { tone?: "light" | "dark"; action?: React.ReactNode }) {
  const dark = tone === "dark";
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link href="/" className="group inline-flex items-center gap-2.5">
        <span
          className={`inline-flex size-9 items-center justify-center rounded-xl ${
            dark ? "bg-white/10 text-gold-300" : "bg-pine-900 text-gold-300"
          }`}
        >
          <TreePine className="size-5" aria-hidden />
        </span>
        <span className="leading-tight">
          <span className={`block font-display text-[17px] font-semibold ${dark ? "text-white" : "text-ink"}`}>
            TLC 2026
          </span>
          <span className={`block text-xs ${dark ? "text-white/60" : "text-stone-500"}`}>Orientation</span>
        </span>
      </Link>
      {action}
    </header>
  );
}
