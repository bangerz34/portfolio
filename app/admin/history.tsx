import { manageDraft } from './drafts';

export type Draft = { entry_key: string; content: Record<string, unknown>; updated_at: string };
export type Revision = { id: string; entry_key: string; created_at: string };

export function History({ entry, draft, revisions }: { entry: string; draft?: Draft; revisions: Revision[] }) {
  return <details className="rounded-lg border border-outline-variant p-3">
    <summary className="cursor-pointer font-semibold">Draft and version history</summary>
    <div className="mt-3 grid gap-3">
      {draft && <form action={manageDraft} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="entry" value={entry} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" required /> Confirm discarding the saved draft</label>
        <button className="text-sm font-semibold text-error">Discard draft</button>
      </form>}
      {revisions.length ? <ul className="grid gap-2">{revisions.map((revision) => <li key={revision.id}>
        <form action={manageDraft} className="flex flex-wrap items-center justify-between gap-2">
          <input type="hidden" name="entry" value={entry} />
          <input type="hidden" name="revision" value={revision.id} />
          <time className="text-sm" dateTime={revision.created_at}>{new Intl.DateTimeFormat('en-NP', {
            dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kathmandu',
          }).format(new Date(revision.created_at))}</time>
          {draft && <label className="flex items-center gap-2 text-sm"><input type="checkbox" required /> Replace current draft</label>}
          <button className="text-sm font-semibold text-primary">Restore as draft</button>
        </form>
      </li>)}</ul> : <p className="text-sm">Previous versions will appear here after you save a change.</p>}
    </div>
  </details>;
}
