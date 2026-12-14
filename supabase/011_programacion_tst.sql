-- Etapa 11: Módulo Programación TST (agenda del especialista en configuraciones).
-- Ejecutar en el SQL Editor de Supabase antes de usar el apartado Programación TST.
-- Idempotente: puede volver a ejecutarse sin afectar datos existentes.

create table if not exists public.programacion_tst (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos(id) on delete restrict,
  sede_id text references public.sedes(id) on delete set null,
  circuito text,
  sede_nombre text,
  titulo text not null,
  especialista text,
  fecha date not null,
  hora_inicio text not null,                     -- Formato 24h HH:MM (puede ser antes de 09:00 o después de 18:00)
  hora_fin text not null,                        -- Formato 24h HH:MM
  estado text not null default 'Programada',     -- Programada | En curso | Completada | Reprogramada | Cancelada
  notas text,                                    -- Notas simples de texto libre para el especialista
  creado_por text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Misma política de seguridad que el resto de tablas: RLS activo sin permisos públicos
alter table public.programacion_tst enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'programacion_tst'
  loop
    execute format('drop policy %I on public.programacion_tst', pol.policyname);
  end loop;
end $$;

revoke all on table public.programacion_tst from anon, authenticated;

-- Índices para agenda semanal y filtrado por proyecto
create index if not exists idx_prog_tst_proyecto_fecha on public.programacion_tst (proyecto_id, fecha, hora_inicio);
create index if not exists idx_prog_tst_fecha on public.programacion_tst (fecha, hora_inicio);

-- Verificación rápida
select
  (select relrowsecurity from pg_class where oid = 'public.programacion_tst'::regclass) as rls_activo,
  (select count(*) from public.programacion_tst) as total_programaciones;
