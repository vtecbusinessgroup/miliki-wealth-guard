-- MILIKI is free for everyone: remove the server-side transaction cap.
drop trigger if exists trg_enforce_transaction_limit on public.transactions;
drop function if exists public.fn_enforce_transaction_limit();

-- Compatibility for cached/older app builds: every account counts as fully unlocked.
alter table public.profiles alter column plan set default 'financial_free';
alter table public.profiles alter column subscription_active set default true;
alter table public.profiles alter column subscription_expires_at set default '2099-12-31T00:00:00Z';

update public.profiles
set plan = 'financial_free',
    subscription_active = true,
    subscription_expires_at = '2099-12-31T00:00:00Z';
