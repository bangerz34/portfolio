import { publicContent } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { homePortraitMarkup, homeWorkMarkup, projectCards } from '@/lib/portfolio-work';
import { pageMetadata, PublicPage } from '@/lib/public-page';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return pageMetadata((await publicContent())?.pages.home, '/');
}

export default function Home() {
  return <PublicPage section="home">{({ pages, settings, studies }) =>
    <Fragment html={homePortraitMarkup(homeWorkMarkup(pages.home.body))} hideResume={!settings.resume_id} slots={{
      'case-studies': <div className="grid gap-space-lg md:grid-cols-12"><Fragment html={projectCards(studies.slice(0, 4))} /></div>,
    }} />
  }</PublicPage>;
}
