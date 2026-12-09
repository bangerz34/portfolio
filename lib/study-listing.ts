import { load } from 'cheerio';

export type ListingFields = {
  badges: string[];
  skills: string[];
  metrics: { value: string; context: string }[];
  disclosure: string;
};

export function readListing(card: string): ListingFields {
  const $ = load(card, {}, false);
  const root = $('article').first();
  const known = root.hasClass('structured-listing') || root.children('div.grid').is('.gap-3');
  if (!known) return { badges: [], skills: [], metrics: [], disclosure: '' };
  const tags = root.children('div.flex');
  const metricCards = root.children('div.grid').children('div');
  return {
    badges: tags.first().children('span').map((_, node) => $(node).text()).get(),
    skills: tags.last().children('span').map((_, node) => $(node).text()).get(),
    metrics: metricCards.map((_, node) => {
      const lines = $(node).children('p');
      return { value: lines.eq(0).text(), context: lines.eq(1).text() };
    }).get(),
    disclosure: metricCards.first().children('p').eq(2).text(),
  };
}

export function listingMarkup(source: string, fields: ListingFields) {
  const $ = load('<article class="structured-listing case-study-card group flex flex-col gap-space-md rounded-2xl bg-surface-container-low p-space-lg md:col-span-6"></article>', {}, false);
  const existing = load(source, {}, false);
  const cover = existing('.showcase').first();
  const root = $('article');
  if (existing('.client-thumbnail-configured').length) root.addClass('client-thumbnail-configured');
  if (cover.length) root.append(existing.html(cover));
  else {
    const asset = existing('img,div[style*="background-image"]').first();
    if (asset.length) root.append($('<div class="showcase relative h-56 overflow-hidden rounded-xl">').append(existing.html(asset)));
  }
  function pills(values: string[], classes: string) {
    const row = $('<div class="flex flex-wrap gap-2">');
    for (const value of values.filter(Boolean)) row.append($('<span>').addClass(classes).text(value));
    return row;
  }
  root.append(pills(fields.badges, 'rounded-full bg-primary-fixed px-3 py-1 text-label-sm font-semibold text-on-primary-fixed'));
  root.append('<h2 class="text-headline-md font-semibold"></h2><p class="text-on-surface-variant"></p>');
  const grid = $('<div class="grid gap-3 sm:grid-cols-2">');
  const metrics = fields.metrics.filter(({ value, context }) => value || context);
  for (const metric of metrics.length ? metrics : [{ value: '', context: '' }]) {
    const tile = $('<div class="rounded-xl bg-surface-container-lowest p-space-md">');
    tile.append($('<p class="text-headline-sm font-semibold text-primary">').text(metric.value));
    tile.append($('<p class="mt-1 text-on-surface-variant">').text(metric.context));
    if (!grid.children().length && fields.disclosure) tile.append($('<p class="mt-2 text-sm text-on-surface-variant">').text(fields.disclosure));
    if (metric.value || metric.context || fields.disclosure) grid.append(tile);
  }
  root.append(grid);
  root.append(pills(fields.skills, 'rounded-full bg-surface-container-highest px-3 py-1 text-label-sm'));
  root.append('<a class="mt-auto pt-2 font-semibold text-primary" href="/work/placeholder">View case study <span aria-hidden="true">→</span></a>');
  return $.html();
}
