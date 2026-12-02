-- Multiple ranking lists per user, each with its own ranking and shortlist.
-- Run once on a database set up with schema.sql before this change (after migrate-002 if you needed it).
-- Existing entries are moved into one "My ranking" list per user.

begin;

create table rankings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz default now()
);

alter table rankings enable row level security;
create policy "own rankings" on rankings for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table albums_entries add column ranking_id uuid references rankings on delete cascade;

insert into rankings (user_id, name)
select distinct user_id, 'My ranking' from albums_entries;

update albums_entries e
set ranking_id = r.id
from rankings r
where r.user_id = e.user_id;

alter table albums_entries alter column ranking_id set not null;
alter table albums_entries drop constraint albums_entries_user_id_album_id_key;
alter table albums_entries add constraint albums_entries_ranking_id_album_id_key unique (ranking_id, album_id);

-- Entries may only point at the user's own rankings.
drop policy "own entries" on albums_entries;
create policy "own entries" on albums_entries for all
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from rankings r where r.id = ranking_id and r.user_id = auth.uid())
  );

commit;
