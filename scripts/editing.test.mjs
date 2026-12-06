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
