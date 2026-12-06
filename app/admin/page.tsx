import { createHash } from 'node:crypto';
import Link from 'next/link';
import { adminDb } from '@/lib/supabase';
import { readResult, type Inquiry, type Media, type Settings, type SitePage, type Study } from '@/lib/content';
import { changeInquiry, changeMediaVisibility, deleteStudy, savePage, saveSettings, saveStudy, signOut, uploadMedia } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Portfolio CMS', robots: { index: false, follow: false } };

import { MarkupEditor } from './markup-editor';
import { CaseStudyFields, ResumeField } from './study-editor';
import { parseStudyBody } from '@/lib/study-fields';
import { bookingUrl } from '@/lib/content';
import { whatsappUrl } from '@/lib/whatsapp';

const tabs = { site: 'Site content', studies: 'Case studies', media: 'Media', inquiries: 'Inquiries' };
const messages: Record<string, string> = {
  invalid: 'Check the fields and try again.',
  slots: 'Keep the required content markers in the page HTML.',
  duplicate: 'That case study URL is already in use.',
  error: 'The change could not be saved.',
  saved: 'Changes saved.',
  deleted: 'Record deleted.',
  uploaded: 'File uploaded privately. Choose Make public when it is ready.',
  'invalid-file': 'Choose a JPEG, PNG, WebP, GIF or PDF file up to 4 MB.',
};

function StudyEditor({ study }: { study?: Study }) {
  const { legacy, fields } = parseStudyBody(study?.body ?? '');
  return <details className="panel">
    <summary className="cursor-pointer text-headline-sm">
      {study ? `${study.title} · ${study.status}` : 'Create case study'}
    </summary>
    <form action={saveStudy} className="mt-5 grid gap-4">
      <input type="hidden" name="id" value={study?.id ?? ''} />
      <div className="grid gap-4 md:grid-cols-2">
        <label className="admin-label">Title<input className="field" name="title" defaultValue={study?.title} required maxLength={180} /></label>
        <label className="admin-label">URL slug<input className="field" name="slug" defaultValue={study?.slug} placeholder="Generated from title if blank" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} /></label>
        <fieldset className="grid gap-1"><legend className="text-sm font-semibold">Categories</legend>
          {Object.entries({ 'paid-ads': 'Paid Ads', 'seo-aeo': 'SEO / AEO', content: 'Content', automation: 'Automation' }).map(([value, label]) =>
            <label key={value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="category" value={value}
              defaultChecked={study?.category.split(' ').includes(value)} />{label}</label>)}
        </fieldset>
        <label className="admin-label">Display order<input className="field" name="rank" type="number" defaultValue={study?.rank ?? 0} required /></label>
      </div>
      <label className="admin-label">Description<textarea className="field" name="description" defaultValue={study?.description} required maxLength={350} /></label>
      <CaseStudyFields initial={fields} />
      {legacy && <details className="rounded-lg border border-outline-variant p-3">
        <summary className="cursor-pointer">Original case study sections</summary>
        <MarkupEditor name="body" label="Original case study content" initial={legacy} />
      </details>}
      {study?.card && <details className="rounded-lg border border-outline-variant p-3">
        <summary className="cursor-pointer">Original Work listing card</summary>
        <MarkupEditor name="card" label="Listing card content and image" initial={study.card} />
      </details>}
      <label className="admin-label">Status<select className="field" name="status" defaultValue={study?.status ?? 'draft'}>
        <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
      </select></label>
      <button className="btn justify-self-start">Save case study</button>
    </form>
    {study && <form action={deleteStudy} className="mt-5 flex flex-wrap items-center gap-3 border-t border-outline-variant pt-4">
      <input type="hidden" name="id" value={study.id} />
      <label className="flex items-center gap-2"><input name="confirm" value="yes" type="checkbox" required /> Confirm permanent deletion</label>
      <button className="rounded border border-error px-3 py-1 text-error">Delete case study</button>
    </form>}
  </details>;
}

