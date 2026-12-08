import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicContent, type SitePage } from './content';
import { Fragment } from './fragment';
import { plainPortfolioCopy } from './portfolio-copy';
import { PortfolioInteractions } from '@/app/portfolio-interactions';
import { PortfolioMotion } from '@/app/portfolio-motion';

export function pageMetadata(page: Pick<SitePage, 'title' | 'description'> | undefined, path: string): Metadata {
  if (!page) return { robots: { index: false, follow: false } };
  const description = plainPortfolioCopy(page.description);
  return {
    title: page.title,
    description,
    alternates: { canonical: path },
    openGraph: { title: page.title, description, url: path, type: 'website' },
  };
}

export async function PublicPage({
  section, children, reading = false, motionKey,
}: {
  section?: string;
  reading?: boolean;
  motionKey?: string;
  children: (content: NonNullable<Awaited<ReturnType<typeof publicContent>>>) => React.ReactNode;
}) {
  const content = await publicContent();
  if (!content) {
    return <main className="mx-auto max-w-xl p-8"><h1 className="text-headline-md">Portfolio setup</h1><p>Connect Supabase to load the website.</p></main>;
  }
  if (section && !content.pages[section]) notFound();
  const hideResume = !content.settings.resume_id;
  const currentPage = section === 'home' ? '/' : `/${section ?? 'work'}`;
  return <div className="portfolio-public" data-portfolio-page={section ?? 'case-study'}>
    <PortfolioInteractions />
    <a className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-2 focus:z-[60] focus:rounded focus:bg-white focus:p-2"
      href="#portfolio-content">Skip to content</a>
    <Fragment html={content.pages.header?.body ?? ''} hideResume={hideResume} currentPage={currentPage} />
    {reading && <PortfolioMotion pageKey={motionKey ?? currentPage} reading />}
    <main id="portfolio-content" tabIndex={-1} className="min-h-[60vh] w-full pt-16">{children(content)}</main>
    <Fragment html={content.pages.footer?.body ?? ''} hideResume={hideResume} />
  </div>;
}
