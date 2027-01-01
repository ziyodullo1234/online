-- Erkinov O'quv markazi: kurslar, darslar, arizalar va ruxsatlar.
-- Har bir jadvalda RLS yoqilgan: kim nimani ko'rishi shu yerda hal bo'ladi, saytdagi kodda emas.

-- ---------- Jadvallar ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  email text not null default '',
  created_at timestamptz not null default now()
);

-- Adminlar alohida jadvalda. Saytdan hech kim bu yerga yoza olmaydi, faqat Supabase SQL Editor orqali.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- id saytdagi DIRECTIONS ro'yxati bilan bir xil (src/app/pages/Courses.tsx)
create table public.courses (
  id text primary key,
  price integer check (price >= 0),            -- null: narx hali e'lon qilinmagan, 0: bepul
  teacher text not null default '' check (char_length(teacher) <= 120),
  is_open boolean not null default false,      -- o'quvchilar darslarni ko'ra oladi
  is_complete boolean not null default false,  -- hamma dars qo'shilgan, sertifikat berish mumkin
  updated_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references public.courses (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  position integer not null default 0,
  is_free boolean not null default false,
  created_at timestamptz not null default now()
);
create index lessons_course_idx on public.lessons (course_id, position);

-- Video alohida: dars nomini hamma ko'radi, videoni faqat ruxsati borlar
create table public.lesson_videos (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$')
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 1001) unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id text not null references public.courses (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  phone text not null check (char_length(btrim(phone)) between 9 and 40),
  method text not null check (method in ('click', 'payme', 'free')),
  price integer,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected')),
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index enrollments_course_idx on public.enrollments (course_id);
create index enrollments_created_idx on public.enrollments (created_at desc);

create table public.lesson_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);

create table public.certificates (
  serial bigint generated always as identity (start with 1001) primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id text not null references public.courses (id) on delete cascade,
  name text not null,
  teacher text not null default '',
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index certificates_course_idx on public.certificates (course_id);

-- ---------- Yordamchi funksiyalar ----------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create function public.can_watch(p_lesson uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1
    from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = p_lesson and c.is_open and (
      l.is_free or exists (
        select 1 from public.enrollments e
        where e.course_id = l.course_id and e.user_id = (select auth.uid()) and e.status = 'active'
      )
    )
  )
$$;

-- Yangi hisob ochilganda profil o'zi yaratiladi
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name, phone, email)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 40),
    coalesce(new.email, '')
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Kursga yozilish. Narx va holatni server qo'yadi, brauzerdan kelgan songa ishonilmaydi.
create function public.book_course(p_course text, p_name text, p_phone text, p_method text) returns public.enrollments
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_course public.courses;
  v_row public.enrollments;
  v_free boolean;
begin
  if v_user is null then raise exception 'auth_required' using errcode = '42501'; end if;
  select * into v_course from public.courses where id = p_course;
  if not found then raise exception 'course_not_found' using errcode = 'P0002'; end if;
  v_free := v_course.is_open and v_course.price = 0;

  insert into public.enrollments as e (user_id, course_id, name, phone, method, price, status)
  values (v_user, p_course, btrim(p_name), btrim(p_phone),
          case when v_course.price = 0 then 'free' else p_method end,
          v_course.price, case when v_free then 'active' else 'pending' end)
  on conflict (user_id, course_id) do update
    set name = excluded.name, phone = excluded.phone, method = excluded.method, price = excluded.price, status = excluded.status
    where e.status <> 'active'
  returning * into v_row;

  -- Allaqachon ochilgan kurs o'zgarmaydi
  if v_row.id is null then
    select * into v_row from public.enrollments where user_id = v_user and course_id = p_course;
  end if;
  return v_row;
end $$;

-- Hamma dars tugagan bo'lsa sertifikat beradi. Shartni server tekshiradi.
create function public.claim_certificate(p_course text) returns public.certificates
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.certificates;
begin
  if v_user is null then raise exception 'auth_required' using errcode = '42501'; end if;
  select * into v_row from public.certificates where user_id = v_user and course_id = p_course;
  if found then return v_row; end if;

  if not exists (select 1 from public.courses where id = p_course and is_open and is_complete)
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

