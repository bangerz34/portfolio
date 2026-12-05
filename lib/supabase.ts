import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export function configured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

function credentials() {
  if (!configured()) throw new Error('Supabase connection is missing.');
  return [process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!] as const;
}

export function publicDb() {
  return createClient(...credentials(), { auth: { persistSession: false, autoRefreshToken: false } });
}

export function inquiryDb() {
  const [url] = credentials();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error('The contact database key is missing.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function sessionDb() {
  const cookieStore = await cookies();
  return createServerClient(...credentials(), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => {
        try {
          for (const { name, value, options } of values) {
            cookieStore.set(name, value, {
              ...options, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
            });
          }
        } catch {
          // Server components cannot write cookies. The proxy handles refreshes.
        }
      },
    },
  });
}

export async function adminDb() {
  if (!configured()) redirect('/admin/login');
  const db = await sessionDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data, error } = await db.rpc('is_admin');
  if (error || data !== true) redirect('/admin/login?status=denied');
  return db;
}