async function SiteEditor({ db, pageKey }: { db: Awaited<ReturnType<typeof adminDb>>; pageKey?: string }) {
  const [pages, settings, pdfs, cards] = await Promise.all([
    db.from('site_pages').select().order('key').returns<SitePage[]>(),
    db.from('site_settings').select().single<Settings>(),
    db.from('media').select().eq('is_public', true).eq('mime', 'application/pdf').order('filename').returns<Media[]>(),
    db.from('case_studies').select('card').eq('status', 'published').order('rank'),
  ]);
  const config = readResult(settings.data, settings.error);
  const pageList = readResult(pages.data, pages.error);
  const choices = [['home','Home'],['work','Work'],['contact','Contact'],['header','Navigation'],['footer','Footer'],['settings','Booking and résumé']];
  const active = choices.some(([key]) => key === pageKey) ? pageKey : 'home';
  const page = pageList.find(({ key }) => key === active);
  const header = pageList.find(({ key }) => key === 'header')?.body;
  const footer = pageList.find(({ key }) => key === 'footer')?.body;
  const home = pageList.find(({ key }) => key === 'home')?.body;
  const position = active === 'header' || active === 'footer' ? active : undefined;
  const cal = bookingUrl(config.booking_url);
  const list = readResult(cards.data, cards.error).map(({ card }) => card).filter(Boolean);
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const slots = {
    'case-studies': list.length ? `<div class="grid gap-space-lg md:grid-cols-12">${list.join('')}</div>` :
      '<p>No case studies are published in this view.</p>',
    booking: `<div class="flex flex-wrap gap-3">${cal ? `<a class="btn" href="${escape(cal)}">See availability on Cal.com</a>` : ''}
      <a class="btn" href="${whatsappUrl}">Chat on WhatsApp</a></div>`,
    inquiry: '<div class="grid gap-3"><p>Full name · Email</p><p>Inquiry type · Message</p><span class="btn">Send inquiry</span></div>',
  };
  return <>
    <nav aria-label="Pages to edit" className="flex flex-wrap gap-2">
      {choices.map(([key,label]) => <Link key={key} href={`/admin?tab=site&page=${key}`}
        aria-current={active === key ? 'page' : undefined}
        className={`rounded-lg border border-outline-variant px-3 py-2 text-sm ${active === key ? 'bg-primary-fixed font-semibold text-on-primary-fixed' : 'bg-surface-container-lowest'}`}>
        {label}
      </Link>)}
    </nav>
    {active === 'settings' ? (
      <form action={saveSettings} className="panel grid gap-4">
        <h2 className="text-headline-sm">Booking and résumé</h2>
        <label className="admin-label">Cal.com booking URL<input className="field" name="booking_url" type="url" defaultValue={config.booking_url} required /></label>
        <ResumeField current={config.resume_id ?? ''} choices={readResult(pdfs.data, pdfs.error)} />
        <button className="btn justify-self-start">Save settings</button>
      </form>
    ) : page && (
      <form action={savePage} className="panel grid min-w-0 gap-4" key={page.key + createHash('sha256').update(page.body).digest('hex')}>
        <input type="hidden" name="key" value={page.key} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-headline-sm">{choices.find(([key]) => key === active)?.[1]}</h2>
          <button className="btn">Save and publish</button>
        </div>
        <MarkupEditor name="body" label="Edit the page" initial={page.body} context={{
          header, footer, page: home, position, slots, published: active === 'work' || active === 'contact' ? `/${active}` : '/',
        }} />
        <details className="rounded-lg border border-outline-variant p-3">
          <summary className="cursor-pointer font-semibold">Page title and search description</summary>
          <div className="mt-3 grid gap-3">
            <label className="admin-label">Title<input className="field" name="title" defaultValue={page.title} required maxLength={180} /></label>
            <label className="admin-label">SEO description<textarea className="field" name="description" defaultValue={page.description} maxLength={350} /></label>
          </div>
        </details>
      </form>
    )}
  </>;
}

async function Studies({ db }: { db: Awaited<ReturnType<typeof adminDb>> }) {
  const result = await db.from('case_studies').select().order('rank').order('slug').returns<Study[]>();
  return <><StudyEditor />{readResult(result.data, result.error).map((study) => <StudyEditor key={study.id} study={study} />)}</>;
}

