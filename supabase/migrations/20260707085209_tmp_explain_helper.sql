-- Temporary diagnostic helper — used once to EXPLAIN the invoice_balances and
-- public_isp_pages views during the production-hardening pass, then dropped
-- in the very next migration. Not part of the app's permanent schema.
create or replace function public._tmp_explain(p_sql text)
returns setof text
language plpgsql
security definer
set search_path = public
as $$
begin
  return query execute 'explain (analyze, buffers, format text) ' || p_sql;
end;
$$;

grant execute on function public._tmp_explain(text) to service_role;
