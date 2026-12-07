begin;
create table public.why_newsletter_subscribers (
  email text primary key,
  subscribed_at timestamptz not null default now(),
  check (char_length(email) between 3 and 254)
);
alter table public.why_newsletter_subscribers enable row level security;
revoke all on public.why_newsletter_subscribers from public, anon, authenticated;

create function public.why_subscribe_newsletter(subscriber_email text)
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
  insert into public.why_newsletter_subscribers(email) values(normalized)
  on conflict (email) do nothing;
end;
$$;
revoke all on function public.why_subscribe_newsletter(text) from public;
grant execute on function public.why_subscribe_newsletter(text) to anon, authenticated;
commit;
