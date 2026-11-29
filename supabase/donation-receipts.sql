-- Verified donations and receipts. Run once, after schema.sql, admin-email-2step.sql and donations.sql.
-- Supabase -> SQL Editor -> paste -> Run. Safe to run again.
-- Rules:
--   * a donation made through the website always starts PENDING;
--   * only an administrator who has checked the bank statement can make it successful, and a receipt number is created only then;
--   * nobody, not even an administrator's browser, can edit the donations table directly;
--   * every change of status is written to donation_events.

-- ---------- columns ----------
alter table public.donations
  add column if not exists reference      text,                      -- our own reference, shown in the UPI payment note
  add column if not exists message        text check (char_length(message) <= 500),
  add column if not exists claimed_amount numeric(12,2),             -- what the donor said; "amount" becomes what the bank shows
  add column if not exists reject_reason  text check (char_length(reject_reason) <= 300),
  add column if not exists verified_at    timestamptz,
  add column if not exists verified_by    uuid references public.profiles on delete set null,
  add column if not exists receipt_at     timestamptz;
create unique index if not exists donations_reference_unique on public.donations (reference) where reference is not null;
-- One bank reference can be waiting or successful only once. A rejected claim (for example a typing mistake) may be sent again.
drop index if exists public.donations_utr_unique;
create unique index if not exists donations_utr_live_unique on public.donations (utr) where utr is not null and status <> 'FAILED';

-- ---------- history of every status change ----------
create table if not exists public.donation_events (
  id          bigint generated always as identity primary key,
  donation_id uuid not null references public.donations on delete restrict,
  at          timestamptz not null default now(),
  actor       uuid,
  old_status  text,
  new_status  text not null,
  amount      numeric(12,2) not null,
  note        text
);
alter table public.donation_events enable row level security;
revoke all on public.donation_events from anon, authenticated;
grant select on public.donation_events to authenticated;
drop policy if exists "staff read donation history" on public.donation_events;
create policy "staff read donation history" on public.donation_events for select to authenticated using (public.is_admin());

create or replace function public.log_donation_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.donation_events (donation_id, actor, old_status, new_status, amount, note)
    values (new.id, auth.uid(), case when tg_op = 'UPDATE' then old.status end, new.status, new.amount, new.reject_reason);
  end if;
  return null;
end $$;
drop trigger if exists donation_status_log on public.donations;
create trigger donation_status_log after insert or update on public.donations for each row execute function public.log_donation_status();

-- ---------- a receipted donation can no longer be changed ----------
create or replace function public.protect_receipted_donation() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.receipt_no is not null then raise exception 'a donation with a receipt cannot be deleted'; end if;
    return old;
  end if;
  if old.receipt_no is not null and
     (new.receipt_no is distinct from old.receipt_no or new.amount is distinct from old.amount or new.donor_name is distinct from old.donor_name
      or new.donor_email is distinct from old.donor_email or new.donor_phone is distinct from old.donor_phone or new.donor_pan is distinct from old.donor_pan
      or new.utr is distinct from old.utr or new.reference is distinct from old.reference or new.method is distinct from old.method
      or new.created_at is distinct from old.created_at) then
    raise exception 'a receipted donation cannot be edited';
  end if;
  return new;
end $$;
drop trigger if exists donation_protect on public.donations;
create trigger donation_protect before update or delete on public.donations for each row execute function public.protect_receipted_donation();

-- ---------- the browser may only read ----------
revoke insert, update, delete on public.donations from anon, authenticated;
drop policy if exists "admin update" on public.donations;

-- ---------- receipt numbers: financial year in India, never reused ----------
create or replace function public.next_receipt_no() returns text language sql security definer set search_path = '' as $$
  with d as (select (now() at time zone 'Asia/Kolkata')::date as today),
       y as (select case when extract(month from today) >= 4 then extract(year from today)::int else extract(year from today)::int - 1 end as start from d)
  select 'GIGF/' || start || '-' || lpad(((start + 1) % 100)::text, 2, '0') || '/' || lpad(nextval('public.receipt_seq')::text, 5, '0') from y;
