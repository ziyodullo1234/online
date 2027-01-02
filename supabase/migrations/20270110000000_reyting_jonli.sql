-- Reyting tartibi: avval tugatilgan darslar, keyin ochiq kurslar, teng bo'lsa oldin ro'yxatdan o'tgani.
create or replace function private.ranking() returns table (user_id uuid, place integer, courses integer, lessons integer, joined timestamptz, pinned boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare
  c_auto cursor for select * from private.ranking_people() s where not s.hidden and s.pin is null order by s.lessons desc, s.courses desc, s.joined, s.id;
  c_pin cursor for select * from private.ranking_people() s where s.pin is not null order by s.pin, s.joined, s.id;
  a record;
  p record;
begin
  place := 0;
  open c_auto; open c_pin;
  fetch c_auto into a; fetch c_pin into p;
  while a.id is not null or p.id is not null loop
    place := place + 1;
    if p.id is not null and (p.pin <= place or a.id is null) then
      user_id := p.id; courses := p.courses; lessons := p.lessons; joined := p.joined; pinned := true;
      return next;
      fetch c_pin into p;
    else
      user_id := a.id; courses := a.courses; lessons := a.lessons; joined := a.joined; pinned := false;
      return next;
      fetch c_auto into a;
    end if;
  end loop;
end $$;

create or replace function public.leaderboard() returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'auth_required' using errcode = '42501'; end if;
  return (
    with r as (select * from private.ranking()),
    named as (
      select r.*, regexp_split_to_array(btrim(p.name), '\s+') as words from r join public.profiles p on p.id = r.user_id
    )
    select json_build_object(
      'total', (select count(*) from r),
      'rows', coalesce(json_agg(json_build_object(
        -- Qator siljiganini bilish uchun belgi. Undan hisob raqamini chiqarib bo'lmaydi.
        'key', left(md5('reyting' || n.user_id::text), 12),
        'place', n.place,
        'name', upper(left(n.words[1], 1)) || lower(substr(n.words[1], 2, 29)) || coalesce(' ' || upper(left(n.words[2], 1)) || '.', ''),
        'courses', n.courses,
        'lessons', n.lessons,
        'fresh', n.joined > now() - interval '1 day',
        'me', n.user_id = auth.uid()
      ) order by n.place), '[]'::json))
    from named n where n.place <= 300 or n.user_id = auth.uid()
  );
end $$;

-- Reyting o'zgarganini hamma darrov bilishi uchun. Ichida faqat vaqt bor: kim nima qilgani bu yerda ko'rinmaydi.
create table public.ranking_pulse (
  only_one boolean primary key default true check (only_one),
  changed_at timestamptz not null default now()
);
insert into public.ranking_pulse default values;
alter table public.ranking_pulse enable row level security;
revoke all on public.ranking_pulse from public, anon, authenticated;
grant select on public.ranking_pulse to authenticated;
create policy "kirganlar biladi" on public.ranking_pulse for select to authenticated using (true);

create function private.ranking_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ranking_pulse set changed_at = clock_timestamp();
  return null;
end $$;
revoke execute on function private.ranking_changed() from public, anon, authenticated;

create trigger ranking_changed after insert or delete or update of name on public.profiles for each statement execute function private.ranking_changed();
create trigger ranking_changed after insert or delete or update of status on public.enrollments for each statement execute function private.ranking_changed();
create trigger ranking_changed after insert or delete on public.lesson_progress for each statement execute function private.ranking_changed();
create trigger ranking_changed after insert or delete or update on private.ranking_edits for each statement execute function private.ranking_changed();

alter publication supabase_realtime add table public.ranking_pulse;