async function MediaLibrary({ db }: { db: Awaited<ReturnType<typeof adminDb>> }) {
  const result = await db.from('media').select().order('created_at', { ascending: false }).returns<Media[]>();
  return <>
    <form action={uploadMedia} className="panel flex flex-wrap items-end gap-4">
      <label className="admin-label">Image or PDF, up to 4 MB
        <input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" required />
      </label>
      <button className="btn">Upload privately</button>
    </form>
    {readResult(result.data, result.error).map((file) => <div key={file.id} className="panel grid gap-3">
      <div className="font-semibold">{file.filename} · {file.is_public ? 'Public' : 'Private'}</div>
      {file.is_public && <div><Link className="text-primary underline" href={`/media/${file.id}`}>Open file</Link>
        <p className="break-all text-sm">Public URL <code>/media/{file.id}</code></p></div>}
      <form action={changeMediaVisibility}>
        <input type="hidden" name="id" value={file.id} />
        <button className="btn" name="visibility" value={file.is_public ? 'private' : 'public'}>{file.is_public ? 'Make private' : 'Make public'}</button>
      </form>
    </div>)}
  </>;
}

async function Inquiries({ db }: { db: Awaited<ReturnType<typeof adminDb>> }) {
  const result = await db.from('inquiries').select().order('created_at', { ascending: false }).returns<Inquiry[]>();
  const items = readResult(result.data, result.error);
  if (!items.length) return <p className="panel">No inquiries yet.</p>;
  return items.map((item) => <article className="panel" key={item.id}>
    <h2 className="text-headline-sm">{item.name}</h2>
    <p>{item.category} · {item.status} · <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString('en-GB', { timeZone: 'Asia/Kathmandu' })}</time></p>
    <a className="text-primary underline" href={`mailto:${encodeURIComponent(item.email)}`}>{item.email}</a>
    <p className="my-4 whitespace-pre-wrap break-words">{item.message}</p>
    <form action={changeInquiry} className="flex flex-wrap items-end gap-4">
      <input name="id" type="hidden" value={item.id} />
      <label className="admin-label">Action<select className="field" name="status" defaultValue={item.status}>
        <option value="new">Mark new</option><option value="read">Mark read</option><option value="archived">Archive</option><option value="delete">Delete permanently</option>
      </select></label>
      <label className="flex items-center gap-2"><input name="confirm" value="yes" type="checkbox" /> Confirm if deleting</label>
      <button className="btn">Apply</button>
    </form>
  </article>);
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; status?: string; page?: string }> }) {
  const db = await adminDb();
  const query = await searchParams;
  const tab = Object.keys(tabs).find((key) => key === query.tab) as keyof typeof tabs | undefined ?? 'site';
  const message = query.status && Object.hasOwn(messages, query.status) ? messages[query.status] : '';
  const Panel = { site: SiteEditor, studies: Studies, media: MediaLibrary, inquiries: Inquiries }[tab];

  return <>
    <header className="sticky top-0 z-10 border-b border-outline-variant/60 bg-surface/95">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-4">
        <h1 className="text-headline-sm">SG. Portfolio CMS</h1>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-primary">View website</Link>
          <form action={signOut}><button className="btn">Sign out</button></form>
        </div>
      </div>
    </header>
    <div className="mx-auto grid max-w-[1600px] gap-6 px-5 py-7 md:grid-cols-[155px_minmax(0,1fr)]">
      <nav className="flex flex-wrap content-start gap-2 md:flex-col" aria-label="CMS">
        {Object.entries(tabs).map(([key, label]) => <Link key={key} href={`/admin?tab=${key}`} aria-current={key === tab ? 'page' : undefined}
          className={`rounded-lg px-3 py-2 ${key === tab ? 'bg-primary-fixed text-on-primary-fixed' : 'hover:bg-surface-container'}`}>{label}</Link>)}
      </nav>
      <main className="grid gap-4">
        <h2 className="text-headline-md">{tabs[tab]}</h2>
        {message && <p role="status" className="rounded-lg bg-surface-container-high p-3">{message}</p>}
        <Panel db={db} pageKey={query.page} />
      </main>
    </div>
  </>;
}
