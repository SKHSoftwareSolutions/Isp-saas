-- Per-user mutation rate limiting. The table is fully locked down (RLS
-- enabled, zero policies — nobody can query/insert it directly via
-- PostgREST). check_rate_limit() is SECURITY DEFINER, so it runs as the
-- migration owner and bypasses RLS naturally, matching the is_org_member()
-- pattern used elsewhere. It keys strictly on auth.uid() (never a
-- client-supplied user id), so a caller can only ever rate-limit themselves.

create table public.rate_limit_hits (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  action text not null,
  created_at timestamptz not null default now()
);

create index rate_limit_hits_user_action_created_idx
  on public.rate_limit_hits (user_id, action, created_at);

alter table public.rate_limit_hits enable row level security;

create or replace function public.check_rate_limit(
  p_action text,
  p_max int default 30,
  p_window_seconds int default 60
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_count int;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.rate_limit_hits
  where user_id = v_user_id
    and action = p_action
    and created_at < now() - make_interval(secs => p_window_seconds);

  select count(*) into v_count
  from public.rate_limit_hits
  where user_id = v_user_id and action = p_action;

  if v_count >= p_max then
    raise exception 'Too many requests — please wait a moment and try again.';
  end if;

  insert into public.rate_limit_hits (user_id, action) values (v_user_id, p_action);
end;
$$;

grant execute on function public.check_rate_limit(text, int, int) to authenticated;
