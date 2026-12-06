'use client';

import { useId, useState } from 'react';
import { MediaField } from './media-field';
import { Preview, useBrowser } from './preview';

export type PreviewContext = {
  header?: string; footer?: string; page?: string; position?: 'header' | 'footer'; published?: string;
  slots?: Record<string, string>;
};

function readable(value: string, limit = 64) {
  const text = value.trim().replace(/\s+/g, ' ');
  return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
}

function labelOf(element: Element, fallback: string) {
  return readable(element.getAttribute('aria-label') || element.querySelector('h1,h2,h3')?.textContent || fallback);
}

function inspect(markup: string, changes: Record<string, string>) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const sections = Array.from(template.content.querySelectorAll('section'));
  const groups = ['Page elements', ...sections.map((section, index) => labelOf(section, `Section ${index + 1}`))];
  const entries: { key: string; label: string; value: string; group: number; image?: boolean; element: Element; apply: (value: string) => void }[] = [];
  function add(element: Element, label: string, initial: string, apply: (value: string) => void, image = false) {
    const key = String(entries.length);
    const group = sections.indexOf(element.closest('section') as HTMLElement) + 1;
    entries.push({ key, label, value: changes[key] ?? initial, group, image, element, apply });
  }
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const original = node.textContent ?? '';
    if (!parent || !original.trim() || parent.closest('.material-symbols-outlined,script,style')) continue;
    const text = node;
    const label = parent.closest('h1,h2,h3,h4,h5,h6') ? 'Heading' : parent.closest('a,button') ? 'Button text' :
      parent.closest('blockquote') ? 'Quote' : parent.closest('li') ? 'List item' : 'Text';
    add(parent, `${label} · ${readable(original)}`, original.trim(), (value) => {
      text.textContent = (original.match(/^\s*/)?.[0] ?? '') + value + (original.match(/\s*$/)?.[0] ?? '');
    });
  }

  const portraitSelector = '[data-admin-portrait],.from-surface-container-highest.to-primary-fixed';
  for (const node of template.content.querySelectorAll(`a[href],img,[style*="background-image"],${portraitSelector}`)) {
    if (node.tagName === 'A') {
      const title = Array.from(node.childNodes).filter((child) => child.nodeType === Node.TEXT_NODE).map((child) => child.textContent).join(' ');
      add(node, `Destination · ${readable(title || node.textContent || 'Link')}`, node.getAttribute('href') ?? '', (value) => node.setAttribute('href', value));
    } else if (node.tagName === 'IMG') {
      if (node.closest(portraitSelector)) continue;
      add(node, readable(node.getAttribute('alt') || 'Image'), node.getAttribute('src') ?? '', (value) => node.setAttribute('src', value), true);
      add(node, 'Image description for screen readers', node.getAttribute('alt') ?? '', (value) => node.setAttribute('alt', value));
    } else if (node.matches(portraitSelector)) {
      add(node, 'Homepage portrait', node.querySelector('img')?.getAttribute('src') ?? '', (value) => {
        node.setAttribute('data-admin-portrait', '');
        node.replaceChildren();
        if (!value) return;
        const image = document.createElement('img');
        image.className = 'h-full w-full object-cover object-top';
        image.alt = 'Saurab Gautam';
        image.src = value;
        node.append(image);
      }, true);
    } else {
      const value = node.getAttribute('style')?.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? '';
      add(node, readable(node.getAttribute('data-alt') || 'Background image'), value,
        (next) => node.setAttribute('style', next ? `background-image: url("${next}")` : 'background-image: none'), true);
    }
  }

  for (const entry of entries) if (Object.hasOwn(changes, entry.key)) entry.apply(entry.value);
  const body = template.innerHTML;
  for (const { element, key } of entries) {
    const current = element.getAttribute('data-editor-field');
    element.setAttribute('data-editor-field', current ? `${current} ${key}` : key);
  }
  return { body, preview: template.innerHTML, groups, entries };
}

