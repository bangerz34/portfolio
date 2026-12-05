import 'server-only';
import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from 'html-react-parser';
import sanitize from 'sanitize-html';
import type { ReactNode } from 'react';

const policy: sanitize.IOptions = {
  allowedTags: [...new Set([...sanitize.defaults.allowedTags, 'img', 'figure', 'figcaption', 'button', 'details', 'summary'])],
  allowedAttributes: {
    '*': ['class', 'id', 'title', 'style', 'aria-*', 'data-category', 'data-filter', 'data-slot', 'hidden'],
    a: ['href'],
    img: ['src', 'alt', 'width', 'height', 'loading'],
    button: ['type'],
    th: ['scope', 'colspan', 'rowspan'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['https'] },
  allowProtocolRelative: false,
  allowedStyles: {
    '*': { 'background-image': [/^url\(["']?(?:https:\/\/(?:lh3\.googleusercontent\.com|www\.gstatic\.com)\/|\/media\/)[a-zA-Z0-9/?&=_%.+~-]+["']?\)$/] },
  },
};

export function Fragment({
  html, slots = {}, hideResume = false, filter,
}: {
  html: string; slots?: Record<string, ReactNode>; hideResume?: boolean; filter?: string;
}) {
  const options: HTMLReactParserOptions = {
    replace(node) {
      if (!(node instanceof Element)) return;
      const slot = node.attribs['data-slot'];
      if (slot) return <>{slots[slot]}</>;

      if (hideResume && node.name === 'a' && node.attribs.href === '/resume') return <></>;
      if (node.name === 'button' && node.attribs['data-filter']) {
        const value = node.attribs['data-filter'];
        return <a href={value === 'all' ? '/work' : `/work?category=${encodeURIComponent(value)}`}
          className={`rounded-lg px-3 py-2 text-sm font-semibold ${value === filter ? 'bg-primary-container text-white' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
          aria-current={value === filter ? 'true' : undefined}>{domToReact(node.children as DOMNode[], options)}</a>;
      }
      if (node.name === 'a' && (!node.attribs.href || node.attribs.href === '#')) {
        return <span className={node.attribs.class}>{domToReact(node.children as DOMNode[], options)}</span>;
      }
    },
  };
  const markup = html.replace(/<!--portfolio:([a-z-]+)-->/g, '<span data-slot="$1"></span>');
  return <>{parse(sanitize(markup, policy), options)}</>;
}
