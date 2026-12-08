import { load } from 'cheerio';

export function visualStudySections(source: string) {
  const $ = load(source, {}, false);
  $.root().children('section').each((_, element) => {
    const section = $(element);
    const title = section.children('h2').first().text().trim();
    if (/^Verified (Performance|Operational) Metrics$/i.test(title)) {
      section.addClass('visual-study-results');
    } else if (/^Strategy & Execution$/i.test(title)) {
      section.addClass('visual-study-strategy');
    } else if (/^The Challenge$/i.test(title)) {
      section.addClass('visual-study-challenge');
    } else if (/^Key Takeaway$/i.test(title)) {
      section.addClass('visual-study-takeaway');
    }
  });
  return $.html();
}
