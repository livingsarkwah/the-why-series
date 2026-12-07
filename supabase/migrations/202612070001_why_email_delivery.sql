begin;

alter table public.why_newsletter_subscribers
  add column unsubscribe_token uuid not null default gen_random_uuid(),
  add column unsubscribed_at timestamptz;

create unique index why_newsletter_subscribers_unsubscribe_token_key
  on public.why_newsletter_subscribers (unsubscribe_token);

create or replace function public.why_subscribe_newsletter(subscriber_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare normalized text := lower(trim(subscriber_email));
begin
  if normalized is null or char_length(normalized) > 254
     or normalized !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid email address' using errcode = '22023';
  end if;

  insert into public.why_newsletter_subscribers(email)
  values (normalized)
  on conflict (email) do update
    set subscribed_at = now(),
        unsubscribe_token = gen_random_uuid(),
        unsubscribed_at = null;
end;
$$;

create or replace function public.why_unsubscribe_newsletter(p_token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.why_newsletter_subscribers
  set unsubscribed_at = coalesce(unsubscribed_at, now())
  where unsubscribe_token = p_token;
end;
$$;

revoke all on function public.why_unsubscribe_newsletter(uuid) from public;
grant execute on function public.why_unsubscribe_newsletter(uuid) to anon, authenticated;

create table public.why_publication_announcements (
  publication_id text primary key references public.why_entries(id) on delete cascade,
  publication_title text not null,
  publication_slug text not null,
  publication_summary text,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed')),
  sent_count integer not null default 0 check (sent_count >= 0),
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.why_publication_announcements enable row level security;
revoke all on public.why_publication_announcements from public, anon, authenticated;
grant select, insert, update on public.why_publication_announcements to service_role;

insert into public.why_publication_announcements (
  publication_id,
  publication_title,
  publication_slug,
  publication_summary,
  status
)
select id, title, slug, coalesce(subtitle, description), 'sent'
from public.why_entries
where kind = 'publication' and published;

create function public.why_claim_publication_announcement(
  p_publication_id text,
  p_title text,
  p_slug text,
  p_summary text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare claimed boolean := false;
begin
  insert into public.why_publication_announcements (
    publication_id,
    publication_title,
    publication_slug,
    publication_summary,
    status
  )
  values (p_publication_id, p_title, p_slug, p_summary, 'pending')
  on conflict (publication_id) do nothing;

  update public.why_publication_announcements
  set status = 'sending',
      error_message = null,
      updated_at = now()
  where publication_id = p_publication_id
    and (
      status in ('pending', 'failed')
      or (status = 'sending' and updated_at < now() - interval '15 minutes')
    )
  returning true into claimed;

  return coalesce(claimed, false);
end;
$$;

create function public.why_finish_publication_announcement(
  p_publication_id text,
  p_succeeded boolean,
  p_sent_count integer,
  p_error_message text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.why_publication_announcements
  set status = case when p_succeeded then 'sent' else 'failed' end,
      sent_count = greatest(p_sent_count, 0),
      error_message = case when p_succeeded then null else left(p_error_message, 1000) end,
      updated_at = now()
  where publication_id = p_publication_id;
end;
$$;

revoke all on function public.why_claim_publication_announcement(text, text, text, text) from public;
revoke all on function public.why_finish_publication_announcement(text, boolean, integer, text) from public;
grant execute on function public.why_claim_publication_announcement(text, text, text, text) to service_role;
grant execute on function public.why_finish_publication_announcement(text, boolean, integer, text) to service_role;

commit;
