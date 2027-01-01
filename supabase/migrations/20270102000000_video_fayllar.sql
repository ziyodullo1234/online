-- Dars videosi endi YouTube havolasi yoki kompyuterdan yuklangan fayl bo'lishi mumkin.

alter table public.lesson_videos
  alter column youtube_id drop not null,
  add column file_path text unique check (file_path ~ '^[0-9a-f-]{36}\.(mp4|webm)$'),
  add constraint lesson_videos_one_source check (num_nonnulls(youtube_id, file_path) = 1);

-- p_file oxirida va ixtiyoriy: saytning oldingi versiyasi ham ishlayveradi
drop function public.save_lesson(uuid, text, text, text, boolean);
create function public.save_lesson(p_id uuid, p_course text, p_title text, p_youtube text, p_free boolean, p_file text default null) returns uuid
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
  insert into public.lesson_videos (lesson_id, youtube_id, file_path) values (v_id, p_youtube, p_file)
  on conflict (lesson_id) do update set youtube_id = excluded.youtube_id, file_path = excluded.file_path;
  return v_id;
end $$;
revoke execute on function public.save_lesson(uuid, text, text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.save_lesson(uuid, text, text, text, boolean, text) to authenticated;

-- Yopiq ombor: fayl manzilini bilish yetmaydi, har safar ruxsat tekshiriladi
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dars-videolari', 'dars-videolari', false, 52428800, array['video/mp4', 'video/webm']);

-- lesson_videos o'z RLS qoidasi bilan o'qiladi, ya'ni fayl ham faqat can_watch() ruxsat berganga ochiladi
create policy "dars videosi ruxsati borlarga" on storage.objects for select to anon, authenticated
  using (bucket_id = 'dars-videolari' and exists (select 1 from public.lesson_videos v where v.file_path = name));
create policy "dars videosini admin ko'radi" on storage.objects for select to authenticated
  using (bucket_id = 'dars-videolari' and (select public.is_admin()));
create policy "dars videosini admin yuklaydi" on storage.objects for insert to authenticated
  with check (bucket_id = 'dars-videolari' and (select public.is_admin()));
create policy "dars videosini admin o'chiradi" on storage.objects for delete to authenticated
  using (bucket_id = 'dars-videolari' and (select public.is_admin()));

-- Omborda qancha joy band, bayt
create function public.video_storage_used() returns bigint
language sql stable security invoker set search_path = ''
as $$ select coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint from storage.objects where bucket_id = 'dars-videolari' $$;
revoke execute on function public.video_storage_used() from public, anon, authenticated;
grant execute on function public.video_storage_used() to authenticated;
