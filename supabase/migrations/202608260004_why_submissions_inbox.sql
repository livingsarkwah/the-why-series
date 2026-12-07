begin;
grant select on public.why_question_submissions to authenticated;
create policy "Allowlisted administrators can read question submissions"
on public.why_question_submissions for select to authenticated
using (exists (
  select 1 from public.why_administrators
  where user_id = (select auth.uid())
));
commit;
