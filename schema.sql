-- Matlistan: listor, medlemmar (via mejl) och varor. Kör i Supabase SQL Editor.

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 60),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  list_id uuid not null references public.lists on delete cascade,
  email text not null check (email = lower(trim(email)) and email like '%_@_%'),
  added_at timestamptz not null default now(),
  primary key (list_id, email)
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  category text not null default 'ovrigt',
  pos double precision not null default 0,
  done boolean not null default false,
  qty int not null default 1 check (qty between 1 and 99),
  note text check (char_length(note) <= 120),
  added_by text default lower(auth.jwt() ->> 'email'),
  created_at timestamptz not null default now()
);

-- En vara får bara finnas en gång per lista (skiftläge och mellanslag spelar ingen roll).
create unique index if not exists items_unique_name on public.items (list_id, lower(trim(name)));
create index if not exists items_list on public.items (list_id, pos);

-- Är inloggad användare medlem i listan? security definer så att policyerna inte loopar.
create or replace function public.is_member(l uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m
                 where m.list_id = l and m.email = lower(auth.jwt() ->> 'email'));
$$;

-- Den som skapar en lista blir medlem automatiskt.
create or replace function public.add_creator() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.members (list_id, email) values (new.id, lower(auth.jwt() ->> 'email'))
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists lists_add_creator on public.lists;
create trigger lists_add_creator after insert on public.lists
  for each row execute function public.add_creator();

alter table public.lists enable row level security;
alter table public.members enable row level security;
alter table public.items enable row level security;

drop policy if exists lists_select on public.lists;
drop policy if exists lists_insert on public.lists;
drop policy if exists lists_update on public.lists;
drop policy if exists lists_delete on public.lists;
create policy lists_select on public.lists for select to authenticated using (public.is_member(id) or created_by = auth.uid());
create policy lists_insert on public.lists for insert to authenticated with check (created_by = auth.uid());
create policy lists_update on public.lists for update to authenticated using (public.is_member(id)) with check (public.is_member(id));
create policy lists_delete on public.lists for delete to authenticated using (created_by = auth.uid());

drop policy if exists members_select on public.members;
drop policy if exists members_insert on public.members;
drop policy if exists members_delete on public.members;
create policy members_select on public.members for select to authenticated using (public.is_member(list_id));
create policy members_insert on public.members for insert to authenticated with check (public.is_member(list_id));
create policy members_delete on public.members for delete to authenticated using (public.is_member(list_id));

drop policy if exists items_all on public.items;
create policy items_all on public.items for all to authenticated
  using (public.is_member(list_id)) with check (public.is_member(list_id));

-- Realtid: alla ändringar syns direkt hos den andra.
alter table public.items replica identity full;
do $$ begin
  begin alter publication supabase_realtime add table public.items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.lists; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
end $$;

-- Vem ändrade en vara senast (visas i frågan när två har ändrat samma antal utan nät).
alter table public.items add column if not exists updated_by text;
create or replace function public.touch_item() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_by := lower(auth.jwt() ->> 'email');
  return new;
end $$;
drop trigger if exists items_touch on public.items;
create trigger items_touch before update on public.items for each row execute function public.touch_item();
