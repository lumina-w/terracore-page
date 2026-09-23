-- TerraCore landing: #demo lead form storage
-- Run once in the Supabase SQL editor (or via `supabase db push`).
-- The Vercel function (api/lead.ts) writes with the service_role key, so RLS stays ON
-- and no anon/public policy is granted: only the server can read or write.

create table if not exists public.terracore_leads (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  nombre           text not null,
  email            text not null,
  whatsapp         text not null,
  empresa          text not null,
  region           text not null,
  tamano_operacion text not null,
  tipo_consulta    text not null,
  fuente           text,
  user_agent       text,
  ip               text
);

alter table public.terracore_leads enable row level security;

create index if not exists terracore_leads_created_at_idx
  on public.terracore_leads (created_at desc);
