# Editorial setup

1. Review and apply `supabase/migrations/202608260001_why_editorial.sql` in the connected project's SQL Editor or with the Supabase CLI.
2. Create or invite the administrator in Supabase Authentication. There is no public administrator signup screen. If no other project workflow needs public signup, turn it off in Supabase Authentication settings.
3. In the SQL Editor, allowlist the administrator's actual Auth user UUID:

   ```sql
   insert into public.why_administrators (user_id)
   values ('replace-with-the-auth-user-uuid');
   ```

4. Sign in at `/admin/login`. Create a draft, verify it is unavailable from a signed-out browser, then publish it and verify it appears in the archive. Test cover uploads with an allowlisted account. Covers in the dedicated bucket are public assets, so only upload material intended for public release.

The migration seeds category names only. Editorial samples shown before setup are bundled with the frontend and aren't database records. The contact form is a validation preview; it does not send or store messages. No service-role key belongs in the browser.
