import { publicContent } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { pageMetadata, PublicPage } from '@/lib/public-page';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return pageMetadata((await publicContent())?.pages.home, '/');
}

export default function Home() {
  return <PublicPage section="home">{({ pages, settings }) =>
    <Fragment html={pages.home.body} hideResume={!settings.resume_id} />
  }</PublicPage>;
}
