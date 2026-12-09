import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  response.headers.set('Cache-Control', 'private, no-store');
  if (!url || !key) return response;

  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values) => {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        response.headers.set('Cache-Control', 'private, no-store');
        for (const { name, value, options } of values) {
          response.cookies.set(name, value, {
            ...options, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
          });
        }
      },
    },
  });
  // Refresh expiring cookies here. Protected reads and actions authorize in adminDb.
  await db.auth.getSession();
  return response;
}

export const config = { matcher: ['/admin/:path*'] };
