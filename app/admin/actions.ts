'use server';

import { randomUUID } from 'node:crypto';
import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { adminDb, sessionDb } from '@/lib/supabase';
import { studyBody, studyCard, studyFields } from '@/lib/study-fields';
import { sanitizePortfolioHtml } from '@/lib/portfolio-html';
import { load } from 'cheerio';
import { canonicalStudySlug, legacyStudySlug } from '@/lib/study-urls';
import { bookingUrl, categories, sectionKeys } from '@/lib/content';

const idSchema = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
type Tab = 'site' | 'studies' | 'media' | 'inquiries';

function done(tab: Tab, status: string, page?: string): never {
  if (tab !== 'inquiries' && ['saved', 'deleted', 'updated', 'uploaded'].includes(status)) updateTag('published-portfolio');
  redirect(`/admin?tab=${tab}&status=${status}${page ? `&page=${encodeURIComponent(page)}` : ''}`);
}

function mediaReferences(html: string) {
  const $ = load(sanitizePortfolioHtml(html), {}, false);
  const refs = new Set<string>();
  $('img[src], a[href], [style*="background-image"]').each((_, element) => {
    const node = $(element);
    const source = node.attr('src') ?? node.attr('href') ?? node.attr('style') ?? '';
    const id = source.match(/(?:^|url\(["']?)\/media\/([a-f0-9-]{36})(?:$|["']?\))/i)?.[1];
    if (id && idSchema.safeParse(id).success) refs.add(id);
  });
  return [...refs];
}

export async function signOut() {
  await (await sessionDb()).auth.signOut({ scope: 'local' });
  redirect('/admin/login');
}

export async function savePage(form: FormData) {
  const db = await adminDb();
  const input = z.object({ key: z.enum(sectionKeys), title: text(180), description: z.string().trim().max(350), body: text(150000) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return done('site', 'invalid');
  const requiredSlots: Record<string, string[]> = { home: ['case-studies'], work: ['case-studies'], contact: ['booking', 'inquiry'] };
  if (requiredSlots[input.data.key]?.some((slot) => !input.data.body.includes(`<!--portfolio:${slot}-->`))) {
    return done('site', 'slots', input.data.key);
  }
  const result = await db.from('site_pages').update({ ...input.data, media_refs: mediaReferences(input.data.body) }).eq('key', input.data.key).select('key').single();
  done('site', result.error ? 'error' : 'saved', input.data.key);
}

export async function saveSettings(form: FormData) {
  const db = await adminDb();
  const url = bookingUrl(String(form.get('booking_url') ?? ''));
  const resume = String(form.get('resume_id') ?? '');
  if (!url || (resume && !idSchema.safeParse(resume).success)) return done('site', 'invalid', 'settings');
  if (resume) {
    const result = await db.from('media').select('id').eq('id', resume).eq('mime', 'application/pdf').or('is_public.eq.true,publish_on_use.eq.true').maybeSingle();
    if (result.error || !result.data) return done('site', 'invalid', 'settings');
  }
  const result = await db.from('site_settings').update({ booking_url: url, resume_id: resume || null }).eq('id', true).select('id').single();
  done('site', result.error ? 'error' : 'saved', 'settings');
}

export async function saveStudy(form: FormData) {
  const db = await adminDb();
  const id = String(form.get('id') ?? '');
  const formValues = Object.fromEntries(form);
  const title = String(form.get('title') ?? '');
  const slug = canonicalStudySlug(String(form.get('slug') || title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100).replace(/-$/, '')));
  const input = z.object({
    slug: z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: text(180),
    description: text(350),
    category: z.string().max(80).refine((value) => !value || value.split(' ').every((part) => categories.some((category) => category === part))),
    rank: z.coerce.number().int().min(-10000).max(10000),
    card: z.string().trim().max(30000).default(''),
    body: z.string().trim().max(150000).default(''),
    status: z.enum(['draft', 'published', 'archived']),
  }).safeParse({ ...formValues, slug, category: form.getAll('category').join(' ') });
  let raw: unknown;
  try { raw = JSON.parse(String(form.get('study_fields') ?? '')); } catch { return done('studies', 'invalid'); }
  const fields = studyFields.safeParse(raw);
  if (!input.success || !fields.success || (id && !idSchema.safeParse(id).success)) return done('studies', 'invalid');
  const legacySlug = legacyStudySlug(slug);
  if (legacySlug) {
    const matching = await db.from('case_studies').select('id').eq('slug', legacySlug).maybeSingle();
    if (matching.error || (matching.data && matching.data.id !== id)) return done('studies', matching.error ? 'error' : 'duplicate');
  }
  const record = {
    ...input.data,
    body: studyBody(input.data.body, fields.data),
    card: studyCard(input.data.card, input.data, fields.data.thumbnail, fields.data.thumbnailPosition, fields.data.listing),
    updated_at: new Date().toISOString(),
  };
  const withMedia = { ...record, media_refs: mediaReferences(record.card + record.body) };
  const operation = id ? db.from('case_studies').update(withMedia).eq('id', id) : db.from('case_studies').insert(withMedia);
  const result = await operation.select('id').single();
  if (!id && !result.error) await db.from('cms_drafts').delete().eq('entry_key', 'study:new');
  done('studies', result.error?.code === '23505' ? 'duplicate' : result.error ? 'error' : 'saved');
}

export async function deleteStudy(form: FormData) {
  const db = await adminDb();
  const id = idSchema.safeParse(form.get('id'));
  if (!id.success || form.get('confirm') !== 'yes') return done('studies', 'invalid');
  const result = await db.from('case_studies').delete().eq('id', id.data).select('id').single();
  done('studies', result.error ? 'error' : 'deleted');
}

const signatures: Record<string, (bytes: Buffer) => boolean> = {
  'application/pdf': (bytes) => bytes.subarray(0, 5).toString() === '%PDF-',
  'image/jpeg': (bytes) => bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/gif': (bytes) => ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString()),
  'image/webp': (bytes) => bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP',
};

async function storeMedia(form: FormData, publishOnUse: boolean) {
  const db = await adminDb();
  const file = form.get('file');
  if (!(file instanceof File) || !file.size || file.size > 4000000 || !Object.hasOwn(signatures, file.type)) {
    return { error: 'Choose a JPEG, PNG, WebP, GIF or PDF file up to 4 MB.' };
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!signatures[file.type](bytes)) return { error: 'Choose a JPEG, PNG, WebP, GIF or PDF file up to 4 MB.' };
  const id = randomUUID();
  const filename = file.name.replace(/[^a-zA-Z0-9. _-]+/g, '_').slice(0, 180) || 'download';
  const bucket = db.storage.from('portfolio');
  const uploaded = await bucket.upload(id, bytes, { contentType: file.type, upsert: false });
  if (uploaded.error) return { error: 'Upload failed. Try again.' };
  const created = await db.from('media').insert({ id, object_path: id, filename, mime: file.type, is_public: false, publish_on_use: publishOnUse });
  if (created.error) {
    await bucket.remove([id]);
    return { error: 'Upload failed. Try again.' };
  }
  return { id, url: `/media/${id}` };
}

export async function uploadMedia(form: FormData) {
  const result = await storeMedia(form, false);
  done('media', result.id ? 'uploaded' : 'invalid-file');
}

export async function uploadInlineMedia(form: FormData) {
  return storeMedia(form, true);
}

export async function changeMediaVisibility(form: FormData) {
  const db = await adminDb();
  const id = idSchema.safeParse(form.get('id'));
  if (!id.success || !['public', 'private'].includes(String(form.get('visibility')))) return done('media', 'invalid');
  const result = await db.from('media').update({ is_public: form.get('visibility') === 'public', publish_on_use: false }).eq('id', id.data).select('id').single();
  done('media', result.error ? 'error' : 'saved');
}

export async function changeInquiry(form: FormData) {
  const db = await adminDb();
  const id = idSchema.safeParse(form.get('id'));
  const status = z.enum(['new', 'read', 'archived', 'delete']).safeParse(form.get('status'));
  if (!id.success || !status.success) return done('inquiries', 'invalid');
  if (status.data === 'delete' && form.get('confirm') !== 'yes') return done('inquiries', 'invalid');
  const inquiry = db.from('inquiries');
  const operation = status.data === 'delete' ? inquiry.delete() : inquiry.update({ status: status.data });
  const result = await operation.eq('id', id.data).select('id').single();
  done('inquiries', result.error ? 'error' : status.data === 'delete' ? 'deleted' : 'saved');
}

export async function listMediaForField(pdf: boolean) {
  const db = await adminDb();
  const query = db.from('media').select('id,filename,mime').or('is_public.eq.true,publish_on_use.eq.true')
    .order('created_at', { ascending: false }).limit(100);
  const { data, error } = await (pdf ? query.eq('mime', 'application/pdf') : query.like('mime', 'image/%'));
  if (error) throw new Error('Could not load media library.');
  return data;
}
