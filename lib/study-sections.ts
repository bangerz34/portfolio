import { load } from 'cheerio';

export function studySections(source: string) {
  const $ = load(source, {}, false);
  const used = new Set($('[id]').map((_, element) => $(element).attr('id') ?? '').get());
  const sections: { id: string; title: string }[] = [];
  $('h2').each((_, element) => {
    const heading = $(element);
    const title = heading.text().trim().replace(/\s+/g, ' ');
    if (!title) return;
    const base = 'section-' + (title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72) || 'overview');
    let id = heading.attr('id');
    if (!id || !/^[a-zA-Z][\w-]*$/.test(id) || sections.some((section) => section.id === id)) {
      id = base;
      for (let index = 2; used.has(id); index++) id = `${base}-${index}`;
    }
    used.add(id);
    heading.attr({ id, 'data-reading-section': '' });
    sections.push({ id, title });
  });
  return { body: $.html(), sections };
}
