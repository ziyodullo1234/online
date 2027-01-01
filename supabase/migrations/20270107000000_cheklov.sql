-- So'rovlar cheklovi: bitta odam (yoki kirmagan bo'lsa bitta manzil) bazaga cheksiz yozib tashlay olmaydi.
-- Faqat yozadigan so'rovlar sanaladi: o'qish so'rovlari bazaga yoza olmaydi, ularni vaqt chegarasi to'xtatadi.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
-- Funksiyani chaqirish uchun. Sxema saytga ochilmagan, jadvallariga hech kimda ruxsat yo'q.
grant usage on schema private to anon, authenticated, service_role;

create unlogged table private.request_counts (
  who text not null,
  what text not null,
  started timestamptz not null default now(),
  n integer not null default 1,
  primary key (who, what)
);
create index request_counts_started_idx on private.request_counts (started);
alter table private.request_counts enable row level security;
revoke all on private.request_counts from public, anon, authenticated;

-- Belgilangan vaqt ichida p_max martadan oshsa, so'rov 429 javobi bilan to'xtaydi
create function private.count_request(p_who text, p_what text, p_max integer, p_window interval) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_n integer;
begin
  insert into private.request_counts as c (who, what) values (p_who, p_what)
  on conflict (who, what) do update
    set n = case when c.started < now() - p_window then 1 else c.n + 1 end,
        started = case when c.started < now() - p_window then now() else c.started end
  returning c.n into v_n;
  if v_n > p_max then
    raise sqlstate 'PGRST' using
      message = json_build_object('code', 'too_many', 'message', 'Juda ko''p so''rov. Birozdan keyin urinib ko''ring.')::text,
      detail = json_build_object('status', 429, 'headers', json_build_object('Retry-After', extract(epoch from p_window)::integer::text))::text;
  end if;
end $$;

-- Har bir so'rovdan oldin ishlaydi
create function private.check_request() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_claims json := coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::json;
  v_headers json;
  v_who text;
begin
  if current_setting('transaction_read_only') = 'on' or v_claims ->> 'role' = 'service_role' then return; end if;
  -- Kirgan odam hisobi bo'yicha sanaladi: bitta internetdan kirgan sinfdoshlar bir-biriga xalaqit bermaydi
  if v_claims ->> 'sub' is not null then
    v_who := 'u:' || (v_claims ->> 'sub');
    perform private.count_request(v_who, 'yozish', 120, interval '1 minute');
    if current_setting('request.path', true) like '%/rpc/book_course' then
      perform private.count_request(v_who, 'ariza', 30, interval '1 hour');
    end if;
  else
    v_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
    v_who := 'ip:' || left(coalesce(v_headers ->> 'cf-connecting-ip', split_part(v_headers ->> 'x-forwarded-for', ',', 1), '?'), 60);
    perform private.count_request(v_who, 'yozish', 30, interval '1 minute');
  end if;
  -- Eski yozuvlar yig'ilib qolmaydi
  if random() < 0.01 then
    delete from private.request_counts where ctid in (
      select ctid from private.request_counts where started < now() - interval '2 hours' limit 1000 for update skip locked);
  end if;
end $$;
revoke execute on function private.count_request(text, text, integer, interval), private.check_request() from public, anon, authenticated;
grant execute on function private.check_request() to anon, authenticated, service_role;

alter role authenticator set pgrst.db_pre_request = 'private.check_request';
notify pgrst, 'reload config';

-- Bundan keyin qo'shiladigan jadval va funksiyalar o'zidan o'zi saytga ochilib qolmaydi
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
