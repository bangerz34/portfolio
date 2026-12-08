import 'server-only';
import parse, { attributesToProps, domToReact, Element, type DOMNode, type HTMLReactParserOptions } from 'html-react-parser';
import { sanitizePortfolioHtml } from './portfolio-html';
import type { ImgHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { ThemeChoice } from '@/app/theme-choice';
import { plainMarkup } from './plain-markup';

function hasLinkParent(node: Element) {
  for (let parent = node.parent; parent instanceof Element; parent = parent.parent) {
    if (parent.name === 'a' || parent.name === 'button') return true;
  }
  return false;
}

function PhotoButton({ src, title }: { src: string; title?: string }) {
  return <button type="button" className="case-photo-button" data-case-photo={src} data-case-photo-title={title}
    aria-label={title ? `Enlarge image: ${title}` : 'Enlarge case study image'}>
    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">zoom_in</span>
  </button>;
}

export function Fragment({
  html, slots = {}, hideResume = false, filter, currentPage, gallery = false,
}: {
  html: string; slots?: Record<string, ReactNode>; hideResume?: boolean; filter?: string; currentPage?: string; gallery?: boolean;
}) {
  const options: HTMLReactParserOptions = {
    replace(node) {
      if (!(node instanceof Element)) return;
      if (node.name === 'nav' && currentPage && node.parent instanceof Element && node.parent.parent instanceof Element && node.parent.parent.name === 'header') {
        return <nav {...attributesToProps(node.attribs)}>{domToReact(node.children as DOMNode[], options)}<ThemeChoice /></nav>;
      }
      const slot = node.attribs['data-slot'];
      if (slot) return <>{slots[slot]}</>;

      if (hideResume && node.name === 'a' && node.attribs.href === '/resume') return <></>;
      if (node.name === 'button' && node.attribs['data-filter']) {
        const value = node.attribs['data-filter'];
        return <Link scroll={false} href={value === 'all' ? '/work' : `/work?category=${encodeURIComponent(value)}`}
          className={`work-filter rounded-lg px-3 py-2 text-sm font-semibold ${value === filter ? 'bg-primary-container text-white' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
          aria-current={value === filter ? 'true' : undefined}>{domToReact(node.children as DOMNode[], options)}</Link>;
      }
      if (gallery && node.name === 'img' && node.attribs.src && !hasLinkParent(node)) {
        const { src, alt, class: className } = node.attribs;
        return <span className="case-photo relative block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...attributesToProps(node.attribs) as ImgHTMLAttributes<HTMLImageElement>} src={src} alt={alt ?? ''} className={className} />
          <PhotoButton src={src} title={alt} />
        </span>;
      }
      if (gallery && node.name === 'div' && node.attribs['data-alt'] && !hasLinkParent(node)) {
        const src = node.attribs.style?.match(/url\(["']?(.*?)["']?\)/)?.[1];
        if (src) return <div {...attributesToProps(node.attribs)} className={`${node.attribs.class ?? ''} case-photo relative`}>
          {domToReact(node.children as DOMNode[], options)}
          <PhotoButton src={src} title={node.attribs['data-alt']} />
        </div>;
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
  return <>{parse(sanitizePortfolioHtml(plainMarkup(markup)), options)}</>;
}
