'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { configured, sessionDb } from '@/lib/supabase';

export async function login(form: FormData) {
  const values = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(1024) })
    .safeParse(Object.fromEntries(form));
  if (!values.success || !configured()) redirect('/admin/login?status=failed');
  const db = await sessionDb();
  const { error } = await db.auth.signInWithPassword(values.data);
  if (error) redirect('/admin/login?status=failed');
  const allowed = await db.rpc('is_admin');
  if (allowed.error || allowed.data !== true) {
    await db.auth.signOut({ scope: 'local' });
    redirect('/admin/login?status=denied');
  }
  redirect('/admin');
}
