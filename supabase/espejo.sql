-- Acceso de SOLO LECTURA para el espejo en Google Sheets (Apps Script).
-- El script se da de alta una vez con un código de un solo uso y genera su propio secreto,
-- que solo se guarda en las propiedades privadas del script. Aquí solo queda su hash.
create table if not exists public.espejo (
  id int primary key default 1 check (id = 1),
  codigo_hash text,
  secreto_hash text,
  intentos int not null default 0,
  creado timestamptz not null default now()
);
alter table public.espejo enable row level security; -- sin políticas: nadie la lee desde la API

create or replace function public.espejo_registrar(codigo text, secreto text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare r public.espejo;
begin
  select * into r from public.espejo where id = 1 for update;
  if r.id is null or r.codigo_hash is null or r.secreto_hash is not null or r.intentos >= 5 then return false; end if;
  if length(coalesce(secreto, '')) < 40 then raise exception 'secreto demasiado corto'; end if;
  if crypt(codigo, r.codigo_hash) <> r.codigo_hash then
    update public.espejo set intentos = intentos + 1 where id = 1;
    return false;
  end if;
  update public.espejo set secreto_hash = crypt(secreto, gen_salt('bf', 10)), codigo_hash = null where id = 1;
  return true;
end $$;

create or replace function public.espejo_datos(secreto text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare h text;
begin
  select secreto_hash into h from public.espejo where id = 1;
  if h is null or crypt(coalesce(secreto, ''), h) <> h then raise exception 'no autorizado'; end if;
  return jsonb_build_object(
    'config', (select data from public.config where id = 1),
    'movimientos', coalesce((select jsonb_agg(jsonb_build_object('fecha', fecha, 'concepto', concepto, 'importe', importe, 'tipo', tipo, 'quien', quien, 'categoria', categoria, 'bote', bote, 'nota', nota) order by fecha, created_at, id) from public.movimientos), '[]'::jsonb),
    'saldos', coalesce((select jsonb_agg(jsonb_build_object('mes', mes, 'clave', clave, 'valor', valor) order by mes, clave) from public.saldos), '[]'::jsonb)
  );
end $$;

revoke all on function public.espejo_registrar(text, text) from public;
revoke all on function public.espejo_datos(text) from public;
grant execute on function public.espejo_registrar(text, text) to anon, authenticated;
grant execute on function public.espejo_datos(text) to anon, authenticated;
