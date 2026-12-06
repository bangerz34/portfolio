'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { adminDb } from '@/lib/supabase';

const entry = z.string().regex(/^(?:page:(?:home|work|contact|header|footer)|study:(?:new|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}))$/i);
const uuid = z.uuid();

export async function saveDraft(key: string, data: Record<string, string | string[]>) {
  const db = await adminDb();
  const parsed = z.record(z.string(), z.union([z.string(), z.array(z.string()).max(8)])).safeParse(data);
  if (!entry.safeParse(key).success || !parsed.success || JSON.stringify(data).length > 400000) return false;
  const { error } = await db.from('cms_drafts').upsert({
    entry_key: key, content: parsed.data, updated_at: new Date().toISOString(),
  });
  return !error;
}

export async function manageDraft(form: FormData) {
  const db = await adminDb();
  const key = entry.parse(form.get('entry'));
  const revision = form.get('revision');
  let failed = false;
  if (revision && uuid.safeParse(revision).success) {
    const { data, error } = await db.from('cms_revisions').select('content').eq('entry_key', key).eq('id', revision).single();
    if (error || !data) failed = true;
    else {
      const restored = await db.from('cms_drafts').upsert({
        entry_key: key, content: data.content, updated_at: new Date().toISOString(),
      });
      failed = Boolean(restored.error);
    }
  } else {
    const { error } = await db.from('cms_drafts').delete().eq('entry_key', key);
    failed = Boolean(error);
  }
  const [kind, id] = key.split(':');
  const status = failed ? 'error' : revision ? 'restored' : 'discarded';
  redirect(kind === 'page' ? `/admin?tab=site&page=${id}&status=${status}` : `/admin?tab=studies&study=${id}&status=${status}`);
}
