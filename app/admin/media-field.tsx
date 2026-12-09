'use client';

import { useId, useRef, useState, type ChangeEvent } from 'react';
import { listMediaForField, uploadInlineMedia } from './actions';

export function MediaField({ label, value, onChange, pdf = false, crop }: {
  label: string; value: string; onChange: (value: string) => void; pdf?: boolean; crop?: 'center' | 'top' | 'bottom' | 'left' | 'right';
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [libraryError, setLibraryError] = useState('');
  const [files, setFiles] = useState<Awaited<ReturnType<typeof listMediaForField>>>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  async function pick() {
    dialog.current?.showModal();
    setLoading(true);
    setLibraryError('');
    try { setFiles(await listMediaForField(pdf)); }
    catch { setLibraryError('Could not load media. Close this window and try again.'); }
    finally { setLoading(false); }
  }
  const preview = !pdf && (/^\/media\/[a-f0-9-]+$/i.test(value) || value.startsWith('https://') || value.startsWith('/images/'));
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
        setStatus('Uploaded to the private library. Publish the content to make it visible to visitors.');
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
      <img src={value} alt="" className={crop ? "aspect-video w-full rounded object-contain" : "max-h-40 w-full rounded object-contain"} style={crop ? { objectPosition: crop } : undefined} />
    )}
    <div className="flex flex-wrap items-center gap-3">
      <label htmlFor={id} className="cursor-pointer rounded border border-outline-variant px-3 py-1 text-sm">
        {busy ? 'Uploading…' : value ? 'Upload replacement' : pdf ? 'Upload PDF' : 'Upload image'}
      </label>
      <input id={id} type="file" className="sr-only" disabled={busy} onChange={upload}
        accept={pdf ? 'application/pdf' : 'image/jpeg,image/png,image/webp,image/gif'} />
      <button type="button" className="rounded border border-outline-variant px-3 py-1 text-sm" onClick={pick}>Choose from Media</button>
      {value && <button type="button" onClick={() => onChange('')} className="text-sm text-error">Remove from this item</button>}
    </div>
    <p className="text-xs text-on-surface-variant">New uploads stay private until you publish content using them.</p>
    {status && <p role="status" className="text-sm">{status}</p>}
    <dialog ref={dialog} aria-label={`Choose media for ${label}`} className="panel max-h-[80vh] w-[min(44rem,92vw)] overflow-auto backdrop:bg-black/50">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-headline-sm">Choose from Media</h3>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <label className="admin-label">Search filenames <input className="field" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {libraryError ? <p role="alert">{libraryError}</p> : loading ? <p role="status">Loading media…</p> : <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {files.filter((asset) => asset.filename.toLowerCase().includes(query.toLowerCase())).map((asset) => (
          <button key={asset.id} type="button" className="grid gap-2 rounded-lg border border-outline-variant p-2 text-left"
            onClick={() => { onChange(`/media/${asset.id}`); dialog.current?.close(); setStatus('Selected. Save to apply it here.'); }}>
            {!pdf && (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" src={`/media/${asset.id}`} loading="lazy" className="h-24 w-full rounded bg-surface-container-low object-contain" />
            )}
            <span className="break-all text-sm">{asset.filename}</span>
          </button>
        ))}
        {!files.length && <p>No files of this type are available for reuse.</p>}
      </div>}
    </dialog>
  </div>;
}
