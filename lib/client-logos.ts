import { load } from 'cheerio';

const clientByStudy: Record<string, string> = {
  'kavach-gears-paid-ads': 'kavach',
  'kavach-gears-video-reels': 'kavach',
  'aadhar-education-lead-gen': 'aadhar',
  'aaska-glamour-academy-admissions': 'aaska',
  'dolphin-polyplast-seo-aeo': 'dolphin',
};

export function clientCard(slug: string, source: string) {
  const client = Object.hasOwn(clientByStudy, slug) && clientByStudy[slug];
  if (!client || !source || source.includes('client-thumbnail-configured')) return source;
  const $ = load(source, {}, false);
  const card = $.root().children().first();
  card.addClass('client-thumbnail-configured');
  card.children('.showcase').remove();
  const frame = $('<div class="showcase client-logo-frame">');
  frame.append($('<img>').attr({ src: '/images/clients/' + client + '.webp', alt: '', loading: 'lazy', width: '512', height: '512' }));
  card.prepend(frame);
  return $.html();
}
