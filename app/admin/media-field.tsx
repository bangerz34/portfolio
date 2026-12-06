'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { uploadInlineMedia } from './actions';

export function MediaField({ label, value, onChange, pdf = false }: {
  label: string; value: string; onChange: (value: string) => void; pdf?: boolean;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const preview = !pdf && (/^\/media\/[a-f0-9-]+$/i.test(value) || value.startsWith('https://'));
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 4_000_000 || (pdf ? file.type !== 'application/pdf' : !file.type.startsWith('image/'))) {
      setStatus(pdf ? 'Choose a PDF up to 4 MB.' : 'Choose an image up to 4 MB.');
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      const data = new FormData();
      data.set('file', file);
      const result = await uploadInlineMedia(data);
      if (result.url) {
        onChange(result.url);
        setStatus('Uploaded and selected. Save to apply it here.');
      } else setStatus(result.error ?? 'Upload failed.');
    } catch {
      setStatus('Upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="grid gap-2 rounded-lg border border-dashed border-outline-variant p-3">
    <p className="text-sm font-semibold">{label}</p>
    {preview && (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={value} alt="" className="max-h-40 w-full rounded object-contain" />
    )}
    <div className="flex flex-wrap items-center gap-3">
      <label htmlFor={id} className="cursor-pointer rounded border border-outline-variant px-3 py-1 text-sm">
        {busy ? 'Uploading…' : value ? 'Upload replacement' : pdf ? 'Upload PDF' : 'Upload image'}
      </label>
      <input id={id} type="file" className="sr-only" disabled={busy} onChange={upload}
        accept={pdf ? 'application/pdf' : 'image/jpeg,image/png,image/webp,image/gif'} />
      {value && <button type="button" onClick={() => onChange('')} className="text-sm text-error">Remove from this item</button>}
    </div>
    <p className="text-xs text-on-surface-variant">Uploads here have a public file URL. Use Media → Upload privately for files still under review.</p>
    {status && <p role="status" className="text-sm">{status}</p>}
  </div>;
}
