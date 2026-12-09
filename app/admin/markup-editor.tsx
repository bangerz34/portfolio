'use client';

import { useId, useMemo, useState } from 'react';
import { MediaField } from './media-field';
import { Preview, useBrowser } from './preview';
import { blockTemplates, editCards, editableCardGroups, editableSections, moveSections, sectionOptions, type BlockName, type CardCommand, type SectionCommand } from './sections';

export type PreviewContext = {
  header?: string; footer?: string; page?: string; position?: 'header' | 'footer'; published?: string;
  slots?: Record<string, string>; baseline?: string;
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
  const sections = editableSections(template.content);
  const groups = ['Page elements', ...sections.map((section, index) => labelOf(section, `Section ${index + 1}`))];
  const entries: { key: string; label: string; value: string; group: number; image?: boolean; crop?: boolean; element: Element; apply: (value: string) => void }[] = [];
  function add(element: Element, label: string, initial: string, apply: (value: string) => void, image = false, crop = false) {
    const key = String(entries.length);
    const group = sections.findIndex((section) => section.contains(element)) + 1;
    entries.push({ key, label, value: changes[key] ?? initial, group, image, crop, element, apply });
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
      add(node, 'Crop position', (node as HTMLElement).style.objectPosition || 'center', (value) => { (node as HTMLElement).style.objectPosition = value; }, false, true);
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
      add(node, 'Crop position', node.querySelector('img')?.style.objectPosition || 'top',
        (value) => { const image = node.querySelector('img'); if (image) image.style.objectPosition = value; }, false, true);
    } else {
      const value = node.getAttribute('style')?.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? '';
      add(node, readable(node.getAttribute('data-alt') || 'Background image'), value,
        (next) => { (node as HTMLElement).style.backgroundImage = next ? `url("${next}")` : 'none'; }, true);
      add(node, 'Crop position', (node as HTMLElement).style.backgroundPosition || 'center',
        (next) => { (node as HTMLElement).style.backgroundPosition = next; }, false, true);
    }
  }

  for (const entry of entries) if (Object.hasOwn(changes, entry.key)) entry.apply(entry.value);
  const body = template.innerHTML;
  const cardGroups = editableCardGroups(template.content).map(({ grid, cards }, list) => ({
    list,
    section: sections.findIndex((section) => section.contains(grid)) + 1,
    cards: cards.map((element, index) => {
      const title = readable(element.querySelector('h3,h4')?.textContent || 'Card');
      const fields = entries.filter((entry) => element.contains(entry.element));
      if (fields[0]) element.setAttribute('data-editor-field', fields[0].key);
      return { element, index, title, fields, hidden: element.hasAttribute('data-cms-hidden'),
        up: index > 0, down: index < cards.length - 1 };
    }),
  }));
  for (const { element, key } of entries) {
    const current = element.getAttribute('data-editor-field');
    element.setAttribute('data-editor-field', current ? `${current} ${key}` : key);
  }
  return { body: Object.keys(changes).length ? body : markup, preview: template.innerHTML, groups, entries, cardGroups,
    sections: sections.map((section, index) => ({ name: groups[index + 1], ...sectionOptions(section) })) };
}

function composePreview(edited: string, context?: PreviewContext) {
  const header = context?.position === 'header' ? edited : context?.header ?? '';
  const footer = context?.position === 'footer' ? edited : context?.footer ?? '';
  const page = context?.position ? context.page ?? '' : edited;
  const body = page.replace(/<!--portfolio:([a-z-]+)-->/g, (_, key: string) => context?.slots?.[key] ?? '');
  return `${header}<main class="min-h-[60vh] w-full ${header ? 'pt-16' : 'p-4'}">${body}</main>${footer}`;
}

