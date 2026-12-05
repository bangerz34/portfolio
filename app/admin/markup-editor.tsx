'use client';

import { useState } from 'react';

function inspect(markup: string) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const entries: { label: string; value: string; apply: (value: string) => void }[] = [];
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest('.material-symbols-outlined,script,style')) continue;
    const text = node;
    entries.push({
      label: 'Text',
      value: text.textContent ?? '',
      apply: (value) => { text.textContent = value; },
    });
  }
  for (const element of template.content.querySelectorAll('a[href],img[src]')) {
    const key = element.tagName === 'A' ? 'href' : 'src';
    entries.push({
      label: key === 'href' ? `Link URL · ${element.textContent?.trim() || 'link'}` : `Image URL · ${element.getAttribute('alt') ?? 'image'}`,
      value: element.getAttribute(key) ?? '',
      apply: (value) => element.setAttribute(key, value),
    });
    if (key === 'src') {
      entries.push({ label: 'Image description', value: element.getAttribute('alt') ?? '', apply: (value) => element.setAttribute('alt', value) });
    }
  }
  return { entries, html: () => template.innerHTML };
}

export function MarkupEditor({ name, initial, label, required = false, rows = 10 }: {
  name: string; initial: string; label: string; required?: boolean; rows?: number;
}) {
  const [markup, setMarkup] = useState(initial);
  const [mode, setMode] = useState<'source' | 'fields'>('source');
  const [query, setQuery] = useState('');
  const parsed = mode === 'fields' ? inspect(markup) : null;
  const matches = parsed?.entries.map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => `${entry.label} ${entry.value}`.toLowerCase().includes(query.toLowerCase())) ?? [];

  return <fieldset className="grid gap-2">
    <legend className="text-sm font-semibold">{label}</legend>
    <div className="flex flex-wrap gap-2">
      <button className="rounded border border-outline-variant px-2" type="button" onClick={() => setMode('fields')} aria-pressed={mode === 'fields'}>Edit text and links</button>
      <button className="rounded border border-outline-variant px-2" type="button" onClick={() => setMode('source')} aria-pressed={mode === 'source'}>HTML source</button>
    </div>
    {mode === 'source' ? (
      <textarea aria-label={label} className="field font-mono" name={name} value={markup}
        onChange={(event) => setMarkup(event.target.value)} required={required} rows={rows} />
    ) : <>
      <input type="hidden" name={name} value={markup} />
      <label className="admin-label">Find text or URLs
        <input className="field" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="max-h-[30rem] space-y-3 overflow-y-auto rounded-lg border border-outline-variant p-3">
        {matches.length === 0 && <p>No matching fields. Use HTML source to add content.</p>}
        {matches.slice(0, 70).map(({ entry, index }) => <label className="admin-label" key={index}>{entry.label}
          <textarea className="field" rows={entry.value.length > 130 ? 3 : 1} value={entry.value} onChange={(event) => {
            entry.apply(event.target.value);
            if (parsed) setMarkup(parsed.html());
          }} />
        </label>)}
        {matches.length > 70 && <p>Search for a phrase to narrow the list.</p>}
      </div>
    </>}
  </fieldset>;
}
