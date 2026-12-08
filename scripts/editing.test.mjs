import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyStudyFields, parseStudyBody, studyBody, studyCard, studyFields } from '../lib/study-fields.ts';
import { inquiryWhatsAppUrl, whatsappUrl } from '../lib/whatsapp.ts';

test('visual study fields round-trip while preserving imported content', () => {
  const old = '<article><h1>Imported</h1><p>Original narrative.</p></article>';
  const fields = studyFields.parse({
    ...emptyStudyFields,
    client: 'Client & Co.',
    challenge: '<ul><li>Keep formatting</li></ul><script>alert(1)</script>',
    results: [{ metric: 'Conversion rate', value: '5%', growth: '+20%' }],
  });
  const body = studyBody(old, fields);
  assert.deepEqual(parseStudyBody(body), { legacy: old, fields });
  assert.match(body, /Client &amp; Co\./);
  assert.match(body, /<li>Keep formatting<\/li>/);
  assert.doesNotMatch(body, /<script>/);
});

test('listing image changes are reflected in the rendered work card', () => {
  const entry = { slug: 'new-title', title: 'New title', description: 'New description' };
  const card = studyCard('', entry, 'https://example.com/sample.jpg');
  assert.match(card, /href="\/work\/new-title"/);
  assert.match(card, /src="https:\/\/example.com\/sample.jpg"/);
  const withoutImage = studyCard(card, entry, '');
  assert.doesNotMatch(withoutImage, /<img/);
});

test('WhatsApp handoff preserves submitted fields and uses the international number', () => {
  const url = new URL(inquiryWhatsAppUrl({ name: 'A & B', email: 'test@example.com', category: 'General', message: 'Question? + details' }));
  assert.equal(url.origin + url.pathname, whatsappUrl);
  assert.match(url.searchParams.get('text'), /A & B[\s\S]+Question\? \+ details/);
});

test('the preview keeps field targets while dropping unsafe draft markup', async () => {
  const { sanitizePortfolioHtml } = await import('../lib/portfolio-html.ts');
  const markup = sanitizePortfolioHtml('<h1 data-editor-field="0 1" onclick="bad()">Draft</h1><script>bad()</script><iframe src="https://example.com"></iframe><a href="javascript:bad()">Link</a>');
  assert.equal(markup, '<h1 data-editor-field="0 1">Draft</h1><a>Link</a>');
});

test('long case studies receive stable, unique section anchors', async () => {
  const { studySections } = await import('../lib/study-sections.ts');
  const source = '<div id="section-results"></div><h2>Results</h2><h2>Results</h2><h2 id="overview">Overview</h2>';
  const { body, sections } = studySections(source);
  assert.deepEqual(sections.map(({ id }) => id), ['section-results-2', 'section-results-3', 'overview']);
  assert.match(body, /data-reading-section/);
  assert.deepEqual(studySections(body).sections, sections);
});

test('Home removes the old static work cards and keeps the shared project slot', async () => {
  const { homeWorkMarkup, projectCards } = await import('../lib/portfolio-work.ts');
  const input = '<section><h2>Featured work</h2><div class="grid"><div><h3>Old entry</h3><a data-path="work" href="/work">View Full Case Study</a></div></div></section>';
  const output = homeWorkMarkup(input);
  assert.match(output, /Featured work/);
  assert.match(output, /<!--portfolio:case-studies-->/);
  assert.doesNotMatch(output, /Old entry/);
  assert.equal(homeWorkMarkup(output), output);
  assert.match(projectCards([{ slug: 'current', title: 'A & B', description: 'Current project', card: '' }]), /href="\/work\/current">A &amp; B/);
});

test('the work thumbnail is independent of the case study hero', () => {
  const project = { slug: 'client', title: 'Client', description: 'Project summary' };
  const fields = studyFields.parse({ ...emptyStudyFields, image: 'https://example.com/hero.jpg', thumbnail: 'https://example.com/thumb.jpg' });
  const detail = studyBody('', fields);
  const card = studyCard('', project, fields.thumbnail, 'top');
  assert.match(detail, /hero\.jpg/);
  assert.doesNotMatch(detail, /thumb\.jpg/);
  assert.match(card, /thumb\.jpg/);
  assert.doesNotMatch(card, /hero\.jpg/);
  assert.equal(parseStudyBody(detail).fields.thumbnail, fields.thumbnail);
});

