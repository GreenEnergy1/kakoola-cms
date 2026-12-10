-- Run once in Supabase SQL editor for databases created before site image management.
create extension if not exists pgcrypto;

create table if not exists public.site_images (
  id uuid primary key default gen_random_uuid(),
  slot text not null unique,
  image_url text not null,
  alt_text text not null default '',
  caption text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists site_images_touch on public.site_images;
create trigger site_images_touch before update on public.site_images
for each row execute function public.touch_updated_at();

alter table public.site_images enable row level security;
drop policy if exists "public reads active site images" on public.site_images;
create policy "public reads active site images" on public.site_images
for select using (active = true);
drop policy if exists "admins manage site images" on public.site_images;
create policy "admins manage site images" on public.site_images
for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into public.site_images (slot, image_url, alt_text, sort_order)
values
  ('home.hero', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2024/01/Qvr5B1Ce_400x400.jpg', 'Kakoola High School campus', 0),
  ('home.welcome.1', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2026/10/2L6A3483-1024x683.jpg', 'Students gathered at a Kakoola High School event', 1),
  ('home.welcome.2', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2026/10/2L6A0030-1536x1024.jpg', 'Students and staff at a Kakoola High School gathering', 2),
  ('about.story', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2024/01/IMG-20231219-WA0089-1-1024x682-640x480.jpg', 'Kakoola High School community', 3),
  ('academics.learning', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2024/01/IMG-20250305-WA0081-1024x682-640x480.jpg', 'Students at Kakoola High School', 4),
  ('admissions.campus', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2024/01/JAD_7291-1024x683-640x480.jpg', 'Kakoola High School students', 5),
  ('contact.school', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2024/01/IMG-20250629-WA0015-1024x682-640x480.jpg', 'Kakoola High School community', 6),
  ('site.page_hero', 'https://kakoolahighschool.ac.ug/wp-content/uploads/2024/01/JAD_7291-1024x683-640x480.jpg', 'Kakoola High School students', 7)
on conflict (slot) do nothing;
