-- Kursda jami nechta video borligi. Admin yozadi, kurslar sahifasida chiqadi.
-- 0: yozilmagan, unda saytga yuklangan darslar soni ko'rsatiladi.
alter table public.courses add column video_count integer not null default 0 check (video_count between 0 and 2000);
grant update (video_count) on public.courses to authenticated;
