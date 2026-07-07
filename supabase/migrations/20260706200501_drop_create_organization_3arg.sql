-- `create or replace function` only replaces a function when the argument
-- list matches exactly — adding p_owner_cnic created a second overload
-- instead of replacing the original, leaving a stale 3-arg version that
-- silently skips owner_cnic. Drop it so only the 4-arg version remains.

drop function if exists public.create_organization (text, text, text);
