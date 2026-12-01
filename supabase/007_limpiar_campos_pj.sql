-- Etapa 7: Retirar Fecha Programada, Tipo de Visita y Observaciones de Poder Judicial
-- (reemplazados por el módulo Histórico de Atenciones), dejando solo Tipo de Sede y Sector
-- en el bloque "Información adicional".

do $$
declare
  pj_id uuid;
begin
  select id into pj_id from public.proyectos where slug = 'poder-judicial' limit 1;
  if pj_id is null then
    raise exception 'No se encontró el proyecto poder-judicial';
  end if;

  -- 1. Limpiar las 3 claves retiradas de datos_proyecto en las sedes de Poder Judicial
  update public.sedes
  set
    datos_proyecto = coalesce(datos_proyecto, '{}'::jsonb) - 'fecha_programada' - 'tipo_visita' - 'observaciones',
    updated_at = now()
  where proyecto_id = pj_id
    and (
      datos_proyecto ? 'fecha_programada'
      or datos_proyecto ? 'tipo_visita'
      or datos_proyecto ? 'observaciones'
    );

  -- 2. Quitar esos 3 campos de campos_personalizados del proyecto Poder Judicial
  update public.proyectos
  set
    campos_personalizados = coalesce(
      (
        select jsonb_agg(elem)
        from jsonb_array_elements(campos_personalizados) as elem
        where elem->>'key' not in ('fecha_programada', 'tipo_visita', 'observaciones')
      ),
      '[]'::jsonb
    ),
    updated_at = now()
  where id = pj_id;
end $$;

-- 3. Retirar también las columnas heredadas ya sustituidas de public.sedes
alter table public.sedes
  drop column if exists fecha_programada,
  drop column if exists tipo_visita,
  drop column if exists observaciones;

-- Verificación rápida: deben quedar solo tipo_sede y sector en Poder Judicial
select nombre, campos_personalizados
from public.proyectos
where slug = 'poder-judicial';
