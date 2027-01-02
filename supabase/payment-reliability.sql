begin;
-- CRM bookkeeping only. No charge or processor calls.
alter table public.invoice_payments add column if not exists entry_key uuid;
create unique index if not exists manual_entry_once on public.invoice_payments(entry_key);
create or replace function public.record_manual_receipt(
 p_invoice uuid,p_key uuid,p_amount numeric,p_at timestamptz,
 p_method text,p_reference text,p_actor uuid,p_expected numeric
) returns public.invoices language plpgsql security definer set search_path=public,pg_temp as $$
declare
 inv public.invoices;
 prior public.invoice_payments;
 paid numeric(12,2);
begin
 if not exists(select 1 from public.admin_profiles where user_id=p_actor and role in ('manager','owner')) then
   raise exception 'Manager required';
 end if;
 select * into strict inv from public.invoices where id=p_invoice for update;
 if p_key is null or p_at is null or p_amount is null or p_amount<=0 or round(p_amount,2)<>p_amount then
   raise exception 'Invalid receipt';
 end if;
 select * into prior from public.invoice_payments where entry_key=p_key;
 if found then
   if (prior.invoice_id,prior.amount,prior.method,prior.reference,prior.paid_at,prior.created_by)
      is distinct from (p_invoice,p_amount,p_method,p_reference,p_at,p_actor) then
     raise exception 'Receipt already saved. Refresh the invoice.';
   end if;
   return inv;
 end if;
 if inv.status in ('void','draft','refunded') or inv.amount_paid is distinct from p_expected then
   raise exception 'Invoice changed. Refresh before recording a payment.';
 end if;
 paid:=inv.amount_paid+p_amount;
 if paid>inv.subtotal then raise exception 'Payment exceeds outstanding rental balance'; end if;
 insert into public.invoice_payments(invoice_id,amount,method,reference,paid_at,created_by,entry_key)
 values(p_invoice,p_amount,p_method,p_reference,p_at,p_actor,p_key);
 update public.invoices set amount_paid=paid,payment_method=p_method,payment_reference=p_reference,
   status=case when paid=subtotal then 'paid' else 'partially_paid' end,
   paid_at=case when paid=subtotal then p_at else null end
   where id=p_invoice returning * into inv;
 insert into public.invoice_events(invoice_id,event_type,detail,metadata,created_by)
 values(p_invoice,'payment_recorded','Payment recorded: $'||p_amount,
   jsonb_build_object('method',p_method,'reference',p_reference,'payment_date',p_at,'entry_key',p_key),p_actor);
 return inv;
end $$;
revoke all on function public.record_manual_receipt from public,anon,authenticated;
grant execute on function public.record_manual_receipt to service_role;
commit;
