-- Etapa 10: Agregar columnas globales "Fecha de alta" y "Proyección alta" en public.sedes.
-- Ejecutar en el SQL Editor de Supabase.

alter table public.sedes
  add column if not exists fecha_alta date,
  add column if not exists proyeccion_alta date;

-- Verificación rápida
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'sedes'
  and column_name in ('fecha_alta', 'proyeccion_alta');