function composePreview(edited: string, context?: PreviewContext) {
  const header = context?.position === 'header' ? edited : context?.header ?? '';
  const footer = context?.position === 'footer' ? edited : context?.footer ?? '';
  const page = context?.position ? context.page ?? '' : edited;
  const body = page.replace(/<!--portfolio:([a-z-]+)-->/g, (_, key: string) => context?.slots?.[key] ?? '');
  return `${header}<main class="min-h-[60vh] w-full ${header ? 'pt-16' : 'p-4'}">${body}</main>${footer}`;
}

export function MarkupEditor({ name, initial, label, context }: {
  name: string; initial: string; label: string; context?: PreviewContext;
}) {
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>();
  const [showFields, setShowFields] = useState(false);
  const id = useId();
  const ready = useBrowser();
  const parsed = ready ? inspect(initial, changes) : null;
  const matches = parsed?.entries.filter((entry) => (group === 'all' || entry.group === Number(group)) &&
    `${entry.label} ${entry.value}`.toLowerCase().includes(query.toLowerCase())) ?? [];
  const selectedEntry = parsed?.entries.find((entry) => entry.key === selected);
  const visible = showFields || query ? matches : selectedEntry ? [selectedEntry,
    ...matches.filter((entry) => entry.key !== selected && (entry.element === selectedEntry.element ||
      (entry.label.startsWith('Destination') && entry.element.contains(selectedEntry.element))))] : [];
  function select(key: string) {
    setSelected(key);
    setQuery('');
    setGroup('all');
    setShowFields(false);
    requestAnimationFrame(() => document.getElementById(`${id}-${key}`)?.focus({ preventScroll: true }));
  }

  return <fieldset className="grid min-w-0 gap-3">
    <legend className="text-sm font-semibold">{label}</legend>
    <input type="hidden" name={name} value={parsed?.body ?? initial} />
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(15rem,2fr)_minmax(0,3fr)]">
      <div className="order-2 grid min-w-0 gap-3 lg:order-1">
        <p className="text-sm text-on-surface-variant">Click text or an image in the preview to edit it here.</p>
        {Object.keys(changes).length > 0 && <p role="status" className="text-sm font-semibold text-primary">Unsaved changes</p>}
        {selectedEntry && <p className="rounded-lg bg-primary-fixed p-2 text-sm text-on-primary-fixed">{parsed?.groups[selectedEntry.group]}</p>}
        <label className="admin-label">Find something on this page
          <input className="field" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <button type="button" onClick={() => { setShowFields(!showFields); setQuery(''); }}
          className="justify-self-start text-sm text-primary underline">
          {showFields ? 'Show selected item only' : 'Browse all editable fields'}
        </button>
        {(showFields || query) && (parsed?.groups.length ?? 0) > 1 && <label className="admin-label">Section
          <select className="field" value={group} onChange={(event) => setGroup(event.target.value)}>
            <option value="all">All sections</option>
            {parsed?.groups.map((section, index) => <option key={index} value={index}>{section}</option>)}
          </select>
        </label>}
        {!visible.length && (showFields || query) && <p className="text-sm">No matching fields.</p>}
        <div className="grid gap-3">
          {visible.map((entry) => {
            const change = (value: string) => setChanges((current) => ({ ...current, [entry.key]: value }));
            if (entry.image) return <div key={entry.key} onFocus={() => setSelected(entry.key)}>
              <MediaField label={entry.label} value={entry.value} onChange={change} />
            </div>;
            return <label htmlFor={`${id}-${entry.key}`} className="admin-label" key={entry.key}>{entry.label}
              <textarea id={`${id}-${entry.key}`} rows={entry.value.length > 110 ? 4 : 2} className="field" value={entry.value}
                onFocus={() => setSelected(entry.key)} onChange={(event) => change(event.target.value)} />
            </label>;
          })}
        </div>
      </div>
      <div className="order-1 lg:contents">
        <Preview html={composePreview(parsed?.preview ?? initial, context)} onSelect={select} selected={selected} published={context?.published} />
      </div>
    </div>
  </fieldset>;
}
