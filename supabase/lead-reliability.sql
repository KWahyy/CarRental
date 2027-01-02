begin;
alter table public.quote_requests
 add column if not exists submission_key text,
 add column if not exists vehicle_slug text,
 add column if not exists handoff_method text,
 add column if not exists delivery_city text,
 add column if not exists notification_type text,
 add column if not exists notification_attempts integer not null default 0,
 add column if not exists retry_after timestamptz;
create unique index if not exists quote_submission_once on public.quote_requests(submission_key);
create index if not exists quote_retry_due on public.quote_requests(retry_after) where retry_after is not null;
-- Only website requests explicitly enqueued after this migration are eligible.
create or replace function public.claim_lead_notifications() returns setof public.quote_requests
language sql security definer set search_path=public,pg_temp as $$
 update public.quote_requests q set notification_attempts=q.notification_attempts+1,
 retry_after=now()+interval '10 minutes'
 where q.id in (select id from public.quote_requests
 where submission_key is not null and notification_status in ('pending','failed') and retry_after<=now()
 and notification_attempts<5 order by retry_after limit 5 for update skip locked)
 returning q.*
$$;
revoke all on function public.claim_lead_notifications from public, anon, authenticated;
grant execute on function public.claim_lead_notifications to service_role;
commit;
