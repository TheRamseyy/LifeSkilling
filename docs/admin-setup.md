# Admin panel, suggestions and collaborators

Three parts:

- **Suggest or report** (Data menu): anyone signed in with Discord can send an idea, a problem or a data source
  to check our numbers against. They see their own submissions and what happened to them.
- **Admin panel** (shows in the menu only for admins): every submission, with status and notes, and the live
  status of GitHub, Supabase and Discord. You (owner) can change status, mark items public and add notes;
  collaborators (Noxie, Giz) can read everything but not change it.
- **Code changes** go through GitHub pull requests that only you can approve (section 3).

Who is an admin is checked inside Supabase, not just hidden on the page: someone not on the list gets nothing
even if they find the link.

## 1. Run the SQL (once)

Supabase > **SQL Editor** > **New query**, paste all of this, click **Run**:

```sql
-- Admins: who can open the admin panel. 'owner' can change things, 'collab' can read.
create table public.admins (
  discord_id text primary key,
  name text not null,
  role text not null check (role in ('owner', 'collab'))
);
alter table public.admins enable row level security;
-- no rules on purpose: the website cannot read or change this table; you edit it in Supabase only

-- the signed-in person's role, or null. The Discord id comes from Supabase's own sign-in records
-- (auth.identities), which people cannot edit themselves.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select a.role from public.admins a
  join auth.identities i on i.provider = 'discord' and i.provider_id = a.discord_id
  where i.user_id = auth.uid()
  limit 1
$$;
revoke all on function public.my_role() from public;
grant execute on function public.my_role() to anon, authenticated;

-- Ideas, problems and data sources
create table public.submissions (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('idea', 'problem', 'source')),
  title text not null check (char_length(title) between 3 and 120),
  body text not null default '' check (char_length(body) <= 4000),
  links text[] not null default '{}' check (cardinality(links) <= 10),
  page text check (char_length(page) <= 200),
  status text not null default 'new' check (status in ('new', 'accepted', 'in_progress', 'done', 'rejected')),
  public boolean not null default false,
  admin_note text check (char_length(admin_note) <= 2000),
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.submissions enable row level security;

-- new submissions: who sent it is filled in here (not trusted from the page), status starts as new,
-- and each person can send at most one a minute
create or replace function public.submissions_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.submissions s
             where s.author_id = auth.uid() and s.created_at > now() - interval '1 minute') then
    raise exception 'Please wait a minute before sending another.';
  end if;
  new.author_id := auth.uid();
  new.author_name := (select coalesce(u.raw_user_meta_data -> 'custom_claims' ->> 'global_name',
                                      u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', 'Someone')
                      from auth.users u where u.id = auth.uid());
  new.status := 'new';
  new.public := false;
  new.admin_note := null;
  new.created_at := now();
  new.updated_at := now();
  return new;
end $$;
create trigger submissions_before_insert before insert on public.submissions
  for each row execute function public.submissions_before_insert();

-- changes (owner only, see the rules below) can only touch status, public and the note
create or replace function public.submissions_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.kind := old.kind; new.title := old.title; new.body := old.body; new.links := old.links;
  new.page := old.page; new.author_id := old.author_id; new.author_name := old.author_name;
  new.created_at := old.created_at; new.updated_at := now();
  return new;
end $$;
create trigger submissions_before_update before update on public.submissions
  for each row execute function public.submissions_before_update();

create policy "signed-in people send" on public.submissions
  for insert to authenticated with check (true);
create policy "see your own, admins see all, anyone sees public items" on public.submissions
  for select using (author_id = auth.uid() or public or public.my_role() is not null);
create policy "owner changes" on public.submissions
  for update to authenticated using (public.my_role() = 'owner') with check (public.my_role() = 'owner');
create policy "owner deletes" on public.submissions
  for delete to authenticated using (public.my_role() = 'owner');
grant select on public.submissions to anon;
grant select, insert, update, delete on public.submissions to authenticated;
```

## 2. Add yourself, Noxie and Giz as admins

Get each person's **Discord user ID**: in Discord, **User Settings > Advanced > Developer Mode** on, then
right-click the person (or yourself) and **Copy User ID**. It is a long number.

Run this in the SQL editor with the real numbers:

```sql
insert into public.admins (discord_id, name, role) values
  ('YOUR_DISCORD_ID', 'Ramsey', 'owner'),
  ('NOXIE_DISCORD_ID', 'Noxie', 'collab'),
  ('GIZ_DISCORD_ID', 'Giz', 'collab');
```

To remove someone later: `delete from public.admins where name = 'Giz';`

Then sign out and back in on the site: **Admin panel** appears in the menu.

## 3. Let Noxie and Giz propose code changes (you approve)

They need GitHub accounts.

1. On GitHub, open the repo > **Settings > Collaborators** > **Add people**, invite each by GitHub username.
   They accept from their email.
2. **Settings > Rules > Rulesets > New ruleset > New branch ruleset**:
   - Name: `protect main`, Enforcement status: **Active**.
   - Target branches: **Add target > Include default branch**.
   - Tick **Restrict deletions**, **Block force pushes**, and **Require a pull request before merging** with
     **Required approvals: 1**.
   - Under **Bypass list**, add **Repository admin** (that is you), so your own pushes still work.
   - **Create**.

Now Noxie and Giz can push to their own branches and open a pull request. GitHub shows every file changed and
the lines added and removed. Nothing goes live until you click **Approve** and **Merge**.

## 4. How Noxie and Giz send a change (and how you review it)

1. In the admin panel, **Request a change**: they describe what they want, and the page writes a prompt with
   the project rules (own branch, changelog line ending `(by Name)`, `?v=` tag, test locally). **Copy** it.
2. They paste it into Claude Code opened in their copy of the repo. It makes the change on its own branch and
   opens a pull request. GitHub fills in a checklist (`.github/pull_request_template.md`).
3. You see it in the admin panel under **Pull requests**, with lines added and removed. Click it to see every
   file, red for removed and green for added. Approve and **Merge** on GitHub to put it live; close it to refuse.
4. Their changelog line shows their name as a badge on the Changelog page.

To try a change before merging: on the pull request page, **Code > Download ZIP** of their branch (or check
it out in GitHub Desktop), then run `python -m http.server 8765` in that folder and open
http://localhost:8765/.
