create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  status text not null check (status in ('yes', 'maybe', 'no')),
  party_size integer not null check (party_size >= 1),
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;

revoke all on table public.rsvps from anon, authenticated;
grant select, insert on table public.rsvps to anon, authenticated;

create policy "Anyone can view RSVPs"
on public.rsvps
for select
to anon, authenticated
using (true);

create policy "Anyone can submit an RSVP"
on public.rsvps
for insert
to anon, authenticated
with check (true);