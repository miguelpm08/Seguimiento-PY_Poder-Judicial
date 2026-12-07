// Roles asignados en Supabase Auth (app_metadata.role); el usuario no puede modificarlos
export type Rol = 'admin' | 'editor' | 'lector';

export const ROLES_VALIDOS: Rol[] = ['admin', 'editor', 'lector'];

export interface UsuarioSesion {
  usuario: string;
  nombre: string;
  rol: Rol;
  // null o undefined = acceso a todos los proyectos; string[] = solo a los UUID listados
  proyectosPermitidos?: string[] | null;
}

// Permisos por rol: se usan en la API (autoridad real) y en la pantalla (solo para ocultar botones)
export const puedeEditar = (rol?: Rol) => rol === 'admin' || rol === 'editor';
export const puedeCrear = (rol?: Rol) => rol === 'admin';

export const proyectosPermitidosDe = (usuario: UsuarioSesion): string[] | null => {
  if (usuario.rol === 'admin') return null;
  if (!Array.isArray(usuario.proyectosPermitidos)) return null;
  return usuario.proyectosPermitidos;
};

export const puedeVerProyecto = (usuario: UsuarioSesion, proyectoId: string): boolean => {
  const permitidos = proyectosPermitidosDe(usuario);
  if (permitidos === null) return true;
  return permitidos.includes(proyectoId);
};