test('short project links retain their original lookup aliases', async () => {
  const { canonicalStudySlug, legacyStudySlug, renamedStudySlug } = await import('../lib/study-urls.ts');
  assert.equal(canonicalStudySlug('kavach-gears'), 'kavach-gears');
  assert.equal(renamedStudySlug('kavach-gears'), 'kavach-gears-paid-ads');
  assert.equal(renamedStudySlug(canonicalStudySlug('autonomous-content-geo-pipeline')), 'daily-aeo-seo-automation-pipeline');
  assert.equal(canonicalStudySlug('regional-intelligence-engine'), 'market-intelligence');
  assert.equal(legacyStudySlug('market-intelligence'), 'regional-intelligence-engine');
});

test('launch case studies expand the original summaries and preserve CMS edits', async () => {
  const { launchStudyBody } = await import('../lib/launch-studies.ts');
  const source = '<p>Rapid 7-day registration sprint filling academy training batches at NPR 499.20 average cost per enrolled applicant using modular short-form video ads.</p>';
  const expanded = launchStudyBody('aaska-glamour-academy', source);
  assert.match(expanded, /100\+ registrations/);
  assert.match(expanded, /NPR 499\.20/);
  assert.equal(launchStudyBody('aaska-glamour-academy', expanded), expanded);
  assert.equal(launchStudyBody('aaska-glamour-academy', '<p>New CMS copy</p>'), '<p>New CMS copy</p>');
});

test('the default portrait respects a CMS replacement or removal', async () => {
  const { homePortraitMarkup } = await import('../lib/portfolio-work.ts');
  const frame = '<div class="from-surface-container-highest to-primary-fixed"></div>';
  assert.match(homePortraitMarkup(frame), /saurab-gautam\.webp/);
  const removed = '<div class="from-surface-container-highest to-primary-fixed" data-admin-portrait></div>';
  assert.equal(homePortraitMarkup(removed), removed);
  const replaced = frame.replace('</div>', '<img src="/media/replacement"></div>');
  assert.equal(homePortraitMarkup(replaced), replaced);
});

test('hidden cards are omitted without removing adjacent cards', async () => {
  const { sanitizePortfolioHtml } = await import('../lib/portfolio-html.ts');
  const markup = '<div class="grid"><div><h3>Marketing</h3></div><div data-cms-hidden=""><h3>Sales &amp; Business Dev</h3><p>Details</p></div></div>';
  const output = sanitizePortfolioHtml(markup);
  assert.match(output, /Marketing/);
  assert.doesNotMatch(output, /Sales|Details/);
});

test('structured card edits retain the image and round-trip disclosures', async () => {
  const { readListing } = await import('../lib/study-listing.ts');
  const old = '<article class="case-study-card"><div class="showcase"><img src="/media/existing"></div></article>';
  const fields = {
    badges: ['Paid Ads'], skills: ['Creative testing'],
    metrics: [{ value: '25x', context: 'Total sales < 20 days' }],
    disclosure: 'Total business sales include walk-ins.',
  };
  const card = studyCard(old, { slug: 'kavach', title: 'Kavach', description: 'Campaign summary' }, undefined, 'center', fields);
  assert.deepEqual(readListing(card), fields);
  assert.match(card, /src="\/media\/existing"/);
  assert.match(card, /Total sales &lt; 20 days/);
  const data = { ...emptyStudyFields, listing: fields };
  assert.deepEqual(parseStudyBody(studyBody('', data)).fields.listing, fields);
});

test('visual detail cards preserve the results disclosure and ordered strategy', async () => {
  const { visualStudySections } = await import('../lib/study-layout.ts');
  const source = '<section><h2 id="results">Verified Performance Metrics</h2><ul><li>Sales<p>Reported total sales.</p></li></ul></section>' +
    '<section><h2>Strategy &amp; Execution</h2><ol><li>Test creative</li></ol></section>';
  const output = visualStudySections(source);
  assert.match(output, /visual-study-results.*id="results".*Reported total sales/);
  assert.match(output, /visual-study-strategy.*<ol><li>Test creative/);
});
