create extension if not exists pgcrypto;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
  excerpt text, body_html text, category text, cover_url text, cover_key text,
  published boolean not null default false, published_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(), title text not null, message text not null,
  active boolean not null default true, expires_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), title text not null, starts_at timestamptz not null,
  ends_at timestamptz, location text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.page_content (
  key text primary key, value text not null, updated_at timestamptz not null default now()
);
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

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
drop trigger if exists site_images_touch on public.site_images;
create trigger site_images_touch before update on public.site_images for each row execute function public.touch_updated_at();

alter table public.site_images enable row level security;
drop policy if exists "public reads active site images" on public.site_images;
create policy "public reads active site images" on public.site_images for select using (active = true);
drop policy if exists "admins manage site images" on public.site_images;
create policy "admins manage site images" on public.site_images for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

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
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();
create trigger announcements_touch before update on public.announcements for each row execute function public.touch_updated_at();
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();
alter table public.posts enable row level security; alter table public.announcements enable row level security; alter table public.events enable row level security; alter table public.page_content enable row level security;
create policy "public reads published posts" on public.posts for select using (published = true);
create policy "public reads active announcements" on public.announcements for select using (active = true and (expires_at is null or expires_at > now()));
create policy "public reads events" on public.events for select using (true);
create policy "public reads page content" on public.page_content for select using (true);
create policy "admins manage posts" on public.posts for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "admins manage announcements" on public.announcements for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "admins manage events" on public.events for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "admins manage page content" on public.page_content for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
