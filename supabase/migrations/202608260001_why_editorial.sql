begin;
create table public.why_administrators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.why_administrators enable row level security;
revoke all on public.why_administrators from anon, authenticated;
grant select on public.why_administrators to authenticated;
create policy "Administrators can read own membership" on public.why_administrators
  for select to authenticated using (user_id = (select auth.uid()));

create table public.why_entries (
  id text primary key,
  kind text not null check (kind in ('category','question','publication')),
  title text not null check (length(trim(title)) > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  category text,
  published boolean not null default false,
  featured boolean not null default false,
  subtitle text,
  cover text,
  author text,
  date date,
  minutes integer check (minutes > 0),
  blocks jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array'),
  "references" jsonb not null default '[]' check (jsonb_typeof("references") = 'array'),
  related text[] not null default '{}',
  ordering integer not null default 0,
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind,slug)
);
alter table public.why_entries enable row level security;
revoke all on public.why_entries from anon, authenticated;
grant select on public.why_entries to anon,authenticated;
grant insert, update, delete on public.why_entries to authenticated;
create policy "Public can read published entries" on public.why_entries
  for select to anon, authenticated using (published);
create policy "Allowlisted admins manage editorial records" on public.why_entries
  for all to authenticated
  using (exists (select 1 from public.why_administrators where user_id = (select auth.uid())))
  with check (exists (select 1 from public.why_administrators where user_id = (select auth.uid())));

insert into public.why_entries (id,kind,title,slug,published,ordering)
values ('category-0','category','Worship','worship',true,0),
('category-1','category','Faith','faith',true,1),
('category-2','category','Aqeedah','aqeedah',true,2),
('category-3','category','Identity','identity',true,3),
('category-4','category','Social Interactions','social-interactions',true,4),
('category-5','category','Lifestyle','lifestyle',true,5),
('category-6','category','Values','values',true,6),
('category-7','category','Contemporary Questions','contemporary-questions',true,7),
('category-8','category','Islamic History','islamic-history',true,8);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('why-covers','why-covers',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy "Allowlisted admins upload editorial covers" on storage.objects
  for insert to authenticated with check (bucket_id = 'why-covers' and
    exists (select 1 from public.why_administrators where user_id = (select auth.uid())));
commit;
