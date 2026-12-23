-- JARVIS short-lived, single-use approval ticket storage.
-- Only server routes using the Supabase service role may access this table.
create table if not exists public.jarvis_approval_tickets (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_fingerprint text not null,
  action_type text not null check (action_type in ('tool', 'update', 'delete')),
  target text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists jarvis_approval_tickets_user_expiry_idx
  on public.jarvis_approval_tickets (user_id, expires_at);

alter table public.jarvis_approval_tickets enable row level security;
-- Intentionally no anon/authenticated policies. Service-role access only.
