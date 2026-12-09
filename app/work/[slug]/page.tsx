import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { publishedStudy } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { pageMetadata, PublicPage } from '@/lib/public-page';
import { studySections } from '@/lib/study-sections';
import { canonicalStudySlug } from '@/lib/study-urls';
import { launchStudyBody } from '@/lib/launch-studies';
import { plainMarkup } from '@/lib/plain-markup';
import { clientCard } from '@/lib/client-logos';
import { cardThumbnail, parseStudyBody } from '@/lib/study-fields';
import { readListing } from '@/lib/study-listing';
import { visualStudySections } from '@/lib/study-layout';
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
  const legacyLayout = /<h1[\s>]/i.test(body);
  const listing = readListing(study.card);
  const sales = listing.metrics.flatMap(({ context }) => {
    const match = context.match(/Daily volume: NPR ([\d,]+)\s*(?:->|→)\s*NPR ([\d,]+)\/day/i);
    return match ? [Number(match[1].replaceAll(',', '')), Number(match[2].replaceAll(',', ''))] : [];
  });
  const thumbnail = parseStudyBody(study.body).fields.image ? '' : cardThumbnail(clientCard(study.slug, study.card));
  const hasOutline = sections.length > 1;
  return <PublicPage reading motionKey={slug}>{({ studies }) => {
    const index = studies.findIndex((item) => item.slug === study.slug);
    const previous = index > 0 ? studies[index - 1] : undefined;
    const next = index >= 0 ? studies[index + 1] : undefined;
    return <>
      {hasOutline && legacyLayout && <details className="study-outline mx-auto mt-4 max-w-[1150px] rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-4 py-3">
        <summary className="cursor-pointer font-semibold">On this page</summary>
        <nav className="mt-2 flex flex-wrap gap-2" aria-label="Case study sections">
          {sections.map(({ id, title }) => <a key={id} className="study-outline-link rounded-lg px-3 py-1.5 text-sm"
            data-section-link href={`#${id}`}>{title}</a>)}
        </nav>
      </details>}
      {legacyLayout ? <Fragment html={body} gallery /> :
        <article className="visual-study mx-auto max-w-[1150px] px-margin-mobile py-space-2xl md:px-margin">
          <header className="visual-study-hero">
            <div className="visual-study-intro">
              <Link href="/work" className="text-primary">← All case studies</Link>
              {listing.badges.length > 0 && <ul className="visual-study-badges" aria-label="Project categories">
                {listing.badges.map((badge, index) => <li key={index}>{badge}</li>)}
              </ul>}
              <h1>{study.title}</h1>
              <p>{study.description}</p>
            </div>
            {thumbnail && (thumbnail.startsWith('/images/clients/') || /^https:\/\/[^\s]+$|^\/media\/[a-f0-9-]+$/i.test(thumbnail)) && <div className="visual-study-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumbnail} alt={study.title} />
              <button type="button" className="case-photo-button" data-case-photo={thumbnail}
                data-case-photo-title={study.title} aria-label="Enlarge project image">
                <span className="material-symbols-outlined" aria-hidden="true">zoom_in</span>
              </button>
            </div>}
          </header>
          {listing.metrics.length > 0 && <div className="visual-study-highlights" aria-label="Project highlights">
            {listing.metrics.map(({ value, context }, index) => <div key={index} className="panel">
              <strong>{value}</strong><p>{context}</p>
              {index === 0 && listing.disclosure && <p className="visual-study-note">{listing.disclosure}</p>}
            </div>)}
          </div>}
          {sales.length === 2 && Math.max(...sales) > 0 && <figure className="sales-chart">
            <figcaption>Daily business sales during the sprint</figcaption>
            {sales.map((amount, i) => <div key={i}>
              <span>{i ? 'End' : 'Start'}</span>
              <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                <rect width={100 * amount / Math.max(...sales)} height="8" rx="1" />
              </svg><strong>NPR {amount.toLocaleString('en-US')}</strong>
            </div>)}
          </figure>}
          {hasOutline && <details className="study-outline visual-study-outline" open>
            <summary className="cursor-pointer font-semibold">On this page</summary>
            <nav className="mt-2 flex flex-wrap gap-2" aria-label="Case study sections">
              {sections.map(({ id, title }) => <a key={id} className="study-outline-link rounded-lg px-3 py-1.5 text-sm"
                data-section-link href={`#${id}`}>{title}</a>)}
            </nav>
          </details>}
          <Fragment html={visualStudySections(body)} gallery />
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
