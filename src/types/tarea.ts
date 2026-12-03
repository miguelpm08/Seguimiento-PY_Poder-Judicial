export type EstadoTarea = 'Backlog' | 'En Progreso' | 'Bloqueado' | 'Completado';
export type PrioridadTarea = 'Alta' | 'Media' | 'Baja';

export const ESTADOS_TAREA: EstadoTarea[] = [
  'Backlog',
  'En Progreso',
  'Bloqueado',
  'Completado',
];

export const PRIORIDADES_TAREA: PrioridadTarea[] = ['Alta', 'Media', 'Baja'];

export interface UsuarioAsignable {
  usuario: string;
  nombre: string;
  rol: string | null;
}

export interface TareaItem {
  id: string;
  proyectoId: string;
  sedeId?: string;
  circuito?: string;
  sedeNombre?: string;
  titulo: string;
  descripcion?: string;
  estado: EstadoTarea;
  prioridad: PrioridadTarea;
  porcentajeAvance: number; // 0 a 100
  responsableUsuario?: string;
  responsableNombre?: string;
  fechaInicio?: string; // YYYY-MM-DD
  fechaFin?: string; // YYYY-MM-DD
  area?: string;
  orden: number;
  creadoPor?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}
