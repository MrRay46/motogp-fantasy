create table if not exists public.avisos_piloto (
  id integer primary key check (id = 1),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  suscripcion jsonb not null
);

alter table public.avisos_piloto enable row level security;
revoke all on public.avisos_piloto from public, anon, authenticated;
grant select, insert, delete on public.avisos_piloto to service_role;
