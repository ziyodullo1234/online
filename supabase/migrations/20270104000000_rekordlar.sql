-- O'yin rekordlari endi hisobga bog'langan: brauzerda emas, shu yerda turadi.

create table public.game_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Ro'yxat saytdagi GAMES bilan bir xil (src/app/pages/Games.tsx)
  game text not null check (game in ('robot', 'merge', 'sudoku', 'lights', 'series', 'typing', 'math', 'memory', 'scramble', 'sequence')),
  score integer not null check (score between 1 and 10000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);
alter table public.game_records enable row level security;
revoke all on public.game_records from anon, authenticated;
grant select, insert (game, score), update (score, updated_at) on public.game_records to authenticated;

create policy "o'z rekordini ko'rish" on public.game_records for select to authenticated using (user_id = (select auth.uid()));
create policy "o'z rekordini yozish" on public.game_records for insert to authenticated with check (user_id = (select auth.uid()));
create policy "o'z rekordini yangilash" on public.game_records for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Eng yaxshisi qoladi: ikkita qurilmada o'ynalsa ham yomonroq natija yaxshisini bosib ketmaydi
create function public.save_record(p_game text, p_score integer) returns integer
language sql security invoker set search_path = ''
as $$
  insert into public.game_records as r (game, score) values (p_game, p_score)
  on conflict (user_id, game) do update
    set score = case when p_game in ('sudoku', 'memory') then least(r.score, excluded.score) else greatest(r.score, excluded.score) end,
        updated_at = now()
  returning score
$$;
revoke execute on function public.save_record(text, integer) from public, anon, authenticated;
grant execute on function public.save_record(text, integer) to authenticated;
