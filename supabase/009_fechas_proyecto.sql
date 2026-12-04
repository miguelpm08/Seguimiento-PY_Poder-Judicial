-- Etapa 9: Agregar fecha de inicio y fecha fin a la tabla public.proyectos
-- para mostrarlas en la Ficha Ejecutiva del Resumen general y editarlas en Configuración.

alter table public.proyectos
  add column if not exists fecha_inicio date,
  add column if not exists fecha_fin date;

-- Verificación rápida
select id, nombre, codigo_proyecto, fecha_inicio, fecha_fin
from public.proyectos
order by created_at asc;
