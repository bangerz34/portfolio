import { load } from 'cheerio';
import { plainPortfolioCopy } from './portfolio-copy';

export function plainMarkup(markup: string) {
  const $ = load(markup, {}, false);
  $.root().find('*').contents().each((_, node) => {
    if (node.type !== 'text') return;
    const original = node.data;
    const text = plainPortfolioCopy(original);
    if (text === original) return;
    if (!text.trim() && node.parent && $(node.parent).is('p,span') && $(node.parent).contents().length === 1) {
      $(node.parent).remove();
    } else node.data = text;
  });
  return $.html();
}
