-- FINANZAS VA · esquema de la base de datos (Supabase / Postgres)
create extension if not exists pgcrypto;

create table if not exists public.miembros (email text primary key);

create table if not exists public.config (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.movimientos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  concepto text,
  importe numeric(12,2) not null check (importe > 0),
  tipo text not null check (tipo in ('gasto','ingreso','meta')),
  quien text not null check (quien in ('a','v','c')),
  categoria text,
  bote text,
  nota text,
  autor uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists movimientos_fecha_idx on public.movimientos (fecha desc);

create table if not exists public.saldos (
  mes text not null,
  clave text not null,
  valor numeric(14,2) not null,
  primary key (mes, clave)
);

-- Solo los emails de la tabla miembros pueden leer y escribir
create or replace function public.es_miembro() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

alter table public.miembros enable row level security;
alter table public.config enable row level security;
alter table public.movimientos enable row level security;
alter table public.saldos enable row level security;

drop policy if exists "miembros leen" on public.miembros;
create policy "miembros leen" on public.miembros for select to authenticated using (public.es_miembro());
drop policy if exists "miembros config" on public.config;
create policy "miembros config" on public.config for all to authenticated using (public.es_miembro()) with check (public.es_miembro());
drop policy if exists "miembros movimientos" on public.movimientos;
create policy "miembros movimientos" on public.movimientos for all to authenticated using (public.es_miembro()) with check (public.es_miembro());
drop policy if exists "miembros saldos" on public.saldos;
create policy "miembros saldos" on public.saldos for all to authenticated using (public.es_miembro()) with check (public.es_miembro());

-- Sincronización en tiempo real
do $$ begin
  begin alter publication supabase_realtime add table public.movimientos; exception when others then null; end;
  begin alter publication supabase_realtime add table public.saldos; exception when others then null; end;
  begin alter publication supabase_realtime add table public.config; exception when others then null; end;
end $$;
