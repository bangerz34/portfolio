import { clientCard } from './client-logos.ts';
import { load } from 'cheerio';
import { canonicalStudySlug } from './study-urls.ts';
import type { Study } from './content';

const slot = '<!--portfolio:case-studies-->';

export function homePortraitMarkup(body: string) {
  const $ = load(body, {}, false);
  const principles = $('h4').filter((_, node) => $(node).text().trim() === 'Operating Principles');
  principles.each((_, node) => { node.tagName = 'h3'; });
  const frame = $('div.from-surface-container-highest.to-primary-fixed').first();
  if (!frame.length || frame.is('[data-admin-portrait]') || frame.find('img').length) return principles.length ? $.html() : body;
  frame.append($('<img>').attr({
    src: '/images/saurab-gautam.webp', alt: 'Saurab Gautam',
    class: 'h-full w-full object-cover object-center',
    width: '960', height: '1280',
  }));
  return $.html();
}

export function homeWorkMarkup(body: string) {
  if (body.includes(slot)) return body;
  const $ = load(body, {}, false);
  const grid = $('section div.grid').filter((_, node) =>
    (node.prev?.type === 'comment' && node.prev.data.includes('Case Study Cards Grid')) ||
    $(node).children().filter((_, card) => $(card).find('a[data-path="work"]').first().text().includes('View Full Case Study')).length > 0,
  ).first();
  if (grid.length) {
    grid.replaceWith(slot);
    return $.html();
  }
  return body + `<section class="mx-auto max-w-[1240px] px-margin-mobile py-space-2xl md:px-margin"><h2 class="mb-6 text-headline-lg">Case studies</h2>${slot}</section>`;
}

export function projectCards(studies: Pick<Study, 'slug' | 'title' | 'description' | 'card'>[]) {
  if (!studies.length) return '<div class="panel md:col-span-12"><p>No case studies are published yet.</p><a class="mt-3 inline-block font-semibold text-primary" href="/contact">Talk about your project →</a></div>';
  return studies.map((study) => {
    const path = `/work/${canonicalStudySlug(study.slug)}`;
    if (study.card) {
      const $ = load(clientCard(study.slug, study.card), {}, false);
      const card = $.root().children().first();
      card.addClass('case-study-card portfolio-project-card');
      $('.showcase, [data-alt][style*="background-image"]').first().addClass('portfolio-project-image');
      const heading = card.find('h2,h3').first();
      if (!heading.find('a').length) heading.wrapInner($('<a>').attr('href', path));
      card.find('a[href^="/work/"]').attr('href', path);
      return $.html();
    }
    const $ = load('<article class="case-study-card portfolio-project-card panel md:col-span-6"><h3 class="text-headline-sm"><a></a></h3><p class="mt-2"></p></article>', {}, false);
    $('a').attr('href', path).text(study.title);
    $('p').text(study.description);
    return $.html();
  }).join('');
}

export function workPageMarkup(body: string) {
  const $ = load(body, {}, false);
  $('a[href^="/work/"]').filter((_, link) => $(link).text().includes('Case Study Template')).remove();
  return $.html();
}
