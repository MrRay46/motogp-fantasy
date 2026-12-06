create table public.historial_clasificaciones (
  liga_id bigint not null,
  temporada integer not null check (temporada between 2000 and 9999),
  ranking jsonb not null check (jsonb_typeof(ranking) = 'array'),
  primary key (liga_id, temporada)
);

alter table public.historial_clasificaciones enable row level security;
revoke all on public.historial_clasificaciones from public, anon, authenticated;
grant select, insert on public.historial_clasificaciones to service_role;

-- Ejecutar después de aplicar las últimas bonificaciones y antes de reiniciar los equipos.
create function public.archivar_clasificacion(p_liga_id bigint, p_temporada integer)
returns boolean
language sql
set search_path = ''
as $$
  with posiciones as (
    select u.id, u.usuario,
      coalesce(e.puntos, 0) as puntos,
      rank() over (order by coalesce(e.puntos, 0) desc) as posicion
    from public.usuarios_ligas ul
    join public.usuarios u on u.id = ul.usuario_id
    left join public.equipos e on e.usuario_id = u.id and e.liga_id = ul.liga_id
    where ul.liga_id = p_liga_id
  ), guardado as (
    insert into public.historial_clasificaciones (liga_id, temporada, ranking)
    select p_liga_id, p_temporada, jsonb_agg(to_jsonb(p) order by p.posicion, p.id)
    from posiciones p
    having count(*) > 0
    on conflict (liga_id, temporada) do nothing
    returning 1
  )
  select exists (select 1 from guardado);
$$;

revoke all on function public.archivar_clasificacion(bigint, integer) from public, anon, authenticated;
grant execute on function public.archivar_clasificacion(bigint, integer) to service_role;