$$;
revoke execute on function public.next_receipt_no() from public, anon, authenticated;

-- ---------- donor: "I have paid" -> waiting to be checked ----------
drop function if exists public.submit_upi_donation(text, numeric, text, text, text, text);
create or replace function public.submit_upi_donation(p_reference text, p_amount numeric, p_utr text, p_name text, p_phone text, p_pan text default null, p_message text default null)
returns public.donations language plpgsql security definer set search_path = '' as $$
declare r public.donations; mail text; phone text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10); pan text := upper(nullif(btrim(coalesce(p_pan, '')), ''));
begin
  select email into mail from public.profiles where id = auth.uid();
  if mail is null then raise exception 'please log in'; end if;
  if p_reference is null or p_reference !~ '^GIGF[A-HJ-NP-Z2-9]{10}$' then raise exception 'bad donation reference'; end if;
  if p_amount is null or p_amount < 10 or p_amount > 500000 or p_amount <> round(p_amount, 2) then raise exception 'amount out of range'; end if;
  if p_utr is null or p_utr !~ '^[0-9]{12}$' then raise exception 'the UPI reference has 12 digits'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'please give your name'; end if;
  if phone !~ '^[6-9][0-9]{9}$' then raise exception 'please give a 10-digit mobile number'; end if;
  if pan is not null and pan !~ '^[A-Z]{5}[0-9]{4}[A-Z]$' then raise exception 'please check the PAN'; end if;
  perform pg_advisory_xact_lock(hashtext('donation:' || auth.uid()::text));   -- two quick clicks cannot slip past the limits
  if (select count(*) from public.donations where user_id = auth.uid() and status = 'PENDING') >= 5 then raise exception 'too many payments are still waiting to be checked'; end if;
  if (select count(*) from public.donations where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then raise exception 'too many payments reported today'; end if;
  insert into public.donations (user_id, donor_name, donor_email, donor_phone, donor_pan, program, amount, claimed_amount, method, status, utr, reference, message, source)
  values (auth.uid(), left(btrim(p_name), 80), mail, phone, pan, 'Foundation mission', p_amount, p_amount, 'UPI', 'PENDING', p_utr, p_reference, nullif(left(btrim(coalesce(p_message, '')), 500), ''), 'UPI_DIRECT')
  returning * into r;
  return r;
end $$;
revoke execute on function public.submit_upi_donation(text, numeric, text, text, text, text, text) from public, anon;
grant execute on function public.submit_upi_donation(text, numeric, text, text, text, text, text) to authenticated;

-- ---------- staff: confirm (with the amount seen in the bank) or reject ----------
drop function if exists public.verify_donation(uuid, boolean);
create or replace function public.verify_donation(target uuid, ok boolean, p_bank_amount numeric default null, p_reason text default null)
returns public.donations language plpgsql security definer set search_path = '' as $$
declare r public.donations;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select * into r from public.donations where id = target for update;     -- a second click waits, then finds it no longer pending
  if r.id is null or r.status <> 'PENDING' then raise exception 'this payment is no longer pending'; end if;
  if ok then
    if p_bank_amount is null or p_bank_amount <= 0 or p_bank_amount > 10000000 then raise exception 'enter the amount shown in the bank statement'; end if;
    update public.donations set status = 'CAPTURED', amount = round(p_bank_amount, 2), receipt_no = public.next_receipt_no(), receipt_at = now(), verified_at = now(), verified_by = auth.uid(), reject_reason = null
    where id = target returning * into r;
  else
    update public.donations set status = 'FAILED', reject_reason = nullif(left(btrim(coalesce(p_reason, '')), 300), ''), verified_at = now(), verified_by = auth.uid()
    where id = target returning * into r;
  end if;
  return r;
end $$;
revoke execute on function public.verify_donation(uuid, boolean, numeric, text) from public, anon;
grant execute on function public.verify_donation(uuid, boolean, numeric, text) to authenticated;

-- ---------- staff: money received outside the website ----------
create or replace function public.add_offline_donation(p_name text, p_email text, p_phone text, p_program text, p_amount numeric, p_method text, p_note text)
returns public.donations language plpgsql security definer set search_path = '' as $$
declare r public.donations;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 10000000 then raise exception 'amount missing'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'donor name missing'; end if;
  insert into public.donations (donor_name, donor_email, donor_phone, program, amount, method, status, source, note, receipt_no, receipt_at, verified_at, verified_by)
  values (left(btrim(p_name), 80), lower(left(coalesce(p_email, ''), 254)), left(p_phone, 20), left(p_program, 80), round(p_amount, 2), left(p_method, 40), 'CAPTURED', 'OFFLINE', left(p_note, 300), public.next_receipt_no(), now(), now(), auth.uid())
  returning * into r;
  return r;
end $$;
revoke execute on function public.add_offline_donation(text, text, text, text, numeric, text, text) from public, anon;
grant execute on function public.add_offline_donation(text, text, text, text, numeric, text, text) to authenticated;

-- ---------- receipt files: private; staff create them once; the donor can read only their own ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 3145728, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "receipt staff add" on storage.objects;
create policy "receipt staff add" on storage.objects for insert to authenticated with check (
  bucket_id = 'receipts' and public.is_admin()
  and exists (select 1 from public.donations d where storage.objects.name = d.id::text || '.pdf' and d.receipt_no is not null));
drop policy if exists "receipt owner or staff read" on storage.objects;
create policy "receipt owner or staff read" on storage.objects for select to authenticated using (
  bucket_id = 'receipts' and (public.is_admin()
  or exists (select 1 from public.donations d where storage.objects.name = d.id::text || '.pdf' and d.user_id = (select auth.uid()))));
-- there is deliberately no update or delete policy: an issued receipt cannot be replaced from a browser

-- ---------- fix: the old rule made guests' messages fail, because checking it needed read access to donations ----------
create or replace function public.owns_donation(d uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.donations where id = d and user_id = auth.uid());
$$;
grant execute on function public.owns_donation(uuid) to anon, authenticated;
drop policy if exists "anyone sends" on public.tickets;
create policy "anyone sends" on public.tickets for insert to anon, authenticated with check (donation_id is null or public.owns_donation(donation_id));

-- ---------- slow down automated spam on the public forms ----------
create or replace function public.limit_tickets() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.tickets where created_at > now() - interval '1 hour') >= 60 then raise exception 'too many messages just now, please try again later or phone us'; end if;
  if new.email is not null and new.email <> '' and (select count(*) from public.tickets where email = new.email and created_at > now() - interval '1 hour') >= 5 then raise exception 'too many messages from this address, please try again later'; end if;
  return new;
end $$;
drop trigger if exists ticket_limit on public.tickets;
create trigger ticket_limit before insert on public.tickets for each row execute function public.limit_tickets();

alter table public.subscribers add column if not exists created_at timestamptz not null default now();
create or replace function public.limit_subscribers() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.subscribers where created_at > now() - interval '1 hour') >= 100 then raise exception 'please try again later'; end if;
  return new;
end $$;
drop trigger if exists subscriber_limit on public.subscribers;
create trigger subscriber_limit before insert on public.subscribers for each row execute function public.limit_subscribers();

-- ---------- functions that only triggers should run ----------
revoke execute on function public.audit_change() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_donation_status() from public, anon, authenticated;
revoke execute on function public.protect_receipted_donation() from public, anon, authenticated;
revoke execute on function public.limit_tickets() from public, anon, authenticated;
revoke execute on function public.limit_subscribers() from public, anon, authenticated;
revoke execute on function public.private_settings() from public, anon;
grant execute on function public.private_settings() to authenticated;
