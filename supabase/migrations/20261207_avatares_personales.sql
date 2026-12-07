-- La aplicación sirve los avatares a través de la API autenticada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares-personales', 'avatares-personales', false, 524288, array['image/webp'])
on conflict (id) do nothing;
