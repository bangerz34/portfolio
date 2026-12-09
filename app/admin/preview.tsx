'use client';

import { useMemo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { sanitizePortfolioHtml } from '@/lib/portfolio-html';

const subscribe = () => () => {};
const present = () => true;
const absent = () => false;

export function useBrowser() {
  return useSyncExternalStore(subscribe, present, absent);
}

export function Preview({ html, onSelect, selected, published, showingPublished = false }: {
  html: string; onSelect?: (key: string) => void; selected?: string; published?: string; showingPublished?: boolean;
}) {
  const ready = useBrowser();
  const [settled, setSettled] = useState(html);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(html), 220);
    return () => window.clearTimeout(timer);
  }, [html]);
  const safeHtml = useMemo(() => sanitizePortfolioHtml(settled), [settled]);
  const frame = useRef<HTMLIFrameElement>(null);
  const scroll = useRef(0);
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [phone, setPhone] = useState(false);
  const previewWidth = phone ? 390 : Math.max(1150, size.width);
  const scale = size.width ? Math.min(1, size.width / previewWidth) : 1;
  useEffect(() => {
    if (!viewport.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);

  const stylesheets = ready ? Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .map(({ href }) => href).filter((href) => new URL(href).origin === window.location.origin || href.startsWith('https://fonts.googleapis.com/')) : [];
  const documentHtml = ready ? `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; form-action 'none'">
    ${stylesheets.map((url) => `<link rel="stylesheet" href="${url.replaceAll('"', '&quot;')}">`).join('')}
    <style>
      [data-editor-field] { cursor: pointer; outline-offset: 3px; }
      [data-editor-field]:hover { outline: 2px solid #0071e3; }
      [data-editor-active], [data-editor-active]:hover {
        background-color: #fff0a3 !important;
        outline: 3px solid #b45309;
        box-shadow: 0 0 0 6px #fff0a3;
      }
      [data-editor-active], [data-editor-active] * { color: #302100 !important; }
    </style></head>
    <body class="bg-surface font-body-md text-body-md text-on-surface antialiased">${safeHtml}</body></html>` : '';

  function connect() {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.defaultView?.scrollTo(0, scroll.current);
    doc.defaultView?.addEventListener('scroll', () => { scroll.current = doc.defaultView?.scrollY ?? 0; });
    doc.addEventListener('click', (event) => {
      event.preventDefault();
      const target = event.target as HTMLElement | null;
      const field = target?.closest('[data-editor-field]')?.getAttribute('data-editor-field');
      if (field) onSelect?.(field.split(' ')[0]);
    });
    if (selected) highlight(selected);
  }

  function highlight(key?: string) {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.querySelector('[data-editor-active]')?.removeAttribute('data-editor-active');
    if (!key) return;
    const target = Array.from(doc.querySelectorAll('[data-editor-field]'))
      .find((element) => element.getAttribute('data-editor-field')?.split(' ').includes(key));
    target?.setAttribute('data-editor-active', '');
    if (target) {
      const position = target.getBoundingClientRect();
      if (position.top < 65 || position.bottom > (doc.defaultView?.innerHeight ?? 0)) target.scrollIntoView({ block: 'center' });
    }
  }

  // Selection can change without reloading the iframe.
  useEffect(() => { highlight(selected); }, [selected]);

  return <aside className="min-w-0 self-start rounded-xl border border-outline-variant bg-surface-container-lowest p-2 lg:sticky lg:top-24">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
      <div><p className="font-semibold">Live preview</p><p className="text-xs text-on-surface-variant">{showingPublished ? 'Showing the saved version.' : 'Unsaved changes are visible here.'}</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border border-outline-variant px-2 py-1 text-xs" onClick={() => setPhone(!phone)}>
          {phone ? 'Wide preview' : 'Phone preview'}
        </button>
        {published && <a href={published} target="_blank" rel="noreferrer" className="px-1 py-1 text-xs text-primary">Open published page ↗</a>}
      </div>
    </div>
    <div ref={viewport} className="relative h-[50vh] min-h-[320px] overflow-hidden rounded-lg border border-outline-variant lg:h-[65vh]">
      {ready && size.width > 0 && <iframe ref={frame} title="Live website preview" srcDoc={documentHtml} sandbox="allow-same-origin"
        className="absolute top-0 block origin-top-left"
        style={{ width: previewWidth, height: size.height / scale, left: Math.max(0, (size.width - previewWidth * scale) / 2), transform: `scale(${scale})` }}
        onLoad={connect} />}
    </div>
  </aside>;
}
