import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicContent, type SitePage } from './content';
import { Fragment } from './fragment';

export function pageMetadata(page: Pick<SitePage, 'title' | 'description'> | undefined, path: string): Metadata {
  if (!page) return { robots: { index: false, follow: false } };
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: path },
    openGraph: { title: page.title, description: page.description, url: path, type: 'website' },
  };
}

export async function PublicPage({
  section, children,
}: {
  section?: string;
  children: (content: NonNullable<Awaited<ReturnType<typeof publicContent>>>) => React.ReactNode;
}) {
  const content = await publicContent();
  if (!content) {
    return <main className="mx-auto max-w-xl p-8"><h1 className="text-headline-md">Portfolio setup</h1><p>Connect Supabase to load the website.</p></main>;
  }
  if (section && !content.pages[section]) notFound();
  const hideResume = !content.settings.resume_id;
  return <>
    <Fragment html={content.pages.header?.body ?? ''} hideResume={hideResume} />
    <main className="min-h-[60vh] w-full pt-16">{children(content)}</main>
    <Fragment html={content.pages.footer?.body ?? ''} hideResume={hideResume} />
  </>;
}
