-- One row per account: that person's saved palettes, as the same JSON the site keeps in localStorage.
create table if not exists public.saved_palettes (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  items      jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.saved_palettes enable row level security;

-- Each signed-in person can read and write only their own row.
drop policy if exists "own palettes: read"   on public.saved_palettes;
drop policy if exists "own palettes: insert" on public.saved_palettes;
drop policy if exists "own palettes: update" on public.saved_palettes;
drop policy if exists "own palettes: delete" on public.saved_palettes;
create policy "own palettes: read"   on public.saved_palettes for select to authenticated using ((select auth.uid()) = user_id);
create policy "own palettes: insert" on public.saved_palettes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own palettes: update" on public.saved_palettes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own palettes: delete" on public.saved_palettes for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.saved_palettes from anon;
grant select, insert, update, delete on public.saved_palettes to authenticated;
