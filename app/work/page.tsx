import Link from 'next/link';
import { categories, publicContent } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { projectCards, workPageMarkup } from '@/lib/portfolio-work';
import { pageMetadata, PublicPage } from '@/lib/public-page';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return pageMetadata((await publicContent())?.pages.work, '/work');
}

export default async function Work({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const filter = categories.find((value) => value === category) ?? 'all';
  return <PublicPage section="work" motionKey={filter}>{({ pages, studies }) => {
    const filtered = studies.filter((study) => filter === 'all' || study.category.split(' ').includes(filter));
    return <Fragment html={workPageMarkup(pages.work.body)} filter={filter} slots={{
      'case-studies': <div aria-live="polite">
        <div key={filter} className="work-results grid items-start gap-space-lg md:grid-cols-12">
          {!filtered.length && filter !== 'all' ? <div className="panel md:col-span-12">
            <p>No case studies are published in this view.</p>
            <Link className="mt-3 inline-block font-semibold text-primary" href="/work" scroll={false}>View all work →</Link>
          </div> : <Fragment html={projectCards(filtered)} />}
        </div>
      </div>,
    }} />;
  }}</PublicPage>;
}
