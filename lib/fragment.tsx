import 'server-only';
import parse, { attributesToProps, domToReact, Element, type DOMNode, type HTMLReactParserOptions } from 'html-react-parser';
import { sanitizePortfolioHtml } from './portfolio-html';
import type { ReactNode } from 'react';
import Link from 'next/link';

export function Fragment({
  html, slots = {}, hideResume = false, filter, currentPage,
}: {
  html: string; slots?: Record<string, ReactNode>; hideResume?: boolean; filter?: string; currentPage?: string;
}) {
  const options: HTMLReactParserOptions = {
    replace(node) {
      if (!(node instanceof Element)) return;
      const slot = node.attribs['data-slot'];
      if (slot) return <>{slots[slot]}</>;

      if (hideResume && node.name === 'a' && node.attribs.href === '/resume') return <></>;
      if (node.name === 'button' && node.attribs['data-filter']) {
        const value = node.attribs['data-filter'];
        return <Link scroll={false} href={value === 'all' ? '/work' : `/work?category=${encodeURIComponent(value)}`}
          className={`work-filter rounded-lg px-3 py-2 text-sm font-semibold ${value === filter ? 'bg-primary-container text-white' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
          aria-current={value === filter ? 'true' : undefined}>{domToReact(node.children as DOMNode[], options)}</Link>;
      }
      if (node.name === 'a' && /^(?:\/|\/contact|\/work(?:\/[a-z0-9-]+)?)$/.test(node.attribs.href ?? '')) {
        const inNav = node.parent instanceof Element && node.parent.name === 'nav';
        return <Link {...attributesToProps(node.attribs)} href={node.attribs.href}
          aria-current={currentPage && inNav ? (node.attribs.href === currentPage ? 'page' : undefined) : node.attribs['aria-current'] === 'page' ? 'page' : undefined}>
          {domToReact(node.children as DOMNode[], options)}
        </Link>;
      }
      if (node.name === 'a' && (!node.attribs.href || node.attribs.href === '#')) {
        return <span className={node.attribs.class}>{domToReact(node.children as DOMNode[], options)}</span>;
      }
    },
  };
  const markup = html.replace(/<!--portfolio:([a-z-]+)-->/g, '<span data-slot="$1"></span>');
  return <>{parse(sanitizePortfolioHtml(markup), options)}</>;
}
