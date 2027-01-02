-- Server so'rovlarida WHERE siz UPDATE taqiqlangan (safeupdate): shart bo'lmagani uchun ariza, dars belgisi va ism saqlanmay qolgan edi.
create or replace function private.ranking_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ranking_pulse set changed_at = clock_timestamp() where only_one;
  return null;
end $$;
