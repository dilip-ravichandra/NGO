-- At most ONE database admin. To hand admin access to someone else, demote the current admin first.
create unique index if not exists profiles_one_admin on public.profiles ((true)) where role in ('ADMIN', 'SUPER_ADMIN');

-- Make the Foundation owner the admin (after they have an account; use their e-mail):
-- update public.profiles set role = 'SUPER_ADMIN' where email = 'OWNER-EMAIL';
