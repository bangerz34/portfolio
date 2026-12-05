import { z } from 'zod';
import { configured, inquiryDb, publicDb } from '@/lib/supabase';
import type { Media } from '@/lib/content';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!configured() || !z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const { data, error } = await publicDb().from('media').select().eq('id', id).eq('is_public', true).maybeSingle<Media>();
  if (error) return new Response(null, { status: 503 });
  if (!data) return new Response(null, { status: 404 });
  const file = await inquiryDb().storage.from('portfolio').download(data.object_path);
  if (!file.data || file.error) return new Response(null, { status: 404 });
  return new Response(file.data, {
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': data.mime,
      'Content-Disposition': `${data.mime === 'application/pdf' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(data.filename)}`,
    },
  });
}
