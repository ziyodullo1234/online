-- Reytingda ismlar bir xil yoziladi ("nodirbek" va "SARVARBEK" ham bosh harf bilan), "Yangi" belgisi bir kun turadi.
-- Hisobdagi ism o'zgarmaydi.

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

create or replace function public.ranking_admin() returns table (id uuid, name text, phone text, place integer, courses integer, lessons integer, fresh boolean, pinned boolean, hidden boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  return query
    select s.id, p.name, p.phone, r.place, s.courses, s.lessons, s.joined > now() - interval '1 day', coalesce(r.pinned, false), s.hidden
    from private.ranking_people() s
    join public.profiles p on p.id = s.id
    left join private.ranking() r on r.user_id = s.id
    order by r.place nulls last, s.joined;
end $$;
