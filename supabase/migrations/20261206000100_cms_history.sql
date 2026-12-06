create table public.cms_drafts (
  entry_key text primary key check (length(entry_key) <= 60),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  entry_key text not null,
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index cms_revisions_entry on public.cms_revisions (entry_key, created_at desc);

alter table public.cms_drafts enable row level security;
alter table public.cms_revisions enable row level security;
revoke all on public.cms_drafts, public.cms_revisions from public, anon, authenticated;
grant select, insert, update, delete on public.cms_drafts to authenticated;
grant select on public.cms_revisions to authenticated;
create policy cms_draft_admin on public.cms_drafts for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
create policy cms_revision_admin on public.cms_revisions for select to authenticated
using ((select public.is_admin()));

create function public.cms_record_revision() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare entry text;
begin
  if TG_TABLE_NAME = 'site_pages' then
    entry := 'page:' || old.key;
  else
    entry := 'study:' || old.id;
  end if;
  if TG_OP = 'DELETE' or (to_jsonb(old) - 'updated_at') is distinct from (to_jsonb(new) - 'updated_at') then
    insert into public.cms_revisions (entry_key, content) values (entry, to_jsonb(old));
  end if;
  delete from public.cms_drafts where entry_key = entry;
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.cms_record_revision() from public, anon, authenticated;

create trigger site_page_revision before update on public.site_pages
for each row execute function public.cms_record_revision();
create trigger case_study_revision before update or delete on public.case_studies
for each row execute function public.cms_record_revision();

alter table public.media add column publish_on_use boolean not null default false;
alter table public.site_pages add column media_refs uuid[] not null default '{}';
alter table public.case_studies add column media_refs uuid[] not null default '{}';

create function public.cms_publish_referenced_media() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare refs uuid[];
begin
  if TG_TABLE_NAME = 'site_settings' then
    refs := array[new.resume_id];
  elsif TG_TABLE_NAME = 'case_studies' then
    if new.status <> 'published' then return new; end if;
    refs := new.media_refs;
  else
    refs := new.media_refs;
  end if;
  update public.media set is_public = true, publish_on_use = false
  where id = any(refs) and publish_on_use;
  return new;
end;
$$;
revoke all on function public.cms_publish_referenced_media() from public, anon, authenticated;
create trigger publish_site_media after update on public.site_pages
for each row execute function public.cms_publish_referenced_media();
create trigger publish_study_media after insert or update on public.case_studies
for each row execute function public.cms_publish_referenced_media();
create trigger publish_resume after update on public.site_settings
for each row execute function public.cms_publish_referenced_media();

alter table public.inquiries drop constraint inquiries_category_check;
alter table public.inquiries add constraint inquiries_category_check
  check (category in ('Employment','Consulting','Advisory','General','Employment (part-time only)','Freelance with me'));
