import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { load } from 'cheerio';

const source = 'stitch_executive_marketing_portfolio_website';
const slugs = {
  kavach: 'kavach-gears',
  aadhar: 'aadhar-education',
  aaska: 'aaska-glamour-academy',
  'geo-pipeline': 'autonomous-content-geo-pipeline',
  whatchimp: 'whatchimp-routing-architecture',
  intelligence: 'regional-intelligence-engine',
};
const paths = { home: '/', work: '/work', contact: '/contact', 'download-cv': '/resume' };
const slot = (key) => `<!--portfolio:${key}-->`;

function read(suffix) {
  const folder = readdirSync(source).find((name) => name.endsWith(suffix));
  const $ = load(readFileSync(`${source}/${folder}/code.html`, 'utf8'));
  $('script').remove();
  $('a[data-path]').each((_, item) => {
    const link = $(item);
    const key = link.attr('data-path');
    if (key in paths) link.attr('href', paths[key]);
    else if (key?.startsWith('case-study-')) {
      const slug = slugs[key.slice(11)];
      if (slug) link.attr('href', `/work/${slug}`);
    }
  });
  return $;
}

const home = read('_home');
const work = read('case_studies_work');
const contact = read('_contact');
const detail = read('kavach_gears_work');
home('main img[src*="stitch-placeholder"]').replaceWith(
  '<div class="absolute inset-0 bg-gradient-to-br from-surface-container-highest to-primary-fixed"></div>'
);
home('body > header nav').removeClass('hidden md:flex gap-space-lg').addClass('flex gap-3 md:gap-space-lg');
home('body > header nav a').removeAttr('aria-current');
home('body > header nav a[href="/"]').removeClass('text-on-surface font-semibold')
  .addClass('font-label-md text-label-md text-on-surface-variant hover:text-on-surface');
home('body > header a[data-path="download-cv"]').addClass('max-sm:hidden');
home('body > header a[data-path="contact"]').not('nav a').addClass('max-sm:hidden');
home('body > header .material-symbols-outlined').filter((_, item) => home(item).text() === 'person').parent().remove();
detail('#viewSwitcher').remove();
const cards = [];
work('.case-study-card').each((rank, item) => {
  const card = work(item);
  const slug = new URL(card.find('a[data-path^="case-study-"]').attr('href'), 'https://example.test').pathname.split('/').pop();
  if (!Object.values(slugs).includes(slug)) throw new Error('Unknown case study');
  const title = card.find('h2,h3').first().text().trim();
  const description = card.find('p').first().text().trim();
  cards.push({
    slug, title, description, rank, category: card.attr('data-category') ?? '',
    card: work.html(item),
    body: slug === slugs.kavach ? detail('main').html() : card.find('p').first().toString(),
  });
});

work('#case-study-grid').after(slot('case-studies'));
work('#case-study-grid').next('div').remove();
work('#case-study-grid').remove();
work('.filter-btn').each((_, item) => work(item).find('span:last-child').remove());
work('main span').filter((_, item) => work(item).text().trim() === 'Audited Metrics & Live Schematics').parent().remove();
contact('#bookingNotification').parent().parent().replaceWith(
  '<div class="bg-surface-container-low p-space-lg md:p-space-xl rounded-2xl shadow-sm flex flex-col gap-space-md">' +
  '<h2 class="font-headline-sm text-headline-sm text-on-surface font-medium">Schedule a conversation</h2>' +
  slot('booking') + '</div>'
);
contact('#executiveForm').replaceWith(slot('inquiry'));
contact('#categorySwitchers').remove();
contact('main span').filter((_, item) => contact(item).text().trim() === 'Step 1 of 1').remove();
contact('main p').filter((_, item) => contact(item).text().includes('custom alignment criteria')).remove();

const rows = [
  ['home', 'Saurab Gautam | Marketing Leader & Growth Strategist', 'Explore Saurab Gautam’s marketing, growth and campaign work.', home('main').html()],
  ['work', 'Work & Case Studies | Saurab Gautam', 'Explore Saurab Gautam’s portfolio and case studies.', work('main').html()],
  ['contact', 'Contact | Saurab Gautam', 'Send an inquiry or schedule a conversation with Saurab Gautam.', contact('main').html()],
  ['header', 'Navigation', '', home('body > header').toString()],
  ['footer', 'Footer', '', home('body > footer').toString()],
];

const sql = (value) => "'" + String(value).replaceAll("'", "''") + "'";
const tuple = (values) => '(' + values.map(sql).join(',') + ')';
const migration = [
  '-- Initial content from the original Stitch exports. Review and publish case studies in the CMS.',
  'insert into public.site_pages (key,title,description,body) values',
  rows.map(tuple).join(',\n') + ';',
  'insert into public.site_settings (booking_url) values (' + sql('https://cal.com/saurab-iw2gqe') + ');',
  'insert into public.case_studies (slug,title,description,category,card,body,rank) values',
  cards.map((item) => tuple([item.slug,item.title,item.description,item.category,item.card,item.body,item.rank])).join(',\n') + ';',
].join('\n');
writeFileSync('supabase/migrations/20261205000200_stitch_content.sql', migration.replace(/[^\S\n]+$/gm, '') + '\n');
