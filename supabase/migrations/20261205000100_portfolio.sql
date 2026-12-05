create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table public.site_pages (
  key text primary key check (key in ('home','work','contact','header','footer')),
  title text not null,
  description text not null,
  body text not null
);

create table public.case_studies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title text not null,
  description text not null,
  category text not null default '',
  card text not null default '',
  body text not null default '',
  rank integer not null default 0,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  updated_at timestamptz not null default now()
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  object_path text not null unique,
  filename text not null,
  mime text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  id boolean primary key default true check (id),
  booking_url text not null,
  resume_id uuid references public.media on delete set null
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  email text not null check (length(email) between 3 and 254),
  category text not null check (category in ('Employment','Consulting','Advisory','General')),
  message text not null check (length(message) between 10 and 4000),
  status text not null default 'new' check (status in ('new','read','archived')),
  created_at timestamptz not null default now()
);

create table public.contact_throttle (
  fingerprint text primary key,
  window_start timestamptz not null,
  attempts integer not null
);

alter table public.admins enable row level security;
alter table public.site_pages enable row level security;
alter table public.site_settings enable row level security;
alter table public.case_studies enable row level security;
alter table public.media enable row level security;
alter table public.inquiries enable row level security;
alter table public.contact_throttle enable row level security;

revoke all on public.admins, public.site_pages, public.site_settings, public.case_studies,
  public.media, public.inquiries, public.contact_throttle from public, anon, authenticated;
grant select on public.site_pages, public.site_settings, public.case_studies, public.media to anon, authenticated;
grant update on public.site_pages, public.site_settings to authenticated;
grant insert, update, delete on public.case_studies, public.media to authenticated;
grant select, update, delete on public.inquiries to authenticated;

create policy page_read on public.site_pages for select to anon, authenticated using (true);
create policy page_admin on public.site_pages for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy settings_read on public.site_settings for select to anon, authenticated using (true);
create policy settings_admin on public.site_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy case_published on public.case_studies for select to anon, authenticated using (status = 'published');
create policy case_admin on public.case_studies for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy media_public on public.media for select to anon, authenticated using (is_public);
create policy media_admin on public.media for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy inquiry_admin on public.inquiries for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', false, 4000000, array['image/jpeg','image/png','image/webp','image/gif','application/pdf']);

create policy portfolio_admin on storage.objects for all to authenticated
using (bucket_id = 'portfolio' and (select public.is_admin()))
with check (bucket_id = 'portfolio' and (select public.is_admin()));
create function public.submit_portfolio_inquiry(
  p_fingerprint text, p_name text, p_email text, p_category text, p_message text
) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare current_attempts integer;
begin
  delete from public.contact_throttle where window_start < now() - interval '2 days';
  insert into public.contact_throttle values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do update set
    attempts = case when public.contact_throttle.window_start < now() - interval '15 minutes'
      then 1 else public.contact_throttle.attempts + 1 end,
    window_start = case when public.contact_throttle.window_start < now() - interval '15 minutes'
      then now() else public.contact_throttle.window_start end
  returning attempts into current_attempts;
  if current_attempts > 5 then return false; end if;
  insert into public.inquiries (name,email,category,message) values (p_name,p_email,p_category,p_message);
  return true;
end;
$$;
revoke all on function public.submit_portfolio_inquiry(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_portfolio_inquiry(text,text,text,text,text) to service_role;
