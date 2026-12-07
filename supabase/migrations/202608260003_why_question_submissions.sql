begin;
create table public.why_question_submissions (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 10 and 1200),
  submitted_at timestamptz not null default now()
);
alter table public.why_question_submissions enable row level security;
revoke all on public.why_question_submissions from public, anon, authenticated;

create function public.why_submit_question(question_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare cleaned text := regexp_replace(question_text, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if cleaned is null or char_length(cleaned) not between 10 and 1200 then
    raise exception 'Question must contain between 10 and 1200 characters' using errcode = '22023';
  end if;
  insert into public.why_question_submissions(question) values (cleaned);
end;
$$;
revoke all on function public.why_submit_question(text) from public;
grant execute on function public.why_submit_question(text) to anon, authenticated;
commit;
