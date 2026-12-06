'use client';

import { useState, useSyncExternalStore } from 'react';
import { MediaField } from './media-field';

const subscribe = () => () => {};
const present = () => true;
const absent = () => false;

function getLabel(element: Element) {
  return (element.getAttribute('aria-label') || element.querySelector('h1,h2,h3')?.textContent || 'Content')
    .trim().replace(/\s+/g, ' ');
}

function inspect(markup: string) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const scope = Array.from(template.content.querySelectorAll('section'));
  const groups = [template.content, ...scope];
  const entries: { label: string; value: string; group: number; image?: boolean; apply: (value: string) => void }[] = [];
  function add(element: Element, label: string, value: string, apply: (value: string) => void, image = false) {
    entries.push({ label, value, apply, image, group: groups.indexOf(element.closest('section') ?? template.content) });
  }
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || !node.textContent || !node.textContent.trim() || parent.closest('.material-symbols-outlined,script,style')) continue;
    const text = node;
    const original = text.textContent ?? '';
    const heading = parent.closest('h1,h2,h3,h4,h5,h6');
    const label = heading ? 'Heading' : parent.closest('a,button') ? 'Button or link label' :
      parent.closest('blockquote') ? 'Quote' : parent.closest('li') ? 'List item' : 'Copy';
    add(parent, label, original.trim(), (value) => {
      text.textContent = (original.match(/^\s*/)?.[0] ?? '') + value + (original.match(/\s*$/)?.[0] ?? '');
    });
  }
  for (const node of template.content.querySelectorAll('a[href],img,[style*="background-image"],[data-admin-portrait],.from-surface-container-highest.to-primary-fixed')) {
    if (node.tagName === 'A') {
      add(node, `Link · ${node.textContent?.trim().replace(/\s+/g, ' ')}`, node.getAttribute('href') ?? '', (value) => node.setAttribute('href', value));
    } else if (node.tagName === 'IMG') {
      add(node, node.getAttribute('alt') || 'Image', node.getAttribute('src') ?? '', (value) => node.setAttribute('src', value), true);
      add(node, 'Image description', node.getAttribute('alt') ?? '', (value) => node.setAttribute('alt', value));
    } else if (node.hasAttribute('style')) {
      const value = node.getAttribute('style')?.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? '';
      add(node, node.getAttribute('data-alt') || 'Background image', value,
        (next) => node.setAttribute('style', next ? `background-image: url("${next}")` : 'background-image: none'), true);
    } else {
      add(node, 'Homepage portrait', node.querySelector('img')?.getAttribute('src') ?? '', (next) => {
        node.setAttribute('data-admin-portrait', '');
        node.replaceChildren();
        if (!next) return;
        const image = document.createElement('img');
        image.className = 'h-full w-full object-cover object-top';
        image.alt = 'Saurab Gautam';
        image.src = next;
        node.append(image);
      }, true);
    }
  }
  return { groups, entries, html: () => template.innerHTML };
}

export function MarkupEditor({ name, initial, label }: { name: string; initial: string; label: string }) {
  const [markup, setMarkup] = useState(initial);
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const ready = useSyncExternalStore(subscribe, present, absent);
  const parsed = ready ? inspect(markup) : null;
  const matches = parsed?.entries.map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => (group === 'all' || entry.group === Number(group)) &&
      `${entry.label} ${entry.value}`.toLowerCase().includes(query.toLowerCase())) ?? [];
  return <fieldset className="grid min-w-0 gap-3">
    <legend className="text-sm font-semibold">{label}</legend>
    <input type="hidden" name={name} value={markup} />
    {(parsed?.groups.length ?? 0) > 1 && <label className="admin-label">Section
      <select className="field" value={group} onChange={(event) => setGroup(event.target.value)}>
        <option value="all">All sections</option>
        {parsed?.groups.slice(1).map((section, index) => <option key={index} value={index + 1}>{getLabel(section as Element)}</option>)}
      </select>
    </label>}
    <label className="admin-label">Find copy, links or images
      <input className="field" value={query} onChange={(event) => setQuery(event.target.value)} />
    </label>
    <div className="grid gap-3">
      {matches.map(({ entry, index }) => {
        const change = (value: string) => setMarkup((current) => {
          const next = inspect(current);
          next.entries[index]?.apply(value);
          return next.html();
        });
        return entry.image ? <MediaField key={index} label={entry.label} value={entry.value} onChange={change} /> :
          <label className="admin-label" key={index}>{entry.label}
            {entry.label === 'Copy' || entry.label === 'Quote' ? (
              <textarea rows={entry.value.length > 120 ? 3 : 1} className="field" defaultValue={entry.value}
                onBlur={(event) => { if (event.target.value !== entry.value) change(event.target.value); }} />
            ) : <input className="field" defaultValue={entry.value}
              onBlur={(event) => { if (event.target.value !== entry.value) change(event.target.value); }} />}
          </label>;
      })}
      {ready && !matches.length && <p className="text-sm">No matching content.</p>}
    </div>
  </fieldset>;
}
