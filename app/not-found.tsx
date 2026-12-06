import Link from 'next/link';

export default function NotFound() {
  return <main className="mx-auto grid min-h-[75vh] max-w-3xl content-center gap-4 px-margin-mobile py-space-2xl">
    <Link href="/" aria-label="Saurab Gautam home" className="justify-self-start font-semibold text-primary">SG.</Link>
    <h1 className="text-headline-lg">Page not found</h1>
    <p className="text-on-surface-variant">This page may have moved or is no longer available.</p>
    <div className="flex flex-wrap items-center gap-4">
      <Link href="/work" className="btn">Browse case studies</Link>
      <Link href="/" className="font-semibold text-primary">Back to Home</Link>
    </div>
  </main>;
}
