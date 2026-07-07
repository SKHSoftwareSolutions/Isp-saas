-- Drops the diagnostic helper from 20260707085209_tmp_explain_helper.sql,
-- used once to EXPLAIN invoice_balances and public_isp_pages during the
-- production-hardening pass. Not part of the app's permanent schema.
drop function if exists public._tmp_explain(text);
