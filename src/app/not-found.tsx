import Link from "next/link";

export default function NotFound() {
  return (
    <main className="theme-day flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
      <p className="font-display text-[28px] font-semibold text-ink">Nothing here</p>
      <p className="mt-1 max-w-[30ch] text-[14px] text-ink-soft">This link is old or was typed wrong.</p>
      <Link href="/" className="press mt-5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white">
        Back to Spot
      </Link>
    </main>
  );
}
