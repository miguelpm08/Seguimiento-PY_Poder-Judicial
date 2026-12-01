<<-- Etapa 5: Histórico de Atenciones por Proyecto y Circuito.
-- Ejecutar en el SQL Editor de Supabase antes de desplegar la vista de Histórico de Atenciones.
-- Idempotente: puede volver a ejecutarse sin afectar datos existentes.

create table if not exists public.atenciones (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos(id) on delete restrict,
  sede_id text not null references public.sedes(id) on delete cascade,
  circuito text,
  sede_nombre text,
  area text not null,
  motivo_atencion text not null,
  fecha_programacion date not null,
  estado text not null default 'Programada',
  hora_inicio text,
  hora_fin text,
  comentarios text,
  registrado_por text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Misma política de seguridad que public.sedes y public.proyectos: RLS activo sin permisos públicos
alter table public.atenciones enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'atenciones'
  loop
    execute format('drop policy %I on public.atenciones', pol.policyname);
  end loop;
end $$;

revoke all on table public.atenciones from anon, authenticated;

-- Índices para consultas rápidas por proyecto, circuito y fecha
create index if not exists idx_atenciones_proyecto_id on public.atenciones (proyecto_id);
create index if not exists idx_atenciones_sede_id on public.atenciones (sede_id);
create index if not exists idx_atenciones_fecha on public.atenciones (fecha_programacion desc, created_at desc);

-- Verificación rápida
select
  (select relrowsecurity from pg_class where oid = 'public.atenciones'::regclass) as rls_activo,
  (select count(*) from public.atenciones) as total_atenciones;
