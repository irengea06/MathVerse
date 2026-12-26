-- MATHVERSE: ranking peserta bersama berbasis akumulasi jawaban benar.
-- Jalankan sekali melalui Supabase SQL Editor setelah tabel public.profiles tersedia.
-- 1 jawaban benar = 10 poin. Hasil disimpan per percobaan kuis.

create table if not exists public.participant_quiz_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id text not null,
  quiz_title text not null,
  correct_answers integer not null check (correct_answers >= 0),
  total_questions integer not null check (total_questions > 0),
  points integer generated always as (correct_answers * 10) stored,
  created_at timestamptz not null default now(),
  constraint participant_quiz_results_correct_lte_total check (correct_answers <= total_questions)
);

create index if not exists participant_quiz_results_user_idx
  on public.participant_quiz_results(user_id);
create index if not exists participant_quiz_results_created_idx
  on public.participant_quiz_results(created_at desc);

alter table public.participant_quiz_results enable row level security;
revoke all on public.participant_quiz_results from anon, authenticated;

-- Tidak ada insert/update/delete langsung dari browser. Semua pengiriman melalui RPC.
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
  select role into v_role from public.profiles where id = v_user_id;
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
    (user_id, quiz_id, quiz_title, correct_answers, total_questions)
  values
    (v_user_id, trim(p_quiz_id), left(coalesce(nullif(trim(p_quiz_title), ''), trim(p_quiz_id)), 160),
     p_correct_answers, p_total_questions)
  returning id into v_result_id;
  return jsonb_build_object('id', v_result_id, 'points', p_correct_answers * 10);
end;
$$;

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
  left join public.participant_quiz_results r on r.user_id = p.id
  where p.role = 'viewer'
  group by p.id, p.display_name
  order by total_points desc, participant_name asc
  limit 100;
$$;

revoke all on function public.submit_quiz_result(text,text,integer,integer) from public;
revoke all on function public.get_participant_leaderboard() from public;
grant execute on function public.submit_quiz_result(text,text,integer,integer) to authenticated;
grant execute on function public.get_participant_leaderboard() to anon, authenticated;

comment on table public.participant_quiz_results is
  'Riwayat hasil kuis peserta MathVerse; 1 jawaban benar bernilai 10 poin.';
