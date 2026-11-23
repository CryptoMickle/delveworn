import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col justify-center px-6 py-12 text-zinc-100">
      <p className="mb-3 text-sm font-semibold tracking-wide text-amber-300">Delveworn</p>
      <h1 className="text-4xl font-bold">This passage is closed.</h1>
      <p className="mt-4 text-zinc-300">The page could not be found. Return to the dungeon entrance or play this week’s challenge.</p>
      <nav aria-label="Find your way back" className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="inline-flex min-h-11 items-center rounded border border-amber-600 px-4 underline underline-offset-4">Dungeon entrance</Link>
        <Link href="/challenge" className="inline-flex min-h-11 items-center rounded border border-amber-600 px-4 underline underline-offset-4">Weekly Challenge</Link>
      </nav>
    </main>
  );
}
