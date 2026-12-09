import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

test('portfolio migrations enforce publishing, admin permissions, private media and contact limits', async () => {
  const db = new PGlite();
  const admin = '10000000-0000-4000-8000-000000000001';
  const visitor = '10000000-0000-4000-8000-000000000002';
  const read = async (sql) => (await db.query(sql)).rows;
  const setRole = async (role, user = '') => {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
    await db.exec(`set role ${role}`);
  };
  const send = () => read("select public.submit_portfolio_inquiry('fixture','Test Name','test@example.test','Freelance with me','A test message for the inquiry inbox.') as accepted");

  try {
    // Stand-ins for Supabase-managed schemas. Application tables and policies use the actual migrations.
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create schema storage;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth, storage to anon, authenticated, service_role;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
      create table storage.objects (bucket_id text, name text);
      alter table storage.objects enable row level security;
      grant select, insert, delete, update on storage.objects to anon, authenticated, service_role;
    `);
    for (const path of ['20261205000100_portfolio.sql', '20261205000200_stitch_content.sql', '20261206000100_cms_history.sql']) {
      await db.exec(await readFile(new URL(`../supabase/migrations/${path}`, import.meta.url), 'utf8'));
    }
    await db.query('insert into auth.users values ($1), ($2)', [admin, visitor]);
    await db.query('insert into public.admins values ($1)', [admin]);

    await setRole('anon');
    assert.equal((await read('select * from public.site_pages')).length, 5);
    assert.deepEqual(await read('select slug from public.case_studies'), []);
    await assert.rejects(read('select * from public.cms_drafts'), { code: '42501' });
    await assert.rejects(read('select * from public.cms_revisions'), { code: '42501' });
    await assert.rejects(read('select * from public.inquiries'), { code: '42501' });
    await assert.rejects(send(), { code: '42501' });
    await assert.rejects(read("update public.site_pages set title = 'blocked'"), { code: '42501' });

    await setRole('authenticated', visitor);
    assert.deepEqual(await read('select public.is_admin()'), [{ is_admin: false }]);
    assert.deepEqual(await read('select * from public.inquiries'), []);
    assert.deepEqual(await read('select * from public.cms_drafts'), []);
    await assert.rejects(read("insert into public.cms_drafts values ('page:home','{}', now())"), { code: '42501' });
    assert.deepEqual(await read("update public.site_pages set title = 'blocked' returning key"), []);
    await assert.rejects(read("insert into storage.objects values ('portfolio','file')"), { code: '42501' });
    await assert.rejects(read("insert into public.case_studies (slug,title,description) values ('blocked','blocked','blocked')"), { code: '42501' });

    await setRole('authenticated', admin);
    assert.deepEqual(await read('select public.is_admin()'), [{ is_admin: true }]);
    assert.equal((await read('select slug from public.case_studies')).length, 6);
    assert.equal((await read("update public.site_pages set title = 'Updated title' where key = 'home' returning key")).length, 1);
    await read("update public.case_studies set status = 'published' where slug = 'kavach-gears'");
    await read("insert into storage.objects values ('portfolio','private-file')");
    await read("insert into public.media (object_path,filename,mime) values ('private-file','file.pdf','application/pdf')");

    await read(`insert into public.cms_drafts values ('page:home', '{"title":"private edit"}', now())`);
    assert.equal((await read("select count(*)::int as n from public.cms_revisions where entry_key='page:home'"))[0].n, 1);
    await setRole('anon');
    assert.deepEqual(await read("select title from public.site_pages where key='home'"), [{ title: 'Updated title' }]);
    await setRole('authenticated', admin);
    const [draft] = await read("select content from public.cms_drafts where entry_key='page:home'");
    assert.equal(draft.content.title, 'private edit');
    const fileId = (await read("insert into public.media (object_path,filename,mime,publish_on_use) values ('inline','inline.png','image/png',true) returning id"))[0].id;
    await read(`update public.case_studies set media_refs = array['${fileId}'::uuid] where slug='aadhar-education'`);
    assert.equal((await read("select is_public from public.media where object_path='inline'"))[0].is_public, false);
    await db.query("update public.site_pages set title=$1, media_refs=array[$2::uuid] where key='home'", [draft.content.title, fileId]);
    assert.deepEqual(await read("select entry_key from public.cms_drafts where entry_key='page:home'"), []);
    assert.equal((await read("select is_public from public.media where object_path='inline'"))[0].is_public, true);

    await setRole('anon');
    assert.deepEqual(await read('select slug from public.case_studies'), [{ slug: 'kavach-gears' }]);
    assert.deepEqual(await read("select title from public.site_pages where key='home'"), [{ title: 'private edit' }]);
    assert.deepEqual(await read("select * from public.media where object_path = 'private-file'"), []);
    assert.deepEqual(await read('select * from storage.objects'), []);

    await setRole('authenticated', admin);
    await read("update public.case_studies set status = 'draft' where slug = 'kavach-gears'");
    await read("update public.media set is_public = true where object_path = 'private-file'");
    await setRole('anon');
    assert.deepEqual(await read('select slug from public.case_studies'), []);
    assert.equal((await read("select * from public.media where object_path = 'private-file'")).length, 1);
    assert.deepEqual(await read('select * from storage.objects'), []);

    await setRole('service_role');
    for (let index = 0; index < 5; index++) assert.deepEqual(await send(), [{ accepted: true }]);
    assert.deepEqual(await send(), [{ accepted: false }]);
    await setRole('authenticated', admin);
    assert.equal((await read('select * from public.inquiries')).length, 5);
    assert.equal((await read("update public.inquiries set status = 'archived' returning id")).length, 5);
    await setRole('authenticated', visitor);
    assert.deepEqual(await read('select * from public.inquiries'), []);

    await db.exec('reset role');
    const [original] = await read("select id from public.case_studies where slug = 'kavach-gears'");
    await db.query('insert into public.cms_drafts (entry_key, content) values ($1, $2)', [
      `study:${original.id}`, { title: 'Unpublished notes' },
    ]);
    await db.exec(await readFile(new URL('../supabase/migrations/20261208000100_case_study_updates.sql', import.meta.url), 'utf8'));
    assert.deepEqual(await read("select content from public.cms_drafts where entry_key like 'study:%'"), [{ content: { title: 'Unpublished notes' } }]);

    await setRole('anon');
    const projects = await read('select id, slug, category, card, body from public.case_studies order by rank');
    assert.equal(projects.length, 6);
    assert.deepEqual(projects.map(({ category }) => category), ['paid-ads', 'seo-aeo', 'paid-ads', 'paid-ads', 'content', 'automation']);
    assert.equal(projects[0].id, original.id);
    assert.equal(projects[0].slug, 'kavach-gears-paid-ads');
    assert.match(projects[0].card, /background-image/);
    assert.match(projects[0].body, /not isolated direct ad ROAS/);
    assert.match(projects[3].body, /NPR 499\.20/);
    assert.doesNotMatch(projects.map(({ card, body }) => card + body).join(''), /—/);
  } finally {
    await db.close();
  }
});
