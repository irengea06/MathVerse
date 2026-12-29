-- MATHVERSE: pemisahan sumber poin Kuis & Latihan dan evaluasi PPT.
-- Jalankan di Supabase SQL Editor. Migrasi ini mempertahankan riwayat lama
-- sebagai practice karena RPC lama hanya dipakai oleh Kuis & Latihan.

begin;

alter table public.participant_quiz_results
  add column if not exists source text not null default 'practice';

alter table public.participant_quiz_results
  drop constraint if exists participant_quiz_results_source_check;

alter table public.participant_quiz_results
  add constraint participant_quiz_results_source_check
  check (source in ('practice', 'presentation'));

create index if not exists participant_quiz_results_source_user_idx
  on public.participant_quiz_results(source, user_id);

-- RPC khusus Kuis & Latihan. Sumber ditetapkan di server, bukan dari browser.
create or replace function public.submit_quiz_result(
  p_quiz_id text,
  p_quiz_title text,
  p_correct_answers integer,
  p_total_questions integer
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_result_id bigint;
begin
  if v_user_id is null then
    raise exception 'Silakan masuk sebagai peserta terlebih dahulu.';
  end if;

  select role into v_role
  from public.profiles
  where id = v_user_id;

  if v_role is distinct from 'viewer' then
    raise exception 'Hanya akun peserta yang dapat mengirim hasil kuis.';
  end if;

  if p_quiz_id is null or length(trim(p_quiz_id)) = 0 or length(p_quiz_id) > 100 then
    raise exception 'Identitas kuis tidak valid.';
  end if;

  if p_correct_answers is null or p_total_questions is null
     or p_total_questions < 1 or p_correct_answers < 0
     or p_correct_answers > p_total_questions then
    raise exception 'Data hasil kuis tidak valid.';
  end if;

  insert into public.participant_quiz_results
    (user_id, quiz_id, quiz_title, correct_answers, total_questions, source)
  values
    (v_user_id, trim(p_quiz_id),
     left(coalesce(nullif(trim(p_quiz_title), ''), trim(p_quiz_id)), 160),
     p_correct_answers, p_total_questions, 'practice')
  returning id into v_result_id;

  return jsonb_build_object(
    'id', v_result_id,
    'source', 'practice',
    'points', p_correct_answers * 10
  );
end;
$$;


-- Rekap khusus Admin. Hanya akun ber-role admin yang dapat membaca data ini.
create or replace function public.get_admin_participant_stats()
returns table (
  participant_name text,
  total_points bigint,
  quiz_attempts bigint,
  last_attempt timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth
as $
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles me
    where me.id = auth.uid() and me.role = 'admin'
  ) then
    raise exception 'Akses hanya untuk Admin MathVerse.';
  end if;

  return query
  select coalesce(nullif(trim(p.display_name), ''), 'Peserta MathVerse')::text,
         coalesce(sum(r.points), 0)::bigint,
         count(r.id)::bigint,
         max(r.created_at)
  from public.profiles p
  left join public.participant_quiz_results r
    on r.user_id = p.id and r.source = 'practice'
  where p.role = 'viewer'
  group by p.id, p.display_name
  order by coalesce(sum(r.points), 0) desc,
           coalesce(nullif(trim(p.display_name), ''), 'Peserta MathVerse') asc;
end;
$;

-- Ranking publik hanya mengakumulasi hasil practice.
create or replace function public.get_participant_leaderboard()
returns table (
  participant_name text,
  total_points bigint,
  quiz_attempts bigint,
  is_me boolean
)
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(nullif(trim(p.display_name), ''), 'Peserta MathVerse') as participant_name,
         coalesce(sum(r.points), 0)::bigint as total_points,
         count(r.id)::bigint as quiz_attempts,
         (p.id = auth.uid()) as is_me
  from public.profiles p
  left join public.participant_quiz_results r
    on r.user_id = p.id
   and r.source = 'practice'
  where p.role = 'viewer'
  group by p.id, p.display_name
  order by total_points desc, participant_name asc
  limit 100;
$$;

revoke all on public.participant_quiz_results from anon, authenticated;
revoke all on function public.submit_quiz_result(text,text,integer,integer) from public;
revoke all on function public.get_participant_leaderboard() from public;
revoke all on function public.get_admin_participant_stats() from public;
grant execute on function public.submit_quiz_result(text,text,integer,integer) to authenticated;
grant execute on function public.get_participant_leaderboard() to anon, authenticated;
grant execute on function public.get_admin_participant_stats() to authenticated;

comment on column public.participant_quiz_results.source is
  'practice = Kuis & Latihan yang dihitung ke ranking; presentation = evaluasi PPT yang tidak dihitung.';
comment on function public.submit_quiz_result(text,text,integer,integer) is
  'RPC khusus Kuis & Latihan. Selalu menyimpan source=practice; evaluasi PPT tidak boleh memanggil RPC ini.';

commit;
