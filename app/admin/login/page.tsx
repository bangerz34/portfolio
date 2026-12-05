import Link from 'next/link';
import { configured } from '@/lib/supabase';
import { login } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administrator sign in', robots: { index: false, follow: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return <main className="mx-auto max-w-md px-5 py-16">
    <Link href="/" className="text-primary">← Portfolio</Link>
    <form action={login} className="panel mt-5 grid gap-4">
      <h1 className="text-headline-md">Administrator sign in</h1>
      {!configured() && <p role="status">Connect Supabase to enable sign in.</p>}
      {status && <p role="alert" className="text-error">Sign in failed or this account lacks access.</p>}
      <label className="admin-label">Email<input className="field" name="email" type="email" maxLength={254} required autoComplete="username" /></label>
      <label className="admin-label">Password<input className="field" name="password" type="password" required autoComplete="current-password" /></label>
      <button type="submit" className="btn" disabled={!configured()}>Sign in</button>
    </form>
  </main>;
}
