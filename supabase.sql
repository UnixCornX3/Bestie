create table if not exists public.bestie_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.bestie_kv enable row level security;
revoke all on public.bestie_kv from anon, authenticated;
grant select, insert, update on public.bestie_kv to service_role;
