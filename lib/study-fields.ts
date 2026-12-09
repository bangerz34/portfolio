import { z } from 'zod';
import sanitize from 'sanitize-html';
import { load } from 'cheerio';
import { listingMarkup, type ListingFields } from './study-listing.ts';
import { renderStudyContent } from './study-preview.ts';

const simple = z.string().trim().max(250);
const url = z.string().trim().max(2048).refine((value) => value === '' || /^\/images\/clients\/[a-z-]+\.webp$/.test(value) || /^\/media\/[a-f0-9-]{36}$/i.test(value) ||
  /^https:\/\/[^\s"'<>]+$/i.test(value));
const rich = z.string().max(20000).transform((value) => sanitize(value, {
  allowedTags: ['div','p','br','h2','h3','strong','b','i','em','u','s','strike','ul','ol','li','blockquote','a'],
  allowedAttributes: { a: ['href'] },
  allowedSchemes: ['https','mailto'],
  allowProtocolRelative: false,
}));

export const studyFields = z.object({
  image: url, thumbnail: url.optional(), thumbnailPosition: z.enum(['center','top','bottom','left','right']).optional(), stats: z.array(simple).max(3), client: simple, industry: simple, duration: simple, services: simple,
  listing: z.object({
    badges: z.array(simple).max(12), skills: z.array(simple).max(12),
    metrics: z.array(z.object({ value: simple, context: z.string().trim().max(500) })).max(6),
    disclosure: z.string().trim().max(1000),
  }).optional(),
  challenge: rich, solution: rich,
  images: z.array(z.object({ url, alt: simple })).max(12),
  reels: z.array(url).max(12),
  results: z.array(z.object({ metric: simple, value: simple, growth: simple })).max(12),
  quote: z.string().trim().max(2000), author: simple, role: simple,
});

export type StudyFields = z.output<typeof studyFields>;
export const emptyStudyFields: StudyFields = {
  image: '', stats: ['', '', ''], client: '', industry: '', duration: '', services: '', challenge: '', solution: '',
  images: [], reels: [], results: [], quote: '', author: '', role: '',
};

const marker = /<!--study-fields:([a-zA-Z0-9_=-]+)-->[\s\S]*$/;
export function parseStudyBody(body: string) {
  const match = body.match(marker);
  if (!match) return { legacy: body, fields: emptyStudyFields };
  try {
    const fields = studyFields.parse(JSON.parse(Buffer.from(match[1], 'base64url').toString()));
    return { legacy: body.slice(0, match.index), fields };
  } catch {
    return { legacy: body, fields: emptyStudyFields };
  }
}

export function studyBody(legacy: string, data: StudyFields) {
  const content = renderStudyContent(data);
  if (!content && data.thumbnail === undefined && data.thumbnailPosition === undefined && data.listing === undefined) return legacy;
  const metadata = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${legacy}<!--study-fields:${metadata}-->${content}`;
}

export function cardThumbnail(source: string) {
  const $ = load(source, {}, false);
  return $('img').first().attr('src') ?? $('[style*="background-image"]').first().attr('style')?.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? '';
}

export function studyCard(source: string, entry: { slug: string; title: string; description: string }, image?: string,
  position: NonNullable<StudyFields['thumbnailPosition']> = 'center', listing?: ListingFields) {
  if (listing) source = listingMarkup(source, listing);
  if (!source && !image) return '';
  const $ = load(source || '<article class="panel md:col-span-6"><div class="showcase"></div><h2 class="text-headline-sm"></h2><p class="mt-2"></p><a class="mt-3 inline-block text-primary" href="/work/placeholder">View case study</a></article>', {}, false);
  $('h2,h3').first().text(entry.title);
  $('p').first().text(entry.description);
  $('a[href^="/work/"]').attr('href', `/work/${entry.slug}`);
  if (image !== undefined) {
    const background = $('[style*="background-image"],[data-showcase-background]').first();
    const photo = $('img').first();
    if (background.length) background.attr('data-showcase-background', '').attr('style',
      image ? `background-image: url("${image}"); background-position: ${position}` : 'background-image: none');
    else if (photo.length && image) photo.attr({ src: image, style: `object-position: ${position}`, 'data-study-showcase': '' });
    else if (photo.length) {
      const frame = photo.parent('.showcase');
      if (frame.length) frame.remove();
      else photo.remove();
    }
    else if (image) {
      const target = $('.showcase').first();
      const thumbnail = $('<img>').attr({
        src: image, alt: '', 'data-study-showcase': '', class: target.length ? 'h-full w-full rounded-xl object-cover' : 'mb-4 aspect-video w-full rounded-xl object-cover',
        style: `object-position: ${position}`,
      });
      if (target.length) target.append(thumbnail);
      else $.root().children().first().prepend(thumbnail);
    }
  }
  return $.html();
}
