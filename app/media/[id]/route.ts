import { z } from 'zod';
import { configured, inquiryDb, publicDb, sessionDb } from '@/lib/supabase';
import type { Media } from '@/lib/content';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!configured() || !z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const { data, error } = await publicDb().from('media').select().eq('id', id).eq('is_public', true).maybeSingle<Media>();
  if (error) return new Response(null, { status: 503 });
  let media = data;
  if (!media) {
    const db = await sessionDb();
    const { data: { user } } = await db.auth.getUser();
    if (user) {
      const access = await db.rpc('is_admin');
      if (access.data === true) media = (await db.from('media').select().eq('id', id).maybeSingle<Media>()).data;
    }
  }
  if (!media) return new Response(null, { status: 404 });
  const file = await inquiryDb().storage.from('portfolio').download(media.object_path);
  if (!file.data || file.error) return new Response(null, { status: 404 });
  return new Response(file.data, {
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': media.mime,
      'Content-Disposition': `${media.mime === 'application/pdf' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(media.filename)}`,
    },
  });
}
