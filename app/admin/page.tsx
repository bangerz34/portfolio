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
import { homePortraitMarkup, homeWorkMarkup, projectCards, workPageMarkup } from '@/lib/portfolio-work';
import { DraftStatus } from './draft-editor';
import { History, type Draft, type Revision } from './history';
import { cardThumbnail, studyFields } from '@/lib/study-fields';
import { canonicalStudySlug } from '@/lib/study-urls';
import { plainPortfolioCopy } from '@/lib/portfolio-copy';
import { launchStudyBody } from '@/lib/launch-studies';
import { plainMarkup } from '@/lib/plain-markup';

const tabs = { site: 'Site content', studies: 'Case studies', media: 'Media', inquiries: 'Inquiries' };
const messages: Record<string, string> = {
  invalid: 'Check the fields and try again.',
  slots: 'Keep the required content markers in the page HTML.',
  duplicate: 'That case study URL is already in use.',
  error: 'The change could not be saved.',
  saved: 'Changes saved.',
  restored: 'Earlier version loaded as a private draft.',
  discarded: 'Private draft discarded.',
  deleted: 'Record deleted.',
  uploaded: 'File uploaded privately. Choose Make public when it is ready.',
  'invalid-file': 'Choose a JPEG, PNG, WebP, GIF or PDF file up to 4 MB.',
};

const str = (value: unknown, fallback: string) => typeof value === 'string' ? value : fallback;

async function historyData(db: Awaited<ReturnType<typeof adminDb>>, keys: string[]) {
  const [drafts, revisions] = await Promise.all([
    db.from('cms_drafts').select().in('entry_key', keys).returns<Draft[]>(),
    db.from('cms_revisions').select('id,entry_key,created_at').in('entry_key', keys)
      .order('created_at', { ascending: false }).limit(100).returns<Revision[]>(),
  ]);
  return { ready: !drafts.error && !revisions.error, drafts: drafts.data ?? [], revisions: revisions.data ?? [] };
}

