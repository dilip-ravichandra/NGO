/**
 * The database rules, tested on a real Postgres engine (PGlite) with the repository's own SQL files.
 * Supabase's `auth` and `storage` schemas are stood in by the few things those files use.
 * Run: npm run test:db
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const sql = (name) => fs.readFileSync(new URL('../../../supabase/' + name, import.meta.url), 'utf8');
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create table auth.sessions (id uuid primary key, user_id uuid);
  create table auth.mfa_amr_claims (session_id uuid, authentication_method text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
`;
const FILES = ['schema.sql', 'admin-email-2step.sql', 'volunteers.sql', 'donations.sql', 'gallery.sql', 'articles.sql', 'donation-receipts.sql', 'notifications.sql'];

const db = new PGlite();
const ADMIN_SESSION = '11111111-1111-4111-8111-111111111111';
const people = {};

async function signUp(email, name) {
  const r = await db.query('insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id', [email, JSON.stringify({ name, role: 'donor' })]);
  return r.rows[0].id;
}
/** run as a visitor: null = not signed in */
async function as(who, text, params = []) {
  const claims = who === 'admin' ? { sub: people.admin, session_id: ADMIN_SESSION, amr: [{ method: 'password' }] }
    : who === 'adminNoCode' ? { sub: people.admin, session_id: '22222222-2222-4222-8222-222222222222', amr: [{ method: 'password' }] }
      : who ? { sub: people[who], amr: [{ method: 'password' }] } : {};
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(claims)]);
  await db.exec('set role ' + (who ? 'authenticated' : 'anon'));
  try { return await db.query(text, params); } finally { await db.exec('reset role'); }
}
const refuses = (promise, pattern) => assert.rejects(promise, pattern);
let n = 0;
const reference = () => { n++; return 'GIGFTEST' + 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(n / 24) % 24] + 'ABCDEFGHJKLMNPQRSTUVWXYZ'[n % 24] + 'XXXX'; };
const utr = (i) => String(100000000000 + i);
const submit = (who, o = {}) => as(who, 'select * from public.submit_upi_donation($1,$2,$3,$4,$5,$6,$7)',
  [o.reference ?? reference(), o.amount ?? 500, o.utr ?? utr(n), o.name ?? 'Asha Rao', o.phone ?? '9876543210', o.pan ?? null, o.message ?? null]);
const verify = (who, id, ok, amount = null, reason = null) => as(who, 'select * from public.verify_donation($1,$2,$3,$4)', [id, ok, amount, reason]);

test.before(async () => {
  await db.exec(SUPABASE_STUB);
  for (const f of FILES) await db.exec(sql(f));
  people.donor = await signUp('donor@test.invalid', 'Asha');
  people.other = await signUp('other@test.invalid', 'Bela');
  people.third = await signUp('third@test.invalid', 'Chitra');
  people.admin = await signUp('admin@test.invalid', 'Admin');
  await db.query("update public.profiles set role = 'SUPER_ADMIN' where id = $1", [people.admin]);
  await db.query("insert into public.admin_verified values ($1, $2, now() + interval '1 hour')", [ADMIN_SESSION, people.admin]);
});

let first;

test('the new script can be run again without harm', async () => {
  await db.exec(sql('donation-receipts.sql'));
  await db.exec(sql('notifications.sql'));
});

test('a guest cannot report a payment or read donations', async () => {
  await refuses(submit(null), /permission denied/);
  await refuses(as(null, 'select * from public.donations'), /permission denied/);
});

test('a reported payment is only PENDING, has no receipt, and uses the account e-mail', async () => {
  first = (await submit('donor', { amount: 1000, message: "'); drop table public.donations; -- <script>", pan: 'abcde1234f' })).rows[0];
  assert.equal(first.status, 'PENDING');
  assert.equal(first.receipt_no, null);
  assert.equal(first.donor_email, 'donor@test.invalid');
  assert.equal(first.donor_pan, 'ABCDE1234F');
  assert.equal(first.message, "'); drop table public.donations; -- <script>", 'stored as plain text');
});

test('a donor cannot mark their own donation successful by any route', async () => {
  await refuses(as('donor', "update public.donations set status = 'CAPTURED' where id = $1", [first.id]), /permission denied/);
  await refuses(as('donor', "insert into public.donations (donor_name, donor_email, program, amount, status) values ('x','x@y.zz','p',1,'CAPTURED')"), /permission denied/);
  await refuses(as('donor', 'delete from public.donations where id = $1', [first.id]), /permission denied/);
  await refuses(verify('donor', first.id, true, 1000), /not allowed/);
  await refuses(as('donor', 'select public.next_receipt_no()'), /permission denied/);
  await refuses(as('donor', "select public.add_offline_donation('Me','','', 'x', 100, 'Cash', '')"), /not allowed/);
});

test('an admin password without the e-mailed code is not enough', async () => {
  await refuses(verify('adminNoCode', first.id, true, 1000), /not allowed/);
});

test('bad input is refused', async () => {
  await refuses(submit('other', { amount: 5 }), /amount out of range/);
  await refuses(submit('other', { amount: 600000 }), /amount out of range/);
  await refuses(submit('other', { utr: '12345' }), /12 digits/);
  await refuses(submit('other', { reference: 'abc' }), /bad donation reference/);
  await refuses(submit('other', { phone: '12345' }), /mobile/);
  await refuses(submit('other', { name: ' ' }), /name/);
  await refuses(submit('other', { pan: 'WRONG' }), /PAN/);
});

test('the same bank reference or donation reference cannot be used twice', async () => {
  await refuses(submit('other', { utr: first.utr }), /duplicate key/);
  await refuses(submit('other', { reference: first.reference, utr: utr(900) }), /duplicate key/);
});