export function MarkupEditor({ name, initial, label, context, allowSections = false }: {
  name: string; initial: string; label: string; context?: PreviewContext; allowSections?: boolean;
}) {
  const [markup, setMarkup] = useState(initial);
  const [previousLayout, setPreviousLayout] = useState<string>();
  const [published, setPublished] = useState(false);
  const [block, setBlock] = useState<BlockName>('text');
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>();
  const [showFields, setShowFields] = useState(false);
  const id = useId();
  const ready = useBrowser();
  const parsed = useMemo(() => ready ? inspect(markup, changes) : null, [ready, markup, changes]);
  const matches = parsed?.entries.filter((entry) => (group === 'all' || entry.group === Number(group)) &&
    `${entry.label} ${entry.value}`.toLowerCase().includes(query.toLowerCase())) ?? [];
  const selectedEntry = parsed?.entries.find((entry) => entry.key === selected);
  const selectedGroup = parsed?.cardGroups.find(({ cards }) => cards.some(({ element }) => selectedEntry && element.contains(selectedEntry.element)));
  const selectedCard = selectedGroup?.cards.find(({ element }) => selectedEntry && element.contains(selectedEntry.element));
  const visible = showFields || query ? matches : selectedCard ? selectedCard.fields : selectedEntry ? [selectedEntry,
    ...matches.filter((entry) => entry.key !== selected && (entry.element === selectedEntry.element ||
      (entry.label.startsWith('Destination') && entry.element.contains(selectedEntry.element))))] : [];
  function select(key: string) {
    setSelected(key);
    setQuery('');
    setGroup('all');
    setShowFields(false);
    requestAnimationFrame(() => document.getElementById(`${id}-${key}`)?.focus({ preventScroll: true }));
  }

  function applyLayout(next: string) {
    if (!parsed || next === parsed.body) return;
    setPreviousLayout(parsed.body);
    setMarkup(next);
    setChanges({});
    setSelected(undefined);
    setGroup('all');
    setPublished(false);
  }

  function restructure(index: number, command: SectionCommand) {
    if (parsed) applyLayout(moveSections(parsed.body, index, command));
  }

  function cardAction(list: number, index: number, command: CardCommand) {
    if (parsed) applyLayout(editCards(parsed.body, list, index, command));
  }

  function cardControls(list: number, card: NonNullable<typeof selectedCard>) {
    return <div className="flex flex-wrap gap-2 text-sm">
      <button type="button" className="rounded border border-outline-variant px-2 py-1" onClick={() => cardAction(list, card.index, 'visibility')}>{card.hidden ? 'Show card' : 'Hide card'}</button>
      <button type="button" className="rounded border border-outline-variant px-2 py-1" onClick={() => cardAction(list, card.index, 'duplicate')}>Duplicate</button>
      <button type="button" className="rounded border border-outline-variant px-2 py-1 disabled:opacity-40" disabled={!card.up}
        onClick={() => cardAction(list, card.index, 'up')}>Move earlier</button>
      <button type="button" className="rounded border border-outline-variant px-2 py-1 disabled:opacity-40" disabled={!card.down}
        onClick={() => cardAction(list, card.index, 'down')}>Move later</button>
    </div>;
  }

  return <fieldset className="grid min-w-0 gap-3">
    <legend className="text-sm font-semibold">{label}</legend>
    <input type="hidden" name={name} value={parsed?.body ?? initial} />
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(15rem,2fr)_minmax(0,3fr)]">
      <div className="order-2 grid min-w-0 gap-3 lg:order-1">
        <p className="text-sm text-on-surface-variant">Click a card, text, or image in the preview to edit it. Use Page sections to manage the layout.</p>
        {(Object.keys(changes).length > 0 || markup !== initial) && <p role="status" className="text-sm font-semibold text-primary">Unsaved changes</p>}
        {selectedEntry && <p className="rounded-lg bg-primary-fixed p-2 text-sm text-on-primary-fixed">{parsed?.groups[selectedEntry.group]}</p>}
        {allowSections && selectedGroup && selectedCard && <div className="grid gap-2 rounded-xl border border-primary/30 bg-primary-fixed/25 p-3">
          <p className="font-semibold">{selectedCard.title}</p>
          {cardControls(selectedGroup.list, selectedCard)}
        </div>}
        {previousLayout !== undefined && <button type="button" className="justify-self-start text-sm font-semibold text-primary"
          onClick={() => {
            applyLayout(previousLayout);
            setPreviousLayout(undefined);
          }}>Undo last layout change</button>}
        {context?.baseline !== undefined && <div className="flex flex-wrap gap-2" aria-label="Preview version">
          <button type="button" className="rounded border border-outline-variant px-2 py-1 text-sm" aria-pressed={!published} onClick={() => setPublished(false)}>Draft</button>
          <button type="button" className="rounded border border-outline-variant px-2 py-1 text-sm" aria-pressed={published} onClick={() => setPublished(true)}>Published or last saved</button>
        </div>}
        {allowSections && parsed && <details className="rounded-lg border border-outline-variant p-3">
          <summary className="cursor-pointer font-semibold">Page sections</summary>
          <ol className="mt-3 grid gap-3">
            {parsed.sections.map((section, index) => <li key={index} className="grid gap-2 rounded border border-outline-variant/60 p-2">
              <button type="button" className="text-left font-semibold text-primary" onClick={() => {
                setGroup(String(index + 1)); setShowFields(true); setQuery(''); setPublished(false);
                setSelected(parsed.entries.find((entry) => entry.group === index + 1)?.key);
              }}>{section.name}{section.hidden ? ' (hidden)' : ''}</button>
              <div className="flex flex-wrap gap-2 text-xs">
                <button type="button" disabled={!section.up} onClick={() => restructure(index, 'up')} aria-label={`Move ${section.name} up`}>↑ Move up</button>
                <button type="button" disabled={!section.down} onClick={() => restructure(index, 'down')} aria-label={`Move ${section.name} down`}>↓ Move down</button>
                {!section.locked && <>
                  <button type="button" onClick={() => restructure(index, 'duplicate')}>Duplicate</button>
                  <button type="button" onClick={() => restructure(index, 'visibility')}>{section.hidden ? 'Show' : 'Hide'}</button>
                </>}
              </div>
              {parsed.cardGroups.filter((item) => item.section === index + 1).map(({ list, cards }) => <details key={list}
                className="rounded-lg bg-surface-container-low p-2">
                <summary className="cursor-pointer text-sm font-semibold">Manage cards ({cards.length})</summary>
                <ol className="mt-2 grid gap-2">
                  {cards.map((card) => <li key={card.index} className="grid gap-2 rounded-lg bg-surface-container-lowest p-2">
                    <button type="button" className="text-left text-sm font-semibold text-primary" onClick={() => {
                      setPublished(false);
                      if (card.fields[0]) select(card.fields[0].key);
                    }}>{card.title}{card.hidden ? ' (hidden)' : ''}</button>
                    {cardControls(list, card)}
                  </li>)}
                </ol>
                <button type="button" className="mt-2 rounded border border-outline-variant px-2 py-1 text-sm"
                  onClick={() => cardAction(list, -1, 'add')}>Add card</button>
              </details>)}
            </li>)}
          </ol>
          <div className="mt-3 grid gap-2">
            <label className="admin-label">New section
              <select className="field" value={block} onChange={(event) => setBlock(event.target.value as BlockName)}>
                {Object.entries(blockTemplates).map(([value, template]) => <option key={value} value={value}>{template.label}</option>)}
              </select>
            </label>
            <button type="button" className="rounded border border-outline-variant px-2 py-1 text-sm" onClick={() => restructure(group === 'all' ? -1 : Number(group) - 1, block)}>
              Add section
            </button>
          </div>
        </details>}
        {parsed?.entries.find((entry) => entry.image && entry.label === 'Homepage portrait') && (
          <button type="button" className="justify-self-start rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary"
            onClick={() => {
              const portrait = parsed.entries.find((entry) => entry.image && entry.label === 'Homepage portrait');
              if (portrait) { setPublished(false); select(portrait.key); }
            }}>Change homepage portrait</button>
        )}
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
            const change = (value: string) => {
              setPreviousLayout(undefined);
              setChanges((current) => ({ ...current, [entry.key]: value }));
            };
            if (entry.image) return <div key={entry.key} onFocus={() => setSelected(entry.key)}>
              <MediaField label={entry.label} value={entry.value} onChange={change} />
            </div>;
            if (entry.crop) return <label className="admin-label" key={entry.key}>{entry.label}
              <select className="field" value={entry.value} onChange={(event) => change(event.target.value)}>
                {['center','top','bottom','left','right'].map((position) => <option key={position}>{position}</option>)}
              </select>
            </label>;
            return <label htmlFor={`${id}-${entry.key}`} className="admin-label" key={entry.key}>{entry.label}
              <textarea id={`${id}-${entry.key}`} rows={entry.value.length > 110 ? 4 : 2} className="field" value={entry.value}
                onFocus={() => setSelected(entry.key)} onChange={(event) => change(event.target.value)} />
            </label>;
          })}
        </div>
      </div>
      <div className="order-1 lg:contents">
        <Preview html={composePreview(published ? context?.baseline ?? initial : parsed?.preview ?? initial, context)}
          onSelect={published ? undefined : select} selected={published ? undefined : selected} published={context?.published} showingPublished={published} />
      </div>
    </div>
  </fieldset>;
}

export function ExpandableMarkupEditor({ summary, jump, ...props }: Parameters<typeof MarkupEditor>[0] & {
  summary: string; jump?: string;
}) {
  const [activated, setActivated] = useState(false);
  return <details data-study-jump={jump} className="rounded-lg border border-outline-variant p-3"
    onToggle={event => { if (event.currentTarget.open) setActivated(true); }}>
    <summary className="cursor-pointer">{summary}</summary>
    {activated ? <MarkupEditor {...props} /> : <input type="hidden" name={props.name} value={props.initial} />}
  </details>;
}
