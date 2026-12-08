import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { publishedStudy } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { pageMetadata, PublicPage } from '@/lib/public-page';
import { studySections } from '@/lib/study-sections';
import { canonicalStudySlug } from '@/lib/study-urls';
import { launchStudyBody } from '@/lib/launch-studies';
import { plainMarkup } from '@/lib/plain-markup';
import { CaseGallery } from './case-gallery';

type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const study = await publishedStudy(canonicalStudySlug(slug));
  return pageMetadata(study ?? undefined, `/work/${canonicalStudySlug(study?.slug ?? slug)}`);
}

export default async function Detail({ params }: Props) {
  const { slug } = await params;
  const study = await publishedStudy(canonicalStudySlug(slug));
  if (!study) notFound();
  const canonical = canonicalStudySlug(study.slug);
  if (canonical !== slug) permanentRedirect(`/work/${canonical}`);
  const { body, sections } = studySections(plainMarkup(launchStudyBody(study.slug, study.body)));
  const hasOutline = sections.length > 1;
  return <PublicPage reading motionKey={slug}>{({ studies }) => {
    const index = studies.findIndex((item) => item.slug === study.slug);
    const previous = index > 0 ? studies[index - 1] : undefined;
    const next = index >= 0 ? studies[index + 1] : undefined;
    return <>
      {hasOutline && <details className="study-outline mx-auto mt-4 max-w-[1150px] rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-4 py-3">
        <summary className="cursor-pointer font-semibold">On this page</summary>
        <nav className="mt-2 flex flex-wrap gap-2" aria-label="Case study sections">
          {sections.map(({ id, title }) => <a key={id} className="study-outline-link rounded-lg px-3 py-1.5 text-sm"
            data-section-link href={`#${id}`}>{title}</a>)}
        </nav>
      </details>}
      {body.includes('<h1') ? <Fragment html={body} gallery /> :
        <article className="mx-auto max-w-4xl px-margin-mobile py-space-2xl">
          <Link href="/work" className="text-primary">← All case studies</Link>
          <h1 className="mb-6 mt-4 text-headline-lg">{study.title}</h1>
          <Fragment html={body} gallery />
          {!body && <p>{study.description}</p>}
        </article>}
      <CaseGallery />
      <nav aria-label="More case studies" className="mx-auto grid max-w-[1150px] gap-3 px-5 pb-space-2xl sm:grid-cols-2">
        {previous && <Link className="portfolio-next" href={`/work/${canonicalStudySlug(previous.slug)}`}>
          <span>← Previous case study</span><strong>{previous.title}</strong>
        </Link>}
        {next && <Link className="portfolio-next sm:text-right" href={`/work/${canonicalStudySlug(next.slug)}`}>
          <span>Next case study →</span><strong>{next.title}</strong>
        </Link>}
        {!previous && !next && <Link className="portfolio-next" href="/work"><strong>← All case studies</strong></Link>}
      </nav>
    </>;
  }}</PublicPage>;
}
