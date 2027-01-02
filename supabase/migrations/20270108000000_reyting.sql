-- O'quvchilar reytingi. Tartib: ochiq kurslar soni, keyin tugatilgan darslar, teng bo'lsa oldin ro'yxatdan o'tgani.
-- Shuning uchun yangi odam o'zi oxirida turadi. Adminlar reytingga kirmaydi.

-- Admin qo'lda o'zgartirganlari. place: belgilangan o'rin, hidden: reytingda ko'rinmaydi
create table private.ranking_edits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  place integer check (place > 0),
  hidden boolean not null default false,
  check (not (hidden and place is not null))
);
alter table private.ranking_edits enable row level security;
revoke all on private.ranking_edits from public, anon, authenticated;

create function private.ranking_people() returns table (id uuid, courses integer, lessons integer, joined timestamptz, pin integer, hidden boolean)
language sql stable security definer set search_path = ''
as $$
  select p.id, coalesce(e.n, 0)::integer, coalesce(l.n, 0)::integer, p.created_at, r.place, coalesce(r.hidden, false)
  from public.profiles p
  left join (select user_id, count(*) n from public.enrollments where status = 'active' group by 1) e on e.user_id = p.id
  left join (select user_id, count(*) n from public.lesson_progress group by 1) l on l.user_id = p.id
  left join private.ranking_edits r on r.user_id = p.id
  where not exists (select 1 from public.admins a where a.user_id = p.id)
$$;

-- Belgilangan odamlar o'z o'rnida turadi, qolganlar bo'sh o'rinlarga tartib bilan joylashadi
create function private.ranking() returns table (user_id uuid, place integer, courses integer, lessons integer, joined timestamptz, pinned boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare
  c_auto cursor for select * from private.ranking_people() s where not s.hidden and s.pin is null order by s.courses desc, s.lessons desc, s.joined, s.id;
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

-- O'quvchilarga: qisqa ism va sonlar. Hisob raqami, familiya, telefon, email va kurs nomlari berilmaydi.
create function public.leaderboard() returns json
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
        'name', left(n.words[1], 30) || coalesce(' ' || upper(left(n.words[2], 1)) || '.', ''),
        'courses', n.courses,
        'lessons', n.lessons,
        'fresh', n.joined > now() - interval '7 days',
        'me', n.user_id = auth.uid()
      ) order by n.place), '[]'::json))
    from named n where n.place <= 300 or n.user_id = auth.uid()
  );
end $$;

create function public.ranking_admin() returns table (id uuid, name text, phone text, place integer, courses integer, lessons integer, fresh boolean, pinned boolean, hidden boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  return query
    select s.id, p.name, p.phone, r.place, s.courses, s.lessons, s.joined > now() - interval '7 days', coalesce(r.pinned, false), s.hidden
    from private.ranking_people() s
    join public.profiles p on p.id = s.id
    left join private.ranking() r on r.user_id = s.id
    order by r.place nulls last, s.joined;
end $$;

-- p_hidden: yashirish. p_place: shu o'ringa qo'yish. Ikkalasi ham bo'lmasa, odam avtomatik tartibga qaytadi.
create function public.set_ranking(p_user uuid, p_place integer default null, p_hidden boolean default false) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_total integer;
  v_old integer;
  v_new integer;
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('ranking'));
  if not exists (select 1 from private.ranking_people() s where s.id = p_user) then
    raise exception 'student_not_found' using errcode = 'P0002';
  end if;

  if p_hidden then
    insert into private.ranking_edits (user_id, place, hidden) values (p_user, null, true)
    on conflict (user_id) do update set place = null, hidden = true;
  elsif p_place is null then
    delete from private.ranking_edits where user_id = p_user;
  else
    -- Odamlar o'chib ketgan bo'lsa, belgilangan o'rinlar haqiqiysiga tenglashtiriladi
    update private.ranking_edits e set place = r.place from private.ranking() r where r.user_id = e.user_id and e.place is distinct from r.place and not e.hidden;
    select count(*), max(r.place) filter (where r.user_id = p_user) into v_total, v_old from private.ranking() r;
    if v_old is null then v_total := v_total + 1; v_old := v_total; end if;
    v_new := least(greatest(p_place, 1), v_total);
    -- Orada turgan boshqa belgilanganlar bittaga suriladi, xuddi ro'yxatda sudragandek
    update private.ranking_edits e set place = e.place + case when v_new < v_old then 1 else -1 end
    where e.user_id <> p_user and e.place between least(v_new, v_old) and greatest(v_new, v_old);
    insert into private.ranking_edits (user_id, place, hidden) values (p_user, v_new, false)
    on conflict (user_id) do update set place = v_new, hidden = false;
  end if;
end $$;

revoke execute on function private.ranking_people(), private.ranking(), public.leaderboard(), public.ranking_admin(),
  public.set_ranking(uuid, integer, boolean) from public, anon, authenticated;
grant execute on function public.leaderboard(), public.ranking_admin(), public.set_ranking(uuid, integer, boolean) to authenticated;
