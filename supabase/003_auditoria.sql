-- Etapa 3: auditoría de cambios.
-- La app guarda en updated_by el usuario que creó o modificó la sede por última vez
-- (updated_at ya existe y la app lo actualiza en cada guardado).

alter table public.sedes add column if not exists updated_by text;

-- Verificación: debe devolver una fila con updated_by
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'sedes' and column_name in ('updated_at', 'updated_by');
