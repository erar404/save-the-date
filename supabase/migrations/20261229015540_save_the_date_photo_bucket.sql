-- Private bucket with no access policies: only the server can read or write it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('save-the-date-photos', 'save-the-date-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
