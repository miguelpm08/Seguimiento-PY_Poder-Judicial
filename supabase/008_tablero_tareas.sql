-- Etapa 8: Tablero Backlog & Cronograma por Proyecto (tipo Trello / Jira / Gantt).
-- Ejecutar en el SQL Editor de Supabase antes de usar el módulo Tablero / Cronograma.
-- Idempotente: puede volver a ejecutarse sin afectar datos existentes.

create table if not exists public.tareas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos(id) on delete restrict,
  sede_id text references public.sedes(id) on delete set null,
  circuito text,
  sede_nombre text,
  titulo text not null,
  descripcion text,
  estado text not null default 'Backlog',        -- Backlog | En Progreso | Bloqueado | Completado
  prioridad text not null default 'Media',       -- Alta | Media | Baja
  porcentaje_avance integer not null default 0 check (porcentaje_avance >= 0 and porcentaje_avance <= 100),
  responsable_usuario text,
  responsable_nombre text,
  fecha_inicio date,
  fecha_fin date,
  area text,
  orden integer not null default 0,
  creado_por text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Misma política de seguridad que el resto de tablas: RLS activo sin permisos públicos
alter table public.tareas enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'tareas'
  loop
    execute format('drop policy %I on public.tareas', pol.policyname);
  end loop;
end $$;

revoke all on table public.tareas from anon, authenticated;

-- Índices para tablero, filtros por responsable y cronograma
create index if not exists idx_tareas_proyecto_id on public.tareas (proyecto_id);
create index if not exists idx_tareas_estado on public.tareas (proyecto_id, estado, orden);
create index if not exists idx_tareas_fechas on public.tareas (proyecto_id, fecha_inicio, fecha_fin);
create index if not exists idx_tareas_responsable on public.tareas (responsable_usuario);

-- Verificación rápida
select
  (select relrowsecurity from pg_class where oid = 'public.tareas'::regclass) as rls_activo,
  (select count(*) from public.tareas) as total_tareas;