-- Darsni qo'shish yoki o'zgartirish. Dars va uning videosi birga saqlanadi.
-- security invoker: pastdagi RLS qoidalari ishlaydi, shuning uchun faqat admin yoza oladi.
create function public.save_lesson(p_id uuid, p_course text, p_title text, p_youtube text, p_free boolean) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare v_id uuid := p_id;
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  if v_id is null then
    insert into public.lessons (course_id, title, is_free, position)
    values (p_course, btrim(p_title), p_free, (select coalesce(max(position), 0) + 1 from public.lessons where course_id = p_course))
    returning id into v_id;
  else
    update public.lessons set title = btrim(p_title), is_free = p_free where id = v_id and course_id = p_course;
    if not found then raise exception 'lesson_not_found' using errcode = 'P0002'; end if;
  end if;
  insert into public.lesson_videos (lesson_id, youtube_id) values (v_id, p_youtube)
  on conflict (lesson_id) do update set youtube_id = excluded.youtube_id;
  return v_id;
end $$;

create function public.reorder_lessons(p_course text, p_ids uuid[]) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  update public.lessons l set position = o.n
  from unnest(p_ids) with ordinality as o(id, n)
  where l.id = o.id and l.course_id = p_course;
end $$;

-- ---------- Ruxsatlar ----------

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_videos enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.certificates enable row level security;

-- Avval hammasi yopiladi, keyin faqat keraklisi ochiladi
revoke all on public.profiles, public.admins, public.courses, public.lessons, public.lesson_videos,
  public.enrollments, public.lesson_progress, public.certificates from anon, authenticated;
revoke execute on function public.is_admin(), public.can_watch(uuid), public.handle_new_user(),
  public.book_course(text, text, text, text), public.claim_certificate(text),
  public.save_lesson(uuid, text, text, text, boolean), public.reorder_lessons(text, uuid[])
  from public, anon, authenticated;

grant select on public.courses, public.lessons, public.lesson_videos to anon, authenticated;
grant select on public.profiles, public.enrollments, public.lesson_progress, public.certificates to authenticated;
grant update (name, phone) on public.profiles to authenticated;
grant update (price, teacher, is_open, is_complete, updated_at) on public.courses to authenticated;
grant insert, update, delete on public.lessons, public.lesson_videos to authenticated;
grant update (status) on public.enrollments to authenticated;
grant insert (lesson_id), delete on public.lesson_progress to authenticated;
grant execute on function public.is_admin(), public.can_watch(uuid) to anon, authenticated;
grant execute on function public.book_course(text, text, text, text), public.claim_certificate(text),
  public.save_lesson(uuid, text, text, text, boolean), public.reorder_lessons(text, uuid[]) to authenticated;

create policy "o'z profili yoki admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "o'z profilini o'zgartirish" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "kurslar hammaga" on public.courses for select to anon, authenticated using (true);
create policy "kursni admin o'zgartiradi" on public.courses for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "dars nomlari hammaga" on public.lessons for select to anon, authenticated using (true);
create policy "darsni admin qo'shadi" on public.lessons for insert to authenticated with check ((select public.is_admin()));
create policy "darsni admin o'zgartiradi" on public.lessons for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "darsni admin o'chiradi" on public.lessons for delete to authenticated using ((select public.is_admin()));

create policy "video ruxsati borlarga" on public.lesson_videos for select to anon, authenticated using (public.can_watch(lesson_id));
create policy "videoni admin qo'shadi" on public.lesson_videos for insert to authenticated with check ((select public.is_admin()));
create policy "videoni admin o'zgartiradi" on public.lesson_videos for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "videoni admin o'chiradi" on public.lesson_videos for delete to authenticated using ((select public.is_admin()));

create policy "o'z arizasi yoki admin" on public.enrollments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "arizani admin tasdiqlaydi" on public.enrollments for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "o'z natijasi yoki admin" on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "o'z natijasini yozish" on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_watch(lesson_id));
create policy "o'z natijasini o'chirish" on public.lesson_progress for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "o'z sertifikati yoki admin" on public.certificates for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- Saytdagi 12 ta yo'nalish ----------

insert into public.courses (id) values
  ('react'), ('django'), ('flutter'), ('python'), ('javascript'), ('typescript'),
  ('nodejs'), ('html-css'), ('postgresql'), ('figma'), ('excel'), ('ingliz-tili');
