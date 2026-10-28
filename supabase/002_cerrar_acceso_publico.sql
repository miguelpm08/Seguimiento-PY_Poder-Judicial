-- Etapa 1.4: cerrar el acceso público a la tabla sedes.
-- Ejecutar SOLO después de que la app funcione con SUPABASE_SECRET_KEY (Etapa 1.3).
-- La clave secreta (rol service_role) no se ve afectada: omite RLS y conserva sus permisos.

-- 1. Activar la seguridad por filas
alter table public.sedes enable row level security;

-- 2. Eliminar cualquier política existente (las que permitían leer o escribir con la clave pública)
do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'sedes'
  loop
    execute format('drop policy %I on public.sedes', pol.policyname);
  end loop;
end $$;

-- 3. Quitar permisos a los roles públicos (clave publishable/anon y usuarios autenticados)
revoke all on table public.sedes from anon, authenticated;

-- 4. Verificación: rls_activo = true, politicas = 0, permisos_publicos = 0
select
  (select relrowsecurity from pg_class where oid = 'public.sedes'::regclass) as rls_activo,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'sedes') as politicas,
  (select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and table_name = 'sedes'
       and grantee in ('anon', 'authenticated')) as permisos_publicos;
