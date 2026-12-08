import { load } from 'cheerio';

const imported = {
  'aadhar-education': {
    summary: 'Engineered frictionless application funnel for premier vocational consultancy yielding >28 qualified applicants per day with zero spam leakage.',
    intro: 'Aadhar Education needed to bring in qualified applicants for its vocational programs.',
    approach: 'I replaced lengthy application forms with a WhatsApp intake flow and used the chat to qualify leads before handing them to an advisor.',
    outcomes: ['200+ leads in seven days', 'Under $0.50 per lead', '68% verified on the first advisor contact'],
  },
  'aaska-glamour-academy': {
    summary: 'Rapid 7-day registration sprint filling academy training batches at NPR 499.20 average cost per enrolled applicant using modular short-form video ads.',
    intro: 'Aaska Glamour Academy wanted to fill its training batches with a short registration campaign.',
    approach: 'I tested short-form video ads tailored to the local audience and targeted people near the academy.',
    outcomes: ['100+ registrations at under US$2.56 each', 'Enrollment target reached in seven days', 'NPR 499.20 average cost per enrolled student'],
  },
} as const;

export function launchStudyBody(slug: string, body: string) {
  if (!Object.hasOwn(imported, slug)) return body;
  const project = imported[slug as keyof typeof imported];
  const $ = load(body, {}, false);
  const children = $.root().children();
  // Expand only the original one-paragraph import. Honor any edit made in the CMS.
  if (children.length !== 1 || !children.is('p') ||
      children.text().trim().replace(/\s+/g, ' ') !== project.summary) return body;
  const detail = load(`
    <p class="text-body-lg text-on-surface-variant"></p>
    <section class="mt-8 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6">
      <h2 class="mb-4 text-headline-md">Results</h2><ul class="grid gap-3 sm:grid-cols-3"></ul>
    </section>
    <section class="mt-8">
      <h2 class="mb-3 text-headline-md">What I did</h2><p class="text-body-lg text-on-surface-variant"></p>
    </section>`, {}, false);
  detail.root().children('p').text(project.intro);
  detail('section p').text(project.approach);
  for (const outcome of project.outcomes) {
    detail('ul').append(detail('<li class="rounded-xl bg-primary-fixed px-4 py-3 font-semibold text-on-primary-fixed">').text(outcome));
  }
  return detail.html();
}
