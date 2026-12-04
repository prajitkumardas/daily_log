create table if not exists public.user_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  spreadsheet_id text not null check (char_length(spreadsheet_id) between 20 and 200),
  spreadsheet_name text not null,
  spreadsheet_url text not null,
  google_email text not null,
  encrypted_google_tokens text not null,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_connections enable row level security;

revoke all on table public.user_connections from anon, authenticated;

comment on table public.user_connections is
  'Server-managed Google Sheets connections. Browser roles have no direct access.';
