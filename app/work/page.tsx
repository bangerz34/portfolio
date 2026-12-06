import Link from 'next/link';
import { categories, publicContent } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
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
    return <Fragment html={pages.work.body} filter={filter} slots={{
      'case-studies': <div aria-live="polite">
        <div key={filter} className="work-results grid gap-space-lg md:grid-cols-12">
          {filtered.length === 0 && <div className="panel md:col-span-12">
            <p>No case studies are published in this view.</p>
            <Link className="mt-3 inline-block font-semibold text-primary" href={filter === 'all' ? '/contact' : '/work'} scroll={filter === 'all'}>
              {filter === 'all' ? 'Talk about your project →' : 'View all work →'}
            </Link>
          </div>}
          {filtered.map((study) => study.card ? <Fragment key={study.id} html={study.card} /> : (
            <article key={study.id} className="case-study-card panel md:col-span-6">
              <h2 className="text-headline-sm"><Link href={`/work/${study.slug}`}>{study.title}</Link></h2>
              <p className="mt-2">{study.description}</p>
            </article>
          ))}
        </div>
      </div>,
    }} />;
  }}</PublicPage>;
}