function StudyEditor({ study, history, opened, published }: {
  study?: Study; history: Awaited<ReturnType<typeof historyData>>; opened: boolean; published: Study[];
}) {
  const entry = `study:${study?.id ?? 'new'}`;
  const draft = history.drafts.find((candidate) => candidate.entry_key === entry);
  const source = draft?.content;
  const originalBody = launchStudyBody(study?.slug ?? '', study?.body ?? '');
  const { legacy, fields } = parseStudyBody(launchStudyBody(study?.slug ?? '', str(source?.body, originalBody)));
  let formFields = fields;
  if (typeof source?.study_fields === 'string') {
    try { formFields = studyFields.parse(JSON.parse(source.study_fields)); } catch { /* Keep the saved version. */ }
  }
  const category = Array.isArray(source?.category) ? source.category : str(source?.category, study?.category ?? '').split(' ');
  return <details className="panel" open={opened || undefined}>
    <summary className="cursor-pointer text-headline-sm">
      {study ? `${study.title} · ${study.status}${draft ? ' · Private edits' : ''}` : 'Create case study'}
    </summary>
    <form action={saveStudy} className="mt-5 grid gap-4">
      <input type="hidden" name="id" value={study?.id ?? ''} />
      {history.ready && <DraftStatus entry={entry} saved={Boolean(draft)} />}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="admin-label">Title<input className="field" name="title" defaultValue={plainPortfolioCopy(str(source?.title, study?.title ?? ''))} required maxLength={180} /></label>
        <label className="admin-label">Page URL name<input className="field" name="slug" defaultValue={canonicalStudySlug(str(source?.slug, study?.slug ?? ''))} placeholder="Generated from title if blank" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} /></label>
        <fieldset data-study-jump="study-categories" className="grid gap-1"><legend className="text-sm font-semibold">Categories</legend>
          {Object.entries({ 'paid-ads': 'Paid Ads', 'seo-aeo': 'SEO / AEO', content: 'Content', automation: 'Automation' }).map(([value, label]) =>
            <label key={value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="category" value={value}
              defaultChecked={category.includes(value)} />{label}</label>)}
        </fieldset>
        <label className="admin-label">Display order<input className="field" name="rank" type="number" defaultValue={str(source?.rank, String(typeof source?.rank === 'number' ? source.rank : study?.rank ?? 0))} required /></label>
      </div>
      <label className="admin-label">Description<textarea className="field" name="description" defaultValue={plainPortfolioCopy(str(source?.description, study?.description ?? ''))} required maxLength={350} /></label>
      <CaseStudyFields card={plainMarkup(str(source?.card, study?.card ?? ''))} detail={plainMarkup(parseStudyBody(originalBody).legacy)}
        otherCategories={published.filter((item) => item.id !== study?.id).flatMap(({ category }) => category.split(' '))}
        validPaths={published.map(({ slug }) => '/work/' + canonicalStudySlug(slug))}
        initial={formFields} currentThumbnail={cardThumbnail(str(source?.card, study?.card ?? ''))} saved={study ? parseStudyBody(study.body).fields : undefined} />
      {legacy && <details data-study-jump="study-detail-editor" className="rounded-lg border border-outline-variant p-3">
        <summary className="cursor-pointer">Original case study sections</summary>
        <MarkupEditor name="body" label="Original case study content" initial={plainMarkup(legacy)} context={{ baseline: plainMarkup(parseStudyBody(originalBody).legacy) }} allowSections />
      </details>}
      {study?.card && <details className="rounded-lg border border-outline-variant p-3">
        <summary className="cursor-pointer">Original Work listing card</summary>
        <MarkupEditor name="card" label="Listing card content and image" initial={plainMarkup(str(source?.card, study.card))} context={{ baseline: plainMarkup(study.card) }} />
      </details>}
      <label className="admin-label">Status<select className="field" name="status" defaultValue={str(source?.status, study?.status ?? 'draft')}>
        <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
      </select></label>
      <button className="btn justify-self-start">Save case study</button>
    </form>
    {history.ready && <History entry={entry} draft={draft} revisions={history.revisions.filter((item) => item.entry_key === entry)} />}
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
    db.from('media').select().or('is_public.eq.true,publish_on_use.eq.true').eq('mime', 'application/pdf').order('filename').returns<Media[]>(),
    db.from('case_studies').select('slug,title,description,card').eq('status', 'published').order('rank').order('slug'),
  ]);
  const config = readResult(settings.data, settings.error);
  const pageList = readResult(pages.data, pages.error);
  const choices = [['home','Home'],['work','Work'],['contact','Contact'],['header','Navigation'],['footer','Footer'],['settings','Booking and résumé']];
  const active = choices.some(([key]) => key === pageKey) ? pageKey : 'home';
  const page = pageList.find(({ key }) => key === active);
  const entry = `page:${page?.key}`;
  const history = page ? await historyData(db, [entry]) : undefined;
  const draft = history?.drafts[0];
  const editable = str(draft?.content.body, page?.body ?? '');
  const pageTemplate = active === 'home' ? (body: string) => homePortraitMarkup(homeWorkMarkup(body)) : active === 'work' ? workPageMarkup : (body: string) => body;
  const editableBody = plainMarkup(pageTemplate(editable));
  const header = pageList.find(({ key }) => key === 'header')?.body;
  const footer = pageList.find(({ key }) => key === 'footer')?.body;
  const home = pageList.find(({ key }) => key === 'home')?.body;
  const position = active === 'header' || active === 'footer' ? active : undefined;
  const cal = bookingUrl(config.booking_url);
  const list = projectCards(readResult(cards.data, cards.error));
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const slots = {
    'case-studies': `<div class="grid gap-space-lg md:grid-cols-12">${list}</div>`,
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
    ) : page && <>
      <form action={savePage} className="panel grid min-w-0 gap-4" key={page.key + createHash('sha256').update(editableBody).digest('hex') + (draft?.updated_at ?? '')}>
        <input type="hidden" name="key" value={page.key} />
        {history?.ready && <DraftStatus entry={entry} saved={Boolean(draft)} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-headline-sm">{choices.find(([key]) => key === active)?.[1]}</h2>
          <button className="btn">Save and publish</button>
        </div>
        <MarkupEditor name="body" label="Edit the page" initial={editableBody} allowSections={!position} context={{
          baseline: plainMarkup(pageTemplate(page.body)),
          header, footer, page: home, position, slots, published: active === 'work' || active === 'contact' ? `/${active}` : '/',
        }} />
        <details className="rounded-lg border border-outline-variant p-3">
          <summary className="cursor-pointer font-semibold">Page title and search description</summary>
          <div className="mt-3 grid gap-3">
            <label className="admin-label">Title<input className="field" name="title" defaultValue={str(draft?.content.title, page.title)} required maxLength={180} /></label>
            <label className="admin-label">SEO description<textarea className="field" name="description" defaultValue={str(draft?.content.description, page.description)} maxLength={350} /></label>
          </div>
        </details>
      </form>
      {history?.ready && <History entry={entry} draft={draft} revisions={history.revisions} />}
    </>}
  </>;
}

async function Studies({ db, studyKey }: { db: Awaited<ReturnType<typeof adminDb>>; studyKey?: string }) {
  const result = await db.from('case_studies').select().order('rank').order('slug').returns<Study[]>();
  const studies = readResult(result.data, result.error);
  const history = await historyData(db, ['study:new', ...studies.map(({ id }) => `study:${id}`)]);
  const version = (key: string) => history.drafts.find((draft) => draft.entry_key === `study:${key}`)?.updated_at ?? '';
  const published = studies.filter(({ status }) => status === 'published');
  return <><StudyEditor published={published} key={`new:${version('new')}`} opened={studyKey === 'new'} history={history} />
    {studies.map((study) => <StudyEditor published={published} key={study.id + version(study.id)} study={study} history={history} opened={studyKey === study.id} />)}</>;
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

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; status?: string; page?: string; study?: string }> }) {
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
        <Panel db={db} pageKey={query.page} studyKey={query.study} />
      </main>
    </div>
  </>;
}
