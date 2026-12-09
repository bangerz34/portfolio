'use client';

import { useEffect, useRef, useState } from 'react';
import { saveDraft } from './drafts';

function snapshot(form: HTMLFormElement) {
  const fields = new FormData(form);
  const result: Record<string, string | string[]> = {};
  for (const name of new Set(fields.keys())) {
    if (name.startsWith('$ACTION') || name === 'id' || name === 'key') continue;
    const values = fields.getAll(name).filter((value): value is string => typeof value === 'string');
    if (values.length) result[name] = name === 'category' ? values : values[0];
  }
  if (form.querySelector('[name="category"]') && !fields.has('category')) result.category = [];
  return result;
}

export function DraftStatus({ entry, saved }: { entry: string; saved: boolean }) {
  const marker = useRef<HTMLParagraphElement>(null);
  const [message, setMessage] = useState(saved ? 'Private draft restored' : 'Edits autosave as a private draft');
  useEffect(() => {
    const form = marker.current?.closest('form');
    if (!form) return;
    let baseline: string | undefined;
    let wait = 0;
    let busy: Promise<void> | undefined;
    let submitting = false;
    let disposed = false;
    const save = async () => {
      const data = snapshot(form);
      const serialized = JSON.stringify(data);
      if (serialized === baseline || submitting) return;
      if (baseline === undefined) { baseline = serialized; return; }
      setMessage('Saving private draft…');
      try {
        const saved = await saveDraft(entry, data);
        if (saved) baseline = serialized;
        if (!disposed && !submitting) setMessage(saved ? 'Private draft saved' : 'Draft could not autosave');
      } catch {
        if (!disposed && !submitting) setMessage('Draft could not autosave');
      }
    };
    // React updates hidden fields when a media selection or visual edit changes.
    const schedule = (delay = 700) => {
      if (submitting || disposed) return;
      window.clearTimeout(wait);
      wait = window.setTimeout(() => {
        if (busy) { void busy.then(() => schedule(0)); return; }
        busy = save().finally(() => { busy = undefined; });
      }, delay);
    };
    baseline = JSON.stringify(snapshot(form));
    const changed = () => schedule();
    const saveNow = () => {
      if (JSON.stringify(snapshot(form)) === baseline && !busy) {
        setMessage('All edits are saved');
      } else schedule(0);
    };
    form.addEventListener('save-private-draft', saveNow);
    const observer = new MutationObserver(records => {
      if (records.some(({ target }) => target instanceof HTMLInputElement && target.type === 'hidden' && target.name)) changed();
    });
    observer.observe(form, { subtree: true, attributes: true, attributeFilter: ['value'] });
    const warn = (event: BeforeUnloadEvent) => {
      if (!submitting && JSON.stringify(snapshot(form)) !== baseline) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
    const submit = (event: SubmitEvent) => {
      if (submitting) return;
      submitting = true;
      if (!busy) return;
      event.preventDefault();
      const button = event.submitter;
      void busy.then(() => { if (!disposed) form.requestSubmit(button ?? undefined); });
    };
    form.addEventListener('submit', submit);
    return () => {
      disposed = true;
      window.clearTimeout(wait);
      observer.disconnect();
      form.removeEventListener('save-private-draft', saveNow);
      window.removeEventListener('beforeunload', warn);
      form.removeEventListener('input', changed);
      form.removeEventListener('change', changed);
      form.removeEventListener('submit', submit);
    };
  }, [entry]);
  return <div className="flex flex-wrap items-center gap-3">
    <button type="button" className="rounded-lg border border-outline-variant px-3 py-2" onClick={() =>
      marker.current?.closest('form')?.dispatchEvent(new Event('save-private-draft'))}>Save private draft</button>
    <p ref={marker} role="status" className="text-sm text-on-surface-variant">{message}</p></div>;
}
