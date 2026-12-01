-- Etapa 6: Unificar "Corte Superior", "Código PJ" y "Nombre" dentro de la columna "title" (Nombre)
-- para el proyecto Poder Judicial, y retirar las 2 columnas propias ("corte" y "codigo_sede").
-- Idempotente: si se vuelve a ejecutar no duplica el texto.

do $$
declare
  pj_id uuid;
begin
  select id into pj_id from public.proyectos where slug = 'poder-judicial' limit 1;
  if pj_id is null then
    raise exception 'No se encontró el proyecto poder-judicial';
  end if;

  -- 1. Unir Corte Superior + Código PJ + Nombre en title y limpiar esas 2 claves de datos_proyecto
  update public.sedes
  set
    title = concat_ws(
      ' - ',
      nullif(btrim(datos_proyecto->>'corte'), ''),
      nullif(btrim(datos_proyecto->>'codigo_sede'), ''),
      nullif(btrim(title), '')
    ),
    datos_proyecto = coalesce(datos_proyecto, '{}'::jsonb) - 'corte' - 'codigo_sede',
    updated_at = now()
  where proyecto_id = pj_id
    and (
      datos_proyecto ? 'corte'
      or datos_proyecto ? 'codigo_sede'
    );

  -- 2. Quitar "codigo_sede" y "corte" de campos_personalizados del proyecto Poder Judicial
  update public.proyectos
  set
    campos_personalizados = coalesce(
      (
        select jsonb_agg(elem)
        from jsonb_array_elements(campos_personalizados) as elem
        where elem->>'key' not in ('codigo_sede', 'corte')
      ),
      '[]'::jsonb
    ),
    updated_at = now()
  where id = pj_id;
end $$;

-- 3. Retirar también las columnas heredadas de la tabla sedes
alter table public.sedes
  drop column if exists corte,
  drop column if exists codigo_sede;

-- Verificación rápida: 10 ejemplos del nuevo Nombre unificado
select
  circuito,
  title as nombre_unificado
from public.sedes
where proyecto_id = (select id from public.proyectos where slug = 'poder-judicial' limit 1)
order by id asc
limit 10;
