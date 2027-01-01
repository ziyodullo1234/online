-- O'quvchilar pul o'tkazadigan karta. Raqami bu yerga yozilmaydi (GitHub ochiq), SQL Editor orqali kiritiladi:
--   insert into public.payment_card (number, holder, bank) values ('0000000000000000', 'Ism Familiya', 'Bank');
-- Saytdan hech kim, admin ham o'zgartira olmaydi: admin hisobi buzilsa ham, pul begona kartaga ketmaydi.
create table public.payment_card (
  only_one boolean primary key default true check (only_one),
  number text not null check (number ~ '^\d{16}$'),
  holder text not null check (char_length(btrim(holder)) between 2 and 120),
  bank text not null default ''
);
alter table public.payment_card enable row level security;
revoke all on public.payment_card from anon, authenticated;
grant select (number, holder, bank) on public.payment_card to authenticated;
create policy "kartani joy band qilgan ko'radi" on public.payment_card for select to authenticated
  using ((select public.is_admin()) or exists (select 1 from public.enrollments e where e.user_id = (select auth.uid()) and e.status = 'pending'));
