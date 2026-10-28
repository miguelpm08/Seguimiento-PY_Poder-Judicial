// Roles asignados en Supabase Auth (app_metadata.role); el usuario no puede modificarlos
export type Rol = 'admin' | 'editor' | 'lector';

export const ROLES_VALIDOS: Rol[] = ['admin', 'editor', 'lector'];

export interface UsuarioSesion {
  usuario: string;
  nombre: string;
  rol: Rol;
}

// Permisos por rol: se usan en la API (autoridad real) y en la pantalla (solo para ocultar botones)
export const puedeEditar = (rol?: Rol) => rol === 'admin' || rol === 'editor';
export const puedeCrear = (rol?: Rol) => rol === 'admin';
