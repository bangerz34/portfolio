import type { StudyFields } from './study-fields';

function escape(value: string) {
  return value.replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]!);
}

export function renderStudyContent(data: StudyFields) {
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
  return generated ? `<div class="mx-auto max-w-4xl px-5">${generated}</div>` : '';
}
