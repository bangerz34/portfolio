import { publicContent } from '@/lib/content';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const content = await publicContent();
  if (!content?.settings.resume_id) return new Response(null, { status: 404 });
  const response = Response.redirect(new URL(`/media/${content.settings.resume_id}`, request.url));
  return new Response(response.body, { status: 302, headers: { location: response.headers.get('location')!, 'Cache-Control': 'no-store' } });
}
