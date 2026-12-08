import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { legacyStudySlug, renamedStudySlug } from './study-urls';
import { configured, publicDb } from './supabase';

export const siteUrl = process.env.SITE_URL || 'https://saurab.connectifisolutions.com.np';
export const sectionKeys = ['home', 'work', 'contact', 'header', 'footer'] as const;
export const inquiryCategories = ['Employment (part-time only)', 'Freelance with me'] as const;
export const categories = ['paid-ads', 'seo-aeo', 'content', 'automation'] as const;

export type SitePage = { key: string; title: string; description: string; body: string };
export type Study = {
  id: string; slug: string; title: string; description: string; body: string; card: string;
  category: string; rank: number; status: string; updated_at: string;
};
export type Settings = { booking_url: string; resume_id: string | null };
export type Media = { id: string; object_path: string; filename: string; mime: string; is_public: boolean };
export type Inquiry = { id: string; name: string; email: string; category: string; message: string; status: string; created_at: string };

export function readResult<T>(data: T | null, error: { code?: string } | null): T {
  if (error || data === null) {
    console.error('Supabase query failed', error?.code ?? 'no-result');
    throw new Error('Could not load portfolio data.');
  }
  return data;
}

export const publicContent = cache(unstable_cache(async () => {
  if (!configured()) return null;
  const db = publicDb();
  const [pages, settings, studies] = await Promise.all([
    db.from('site_pages').select().returns<SitePage[]>(),
    db.from('site_settings').select('booking_url,resume_id').single<Settings>(),
    db.from('case_studies').select('id,slug,title,description,card,category,rank,updated_at').eq('status', 'published')
      .order('rank').order('slug').returns<Omit<Study, 'body' | 'status'>[]>(),
  ]);
  const config = readResult(settings.data, settings.error);
  if (config.resume_id) {
    const media = await db.from('media').select('id').eq('id', config.resume_id).eq('is_public', true).eq('mime', 'application/pdf').maybeSingle();
    if (media.error) throw new Error('Could not load résumé settings.');
    if (!media.data) config.resume_id = null;
  }
  return {
    pages: Object.fromEntries(readResult(pages.data, pages.error).map((page) => [page.key, page])),
    settings: config,
    studies: readResult(studies.data, studies.error),
  };
}, undefined, { tags: ['published-portfolio'], revalidate: 300 }));

export const publishedStudy = cache(unstable_cache(async (slug: string) => {
  if (!configured()) return null;
  const db = publicDb();
  const lookup = (value: string) => db.from('case_studies').select().eq('slug', value)
    .eq('status', 'published').maybeSingle<Study>();
  const exact = await lookup(slug);
  if (exact.error) throw new Error('Could not load case study.');
  if (exact.data) return exact.data;
  for (const alias of [renamedStudySlug(slug), legacyStudySlug(slug)]) {
    if (!alias) continue;
    const fallback = await lookup(alias);
    if (fallback.error) throw new Error('Could not load case study.');
    if (fallback.data) return fallback.data;
  }
  return null;
}, undefined, { tags: ['published-portfolio'], revalidate: 300 }));

export function bookingUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'cal.com' &&
      !url.username && !url.password && !url.port && url.pathname.length > 1 ? url.href : null;
  } catch {
    return null;
  }
}
