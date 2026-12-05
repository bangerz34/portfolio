'use server';

import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { adminDb, sessionDb } from '@/lib/supabase';
import { bookingUrl, categories, sectionKeys } from '@/lib/content';

const idSchema = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
type Tab = 'site' | 'studies' | 'media' | 'inquiries';

function done(tab: Tab, status: string): never {
  redirect(`/admin?tab=${tab}&status=${status}`);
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
  const requiredSlots: Record<string, string[]> = { work: ['case-studies'], contact: ['booking', 'inquiry'] };
  if (requiredSlots[input.data.key]?.some((slot) => !input.data.body.includes(`<!--portfolio:${slot}-->`))) {
    return done('site', 'slots');
  }
  const result = await db.from('site_pages').update(input.data).eq('key', input.data.key).select('key').single();
  done('site', result.error ? 'error' : 'saved');
}

export async function saveSettings(form: FormData) {
  const db = await adminDb();
  const url = bookingUrl(String(form.get('booking_url') ?? ''));
  const resume = String(form.get('resume_id') ?? '');
  if (!url || (resume && !idSchema.safeParse(resume).success)) return done('site', 'invalid');
  if (resume) {
    const result = await db.from('media').select('id').eq('id', resume).eq('mime', 'application/pdf').eq('is_public', true).maybeSingle();
    if (result.error || !result.data) return done('site', 'invalid');
  }
  const result = await db.from('site_settings').update({ booking_url: url, resume_id: resume || null }).eq('id', true).select('id').single();
  done('site', result.error ? 'error' : 'saved');
}

export async function saveStudy(form: FormData) {
  const db = await adminDb();
  const id = String(form.get('id') ?? '');
  const input = z.object({
    slug: z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: text(180),
    description: text(350),
    category: z.string().max(80).refine((value) => !value || value.split(' ').every((part) => categories.some((category) => category === part))),
    rank: z.coerce.number().int().min(-10000).max(10000),
    card: z.string().trim().max(30000),
    body: text(150000),
    status: z.enum(['draft', 'published', 'archived']),
  }).safeParse(Object.fromEntries(form));
  if (!input.success || (id && !idSchema.safeParse(id).success)) return done('studies', 'invalid');
  // Original cards carry a styled CTA. Keep it aligned with slug changes.
  const record = {
    ...input.data,
    card: input.data.card.replace(/href=(["'])\/work\/[a-z0-9-]+\1/g, `href="/work/${input.data.slug}"`),
    updated_at: new Date().toISOString(),
  };
  const operation = id ? db.from('case_studies').update(record).eq('id', id) : db.from('case_studies').insert(record);
  const result = await operation.select('id').single();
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

export async function uploadMedia(form: FormData) {
  const db = await adminDb();
  const file = form.get('file');
  if (!(file instanceof File) || !file.size || file.size > 4000000 || !Object.hasOwn(signatures, file.type)) {
    return done('media', 'invalid-file');
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!signatures[file.type](bytes)) return done('media', 'invalid-file');
  const id = randomUUID();
  const filename = file.name.replace(/[^a-zA-Z0-9. _-]+/g, '_').slice(0, 180) || 'download';
  const bucket = db.storage.from('portfolio');
  const uploaded = await bucket.upload(id, bytes, { contentType: file.type, upsert: false });
  if (uploaded.error) return done('media', 'error');
  const created = await db.from('media').insert({ id, object_path: id, filename, mime: file.type });
  if (created.error) {
    await bucket.remove([id]);
    return done('media', 'error');
  }
  done('media', 'uploaded');
}

export async function changeMediaVisibility(form: FormData) {
  const db = await adminDb();
  const id = idSchema.safeParse(form.get('id'));
  if (!id.success || !['public', 'private'].includes(String(form.get('visibility')))) return done('media', 'invalid');
  const result = await db.from('media').update({ is_public: form.get('visibility') === 'public' }).eq('id', id.data).select('id').single();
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
