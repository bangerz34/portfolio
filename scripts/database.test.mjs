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
  const send = () => read("select public.submit_portfolio_inquiry('fixture','Test Name','test@example.test','General','A test message for the inquiry inbox.') as accepted");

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
    for (const path of ['20261205000100_portfolio.sql', '20261205000200_stitch_content.sql']) {
      await db.exec(await readFile(new URL(`../supabase/migrations/${path}`, import.meta.url), 'utf8'));
    }
    await db.query('insert into auth.users values ($1), ($2)', [admin, visitor]);
    await db.query('insert into public.admins values ($1)', [admin]);

    await setRole('anon');
    assert.equal((await read('select * from public.site_pages')).length, 5);
    assert.deepEqual(await read('select slug from public.case_studies'), []);
    await assert.rejects(read('select * from public.inquiries'), { code: '42501' });
    await assert.rejects(send(), { code: '42501' });
    await assert.rejects(read("update public.site_pages set title = 'blocked'"), { code: '42501' });

    await setRole('authenticated', visitor);
    assert.deepEqual(await read('select public.is_admin()'), [{ is_admin: false }]);
    assert.deepEqual(await read('select * from public.inquiries'), []);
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

    await setRole('anon');
    assert.deepEqual(await read('select slug from public.case_studies'), [{ slug: 'kavach-gears' }]);
    assert.deepEqual(await read("select title from public.site_pages where key='home'"), [{ title: 'Updated title' }]);
    assert.deepEqual(await read('select * from public.media'), []);
    assert.deepEqual(await read('select * from storage.objects'), []);

    await setRole('authenticated', admin);
    await read("update public.case_studies set status = 'draft' where slug = 'kavach-gears'");
    await read("update public.media set is_public = true where object_path = 'private-file'");
    await setRole('anon');
    assert.deepEqual(await read('select slug from public.case_studies'), []);
    assert.equal((await read('select * from public.media')).length, 1);
    assert.deepEqual(await read('select * from storage.objects'), []);

    await setRole('service_role');
    for (let index = 0; index < 5; index++) assert.deepEqual(await send(), [{ accepted: true }]);
    assert.deepEqual(await send(), [{ accepted: false }]);
    await setRole('authenticated', admin);
    assert.equal((await read('select * from public.inquiries')).length, 5);
    assert.equal((await read("update public.inquiries set status = 'archived' returning id")).length, 5);
    await setRole('authenticated', visitor);
    assert.deepEqual(await read('select * from public.inquiries'), []);
  } finally {
    await db.close();
  }
});
