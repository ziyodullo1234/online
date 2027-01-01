-- Admin tasdiqlagan o'quvchi darslarni darrov ko'radi, kurs hali hammaga e'lon qilinmagan bo'lsa ham.
-- courses.is_open endi "saytda hammaga ochiq deb ko'rinadi" degani.

create or replace function public.can_watch(p_lesson uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1
    from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = p_lesson and (
      (c.is_open and l.is_free) or exists (
        select 1 from public.enrollments e
        where e.course_id = l.course_id and e.user_id = (select auth.uid()) and e.status = 'active'
      )
    )
  )
$$;

create or replace function public.claim_certificate(p_course text) returns public.certificates
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.certificates;
begin
  if v_user is null then raise exception 'auth_required' using errcode = '42501'; end if;
  select * into v_row from public.certificates where user_id = v_user and course_id = p_course;
  if found then return v_row; end if;

  if not exists (select 1 from public.courses where id = p_course and is_complete)
     or not exists (select 1 from public.enrollments where user_id = v_user and course_id = p_course and status = 'active')
     or not exists (select 1 from public.lessons where course_id = p_course)
     or exists (
       select 1 from public.lessons l
       where l.course_id = p_course
         and not exists (select 1 from public.lesson_progress p where p.user_id = v_user and p.lesson_id = l.id)
     )
  then raise exception 'not_finished' using errcode = 'P0001'; end if;

  insert into public.certificates (user_id, course_id, name, teacher)
  select v_user, p_course, p.name, c.teacher
  from public.profiles p, public.courses c
  where p.id = v_user and c.id = p_course
  on conflict (user_id, course_id) do update set course_id = excluded.course_id
  returning * into v_row;
  return v_row;
end $$;

-- Sahifalar yangilamasdan o'zgarishi uchun. Har kim faqat RLS ruxsat bergan qatorlar haqida xabar oladi.
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;
alter publication supabase_realtime add table public.courses, public.lessons, public.enrollments, public.profiles;
