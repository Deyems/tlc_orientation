import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <div className="flex-1">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 pt-16 pb-20 text-center">
        <h1 className="font-display text-3xl font-semibold">Page not found</h1>
        <p className="mt-2 text-stone-600">This pass link isn&apos;t valid. Check the link, or find your pass with your email and phone.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/find" className="rounded-full bg-pine-800 px-5 py-2.5 text-sm font-semibold text-white">
            Find my pass
          </Link>
          <Link href="/" className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold">
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}
