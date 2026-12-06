import { z } from 'zod';
import sanitize from 'sanitize-html';
import { load } from 'cheerio';

const simple = z.string().trim().max(250);
const url = z.string().trim().max(2048).refine((value) => value === '' || /^\/media\/[a-f0-9-]{36}$/i.test(value) ||
  /^https:\/\/[^\s"'<>]+$/i.test(value));
const rich = z.string().max(20000).transform((value) => sanitize(value, {
  allowedTags: ['div','p','br','h2','h3','strong','b','i','em','u','s','strike','ul','ol','li','blockquote','a'],
  allowedAttributes: { a: ['href'] },
  allowedSchemes: ['https','mailto'],
  allowProtocolRelative: false,
}));

export const studyFields = z.object({
  image: url, stats: z.array(simple).max(3), client: simple, industry: simple, duration: simple, services: simple,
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

function escape(value: string) {
  return value.replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]!);
}

export function studyBody(legacy: string, data: StudyFields) {
  const section = (title: string, body: string) => body ? `<section class="study-copy py-space-lg"><h2 class="mb-3 text-headline-md">${title}</h2>${body}</section>` : '';
  const photo = (src: string, alt: string) => src ? `<img class="w-full rounded-xl object-cover" loading="lazy" src="${escape(src)}" alt="${escape(alt)}">` : '';
  const list = (rows: string[]) => rows.length ? `<ul class="grid gap-2">${rows.map((row) => '<li>' + row + '</li>').join('')}</ul>` : '';
  const details = [['Client', data.client], ['Industry', data.industry], ['Duration', data.duration], ['Services', data.services]]
    .filter(([, value]) => value).map(([key, value]) => `<strong>${key}</strong> · ${escape(value)}`);
  const images = data.images.map(({ url, alt }) => photo(url, alt)).join('');
  const reels = data.reels.filter(Boolean).map((url, index) => `<a class="text-primary underline" href="${escape(url)}">Watch video ${index + 1}</a>`);
  const results = data.results.filter(({ metric, value, growth }) => metric || value || growth)
    .map(({ metric, value, growth }) => `<strong>${escape(metric)}</strong> ${escape(value)} ${escape(growth)}`);
  const generated = photo(data.image, '') + section('Key stats', list(data.stats.filter(Boolean).map(escape))) +
    section('Case study details', list(details)) + section('Challenge', data.challenge) + section('Solution', data.solution) +
    section('Images', images && `<div class="grid gap-4 sm:grid-cols-2">${images}</div>`) +
    section('Reels and videos', list(reels)) + section('Results', list(results)) +
    section('Testimonial', data.quote && `<blockquote>${escape(data.quote)}<p>${[data.author, data.role].filter(Boolean).map(escape).join(' · ')}</p></blockquote>`);
  if (!generated) return legacy;
  const metadata = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${legacy}<!--study-fields:${metadata}--><div class="mx-auto max-w-4xl px-5">${generated}</div>`;
}

export function studyCard(source: string, entry: { slug: string; title: string; description: string }, image: string) {
  if (!source && !image) return '';
  const $ = load(source || '<article class="panel md:col-span-6"><div class="showcase"></div><h2 class="text-headline-sm"></h2><p class="mt-2"></p><a class="mt-3 inline-block text-primary" href="/work/placeholder">View case study</a></article>', {}, false);
  $('h2,h3').first().text(entry.title);
  $('p').first().text(entry.description);
  $('a[href^="/work/"]').attr('href', `/work/${entry.slug}`);
  if (!image) {
    $('img[data-study-showcase]').remove();
    $('[data-showcase-background]').attr('style', 'background-image: none');
  } else {
    const background = $('[style*="background-image"],[data-showcase-background]').first();
    const photo = $('img').first();
    if (background.length) background.attr('data-showcase-background', '').attr('style', `background-image: url("${image}")`);
    else if (photo.length) photo.attr({ src: image, 'data-study-showcase': '' });
    else {
      $('.showcase').first().append($('<img>').attr({ src: image, alt: '', 'data-study-showcase': '', class: 'mb-4 w-full rounded-xl object-cover' }));
    }
  }
  return $.html();
}
