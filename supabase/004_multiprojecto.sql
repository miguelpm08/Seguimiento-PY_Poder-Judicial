-- Etapa 4: Arquitectura multi-proyecto en Supabase.
-- Ejecutar en el SQL Editor de Supabase antes de desplegar la versión multi-proyecto.
-- Idempotente: puede volver a ejecutarse sin perder datos existentes.

-- ============================================================================
-- 1. Tabla catálogo de proyectos (1.er identificador)
-- ============================================================================
create table if not exists public.proyectos (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  nombre text not null,
  cliente text,
  codigo_proyecto text,
  jefe_proyecto text,
  gestor_proyecto text,
  descripcion text,
  activo boolean not null default true,
  -- Definición de columnas propias de cada proyecto (clave, etiqueta, tipo, opciones, showInTable)
  campos_personalizados jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Misma política de seguridad que public.sedes: RLS activo sin permisos públicos
alter table public.proyectos enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'proyectos'
  loop
    execute format('drop policy %I on public.proyectos', pol.policyname);
  end loop;
end $$;

revoke all on table public.proyectos from anon, authenticated;

-- ============================================================================
-- 2. Registrar el proyecto inicial "Poder Judicial" con sus 7 campos propios
-- ============================================================================
insert into public.proyectos (
  slug,
  nombre,
  cliente,
  codigo_proyecto,
  descripcion,
  activo,
  campos_personalizados
)
values (
  'poder-judicial',
  'Proyecto Poder Judicial',
  'Poder Judicial del Perú',
  'PJ-ON',
  'Conectividad y migración nacional de sedes del Poder Judicial.',
  true,
  '[
    {"key": "codigo_sede", "label": "Código PJ", "type": "text", "showInTable": true},
    {"key": "corte", "label": "Corte Superior", "type": "text", "showInTable": true},
    {"key": "tipo_sede", "label": "Tipo de Sede", "type": "text", "showInTable": false},
    {"key": "sector", "label": "Sector", "type": "select", "options": ["CENTRO", "SUR", "NORTE", "SELVA"], "showInTable": false},
    {"key": "fecha_programada", "label": "Fecha Programada", "type": "date", "showInTable": true},
    {"key": "tipo_visita", "label": "Tipo de Visita", "type": "select", "options": ["Migración", "Inspección", "Mantenimiento", "Instalación", "Auditoría"], "showInTable": false},
    {"key": "observaciones", "label": "Observaciones", "type": "textarea", "showInTable": false}
  ]'::jsonb
)
on conflict (slug) do nothing;

-- ============================================================================
-- 3. Agregar columnas globales y contenedor JSONB de campos propios en sedes
-- ============================================================================
alter table public.sedes
  add column if not exists proyecto_id uuid references public.proyectos(id) on delete restrict,
  add column if not exists servicio text,
  add column if not exists distrito text,
  add column if not exists sub_estado text,
  add column if not exists jefe_proyecto text,
  add column if not exists gestor_proyecto text,
  add column if not exists codigo_proyecto text,
  add column if not exists codigo_crm text,
  add column if not exists datos_proyecto jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 4. Migrar datos existentes de Poder Judicial sin perder información
-- ============================================================================
do $$
declare
  pj_id uuid;
begin
  select id into pj_id from public.proyectos where slug = 'poder-judicial' limit 1;

  -- Asignar todas las sedes existentes al proyecto Poder Judicial
  update public.sedes
  set proyecto_id = pj_id
  where proyecto_id is null;

  -- Conservar el coordinador previo en gestor_proyecto antes de retirar la columna responsable
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'sedes' and column_name = 'responsable'
  ) then
    execute $q$
      update public.sedes
      set gestor_proyecto = responsable
      where (gestor_proyecto is null or btrim(gestor_proyecto) = '')
        and responsable is not null and btrim(responsable) <> ''
    $q$;
  end if;

  -- Copiar las 7 columnas propias de Poder Judicial a datos_proyecto (sin sobrescribir valores ya migrados)
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'sedes' and column_name = 'codigo_sede'
  ) then
    execute $q$
      update public.sedes
      set datos_proyecto = jsonb_strip_nulls(jsonb_build_object(
        'codigo_sede', nullif(btrim(codigo_sede), ''),
        'corte', nullif(btrim(coalesce(corte, distrito_judicial)), ''),
        'tipo_sede', nullif(btrim(tipo_sede), ''),
        'sector', nullif(btrim(sector), ''),
        'fecha_programada', nullif(btrim(fecha_programada::text), ''),
        'tipo_visita', nullif(btrim(tipo_visita), ''),
        'observaciones', nullif(btrim(observaciones), '')
      )) || coalesce(datos_proyecto, '{}'::jsonb)
      where proyecto_id = $1
    $q$ using pj_id;
  end if;
end $$;

-- Exigir que toda sede/circuito pertenezca a un proyecto
alter table public.sedes
  alter column proyecto_id set not null;

-- Retirar las columnas descartadas (distrito_judicial y responsable)
alter table public.sedes
  drop column if exists distrito_judicial,
  drop column if exists responsable;

-- ============================================================================
-- 5. Índices para filtrado rápido por proyecto y búsqueda por circuito
-- ============================================================================
create index if not exists idx_sedes_proyecto_id on public.sedes (proyecto_id);
create index if not exists idx_sedes_circuito on public.sedes (circuito);

-- Opcional: si confirmas que no existen circuitos duplicados en tus datos actuales,
-- descomenta la línea siguiente para garantizar unicidad de circuito a nivel de base de datos:
-- create unique index if not exists uq_sedes_circuito_no_vacio
--   on public.sedes (btrim(circuito::text))
--   where circuito is not null and btrim(circuito::text) <> '';

-- ============================================================================
-- 6. Verificación rápida
-- ============================================================================
select
  (select count(*) from public.proyectos) as total_proyectos,
  (select count(*) from public.sedes where proyecto_id is not null) as sedes_con_proyecto;
