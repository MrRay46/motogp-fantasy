-- La suscripción del piloto se gestiona desde la API autenticada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avisos-piloto', 'avisos-piloto', false, 8192, array['application/json'])
on conflict (id) do nothing;

create policy "El piloto push se gestiona en el servidor"
on storage.objects as restrictive for all to anon, authenticated
using (bucket_id <> 'avisos-piloto')
with check (bucket_id <> 'avisos-piloto');