test('one person cannot see another person\'s donation', async () => {
  assert.equal((await as('other', 'select * from public.donations')).rows.length, 0);
  assert.equal((await as('donor', 'select * from public.donations')).rows.length, 1);
});

test('at most five payments can be waiting', async () => {
  for (let i = 0; i < 5; i++) await submit('third', { utr: utr(500 + i) });
  await refuses(submit('third', { utr: utr(506) }), /still waiting/);
});

test('approval needs the bank amount, then issues one receipt number', async () => {
  await refuses(verify('admin', first.id, true), /amount shown in the bank/);
  const r = (await verify('admin', first.id, true, 900)).rows[0];
  assert.equal(r.status, 'CAPTURED');
  assert.match(r.receipt_no, /^GIGF\/\d{4}-\d{2}\/\d{5}$/);
  assert.equal(Number(r.amount), 900, 'the bank amount wins');
  assert.equal(Number(r.claimed_amount), 1000, 'what the donor claimed is kept');
  assert.equal(r.verified_by, people.admin);
  await refuses(verify('admin', first.id, true, 900), /no longer pending/);
  await refuses(verify('admin', first.id, false), /no longer pending/);
  first = r;
});

test('a receipted donation cannot be edited, even directly in the database', async () => {
  await refuses(as('admin', 'update public.donations set amount = 1 where id = $1', [first.id]), /permission denied/);
  await refuses(db.query('update public.donations set amount = 1 where id = $1', [first.id]), /cannot be edited/);
  await refuses(db.query("update public.donations set receipt_no = 'GIGF/1' where id = $1", [first.id]), /cannot be edited/);
  await refuses(db.query('delete from public.donations where id = $1', [first.id]), /cannot be deleted|violates foreign key/);
});

test('a rejected claim gets no receipt and may be sent again', async () => {
  const a = (await submit('other', { utr: utr(700) })).rows[0];
  const r = (await verify('admin', a.id, false, null, 'not in the statement')).rows[0];
  assert.equal(r.status, 'FAILED');
  assert.equal(r.receipt_no, null);
  assert.equal((await submit('other', { utr: utr(700) })).rows[0].status, 'PENDING');
});

test('receipt numbers are never repeated, including offline gifts', async () => {
  const off = (await as('admin', "select * from public.add_offline_donation('Suresh','', '9876500000', 'Cow Protection', 2500, 'Cash', 'n')")).rows[0];
  assert.notEqual(off.receipt_no, first.receipt_no);
  const all = (await db.query('select receipt_no from public.donations where receipt_no is not null')).rows.map((r) => r.receipt_no);
  assert.equal(new Set(all).size, all.length);
});

test('every status change is recorded and only staff can read the history', async () => {
  const mine = (await as('admin', 'select old_status, new_status, actor from public.donation_events where donation_id = $1 order by id', [first.id])).rows;
  assert.deepEqual(mine.map((e) => [e.old_status, e.new_status]), [[null, 'PENDING'], ['PENDING', 'CAPTURED']]);
  assert.equal(mine[1].actor, people.admin);
  assert.equal((await as('donor', 'select * from public.donation_events')).rows.length, 0);
  await refuses(as('admin', 'delete from public.donation_events'), /permission denied/);
});

test('receipt files: staff create once, only the owner and staff can read, nobody replaces', async () => {
  const file = first.id + '.pdf', add = "insert into storage.objects (bucket_id, name) values ('receipts', $1)";
  await refuses(as('donor', add, [file]), /row-level security/);
  await refuses(as('admin', add, ['00000000-0000-4000-8000-000000000000.pdf']), /row-level security/);
  await as('admin', add, [file]);
  await refuses(as('admin', add, [file]), /duplicate key/);
  const see = "select name from storage.objects where bucket_id = 'receipts'";
  assert.equal((await as('donor', see)).rows.length, 1);
  assert.equal((await as('other', see)).rows.length, 0);
  assert.equal((await as(null, see)).rows.length, 0);
  assert.equal((await as('admin', "update storage.objects set name = 'x.pdf' where bucket_id = 'receipts' returning *")).rows.length, 0);
  assert.equal((await as('donor', "delete from storage.objects where bucket_id = 'receipts' returning *")).rows.length, 0);
});

test('e-mails: waiting notice, then exactly one receipt e-mail carrying the donation id', async () => {
  const rows = (await db.query("select to_email, subject, donation_id from public.notification_queue where to_email = 'donor@test.invalid' order by id")).rows;
  assert.equal(rows.length, 2);
  assert.match(rows[0].subject, /awaiting verification/);
  assert.match(rows[1].subject, /receipt GIGF/);
  assert.equal(rows[1].donation_id, first.id);
  await refuses(as('donor', 'select * from public.notification_queue'), /permission denied/);
});

test('the receipt stamp and other private settings are closed to the public', async () => {
  await db.query(`update public.site_settings set private_data = '{"receiptStamp":"data:image/png;base64,AAAA"}'`);
  await refuses(as(null, 'select private_data from public.site_settings'), /permission denied/);
  await refuses(as('donor', 'select private_data from public.site_settings'), /permission denied/);
  assert.equal((await as('donor', 'select public.private_settings() as p')).rows[0].p, null);
  assert.ok((await as('admin', 'select public.private_settings() as p')).rows[0].p.receiptStamp);
  await refuses(as(null, 'select public.private_settings()'), /permission denied/);
});

test('the contact form slows down repeated messages from one address', async () => {
  const send = () => as(null, "insert into public.tickets (category, name, email, message) values ('CONTACT','x','spam@test.invalid','hello there friend')");
  for (let i = 0; i < 5; i++) await send();
  await refuses(send(), /too many messages/);
});
