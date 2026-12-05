import { notFound } from 'next/navigation';
import Link from 'next/link';
import { publishedStudy } from '@/lib/content';
import { Fragment } from '@/lib/fragment';
import { pageMetadata, PublicPage } from '@/lib/public-page';

type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return pageMetadata((await publishedStudy(slug)) ?? undefined, `/work/${slug}`);
}

export default async function Detail({ params }: Props) {
  const { slug } = await params;
  const study = await publishedStudy(slug);
  if (!study) notFound();
  return <PublicPage>{() =>
    study.body.includes('<h1') ? <Fragment html={study.body} /> :
      <article className="mx-auto max-w-4xl px-margin-mobile py-space-2xl">
        <Link href="/work" className="text-primary">← All case studies</Link>
        <h1 className="mb-6 mt-4 text-headline-lg">{study.title}</h1>
        <Fragment html={study.body} />
      </article>
  }</PublicPage>;
}
