import sanitize from 'sanitize-html';

const policy: sanitize.IOptions = {
  allowedTags: [...new Set([...sanitize.defaults.allowedTags, 'img', 'figure', 'figcaption', 'button', 'details', 'summary'])],
  allowedAttributes: {
    '*': ['class', 'id', 'title', 'style', 'aria-*', 'data-category', 'data-filter', 'data-slot', 'data-alt', 'data-editor-field', 'data-reading-section', 'data-cms-hidden', 'hidden'],
    a: ['href'],
    img: ['src', 'alt', 'width', 'height', 'loading'],
    button: ['type'],
    th: ['scope', 'colspan', 'rowspan'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['https'] },
  allowProtocolRelative: false,
  exclusiveFilter: (frame) => Object.hasOwn(frame.attribs, 'data-cms-hidden'),
  allowedStyles: {
    '*': { 'object-position': [/^(?:top|center|bottom|left|right)$/], 'background-position': [/^(?:top|center|bottom|left|right)$/], 'background-image': [/^url\(["']?(?:https:\/\/(?:lh3\.googleusercontent\.com|www\.gstatic\.com)\/|\/media\/)[a-zA-Z0-9/?&=_%.+~-]+["']?\)$/] },
  },
};

export function sanitizePortfolioHtml(html: string) {
  return sanitize(html, policy);
}
