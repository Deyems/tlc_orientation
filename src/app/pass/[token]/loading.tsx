export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-md animate-pulse px-4 pt-24 pb-16" aria-busy="true" aria-label="Loading your pass">
      <div className="h-[520px] rounded-3xl border border-stone-200/80 bg-white" />
      <div className="mt-4 h-12 rounded-full bg-stone-200/70" />
    </main>
  );
}
