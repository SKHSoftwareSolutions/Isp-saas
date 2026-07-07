-- record_payment previously had no server-side overpayment check — only the
-- Next.js server action validated amountPaisa <= balancePaisa, so any
-- authenticated org member calling this RPC directly (bypassing the app)
-- could push an invoice's paid total past its amount, leaving
-- invoice_balances with a negative balance_paisa. Postgres is the trusted
-- boundary in this project (RLS + these functions), not the app layer, so
-- the guard belongs here too.
create or replace function public.record_payment(
  p_org_id uuid,
  p_invoice_id uuid,
  p_amount_paisa bigint,
  p_method text
)
returns table (payment_id uuid, reconnected boolean, client_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id uuid;
  v_receipt_number integer;
  v_invoice public.invoices%rowtype;
  v_paid_so_far bigint;
  v_paid_paisa bigint;
  v_client public.clients%rowtype;
  v_reconnect boolean := false;
  v_auto_reconnect boolean;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'Not a member of this organization';
  end if;

  if p_amount_paisa <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_invoice from public.invoices where id = p_invoice_id and org_id = p_org_id;
  if v_invoice.id is null then
    raise exception 'Invoice not found in this organization';
  end if;

  select coalesce(sum(amount_paisa), 0) into v_paid_so_far from public.payments where invoice_id = p_invoice_id;
  if v_paid_so_far + p_amount_paisa > v_invoice.amount_paisa then
    raise exception 'Payment of % paisa would exceed the remaining balance of % paisa', p_amount_paisa, v_invoice.amount_paisa - v_paid_so_far;
  end if;

  update public.organizations
  set next_receipt_number = next_receipt_number + 1
  where id = p_org_id
  returning next_receipt_number - 1 into v_receipt_number;

  insert into public.payments (org_id, invoice_id, amount_paisa, method, receipt_number)
  values (p_org_id, p_invoice_id, p_amount_paisa, p_method, v_receipt_number)
  returning id into v_payment_id;

  select coalesce(sum(amount_paisa), 0) into v_paid_paisa from public.payments where invoice_id = p_invoice_id;

  select * into v_client from public.clients where id = v_invoice.client_id;
  select auto_reconnect_on_payment into v_auto_reconnect from public.organizations where id = p_org_id;

  if v_paid_paisa >= v_invoice.amount_paisa and v_client.status = 'suspended' and v_auto_reconnect then
    update public.clients set status = 'active' where id = v_client.id;
    insert into public.activity (org_id, type, message)
    values (p_org_id, 'new', v_client.name || ' automatically reconnected after full payment');
    v_reconnect := true;
  end if;

  return query select v_payment_id, v_reconnect, v_invoice.client_id;
end;
$$;

grant execute on function public.record_payment (uuid, uuid, bigint, text) to authenticated;
