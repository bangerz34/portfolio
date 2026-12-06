import { canonicalStudySlug } from '@/lib/study-urls';
import type { MetadataRoute } from 'next';
import { publicContent, siteUrl } from '@/lib/content';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await publicContent();
  if (!content) return [];
  return [
    ...['/', '/work', '/contact'].map((path) => ({ url: new URL(path, siteUrl).href })),
    ...content.studies.map((study) => ({
      url: new URL(`/work/${canonicalStudySlug(study.slug)}`, siteUrl).href,
      lastModified: study.updated_at,
    })),
  ];
}
