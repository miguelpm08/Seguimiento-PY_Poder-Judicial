export type EstadoAtencion =
  | 'Programada'
  | 'En curso'
  | 'Atendida'
  | 'Reprogramada'
  | 'Observada'
  | 'Cancelada';

export const ESTADOS_ATENCION: EstadoAtencion[] = [
  'Programada',
  'En curso',
  'Atendida',
  'Reprogramada',
  'Observada',
  'Cancelada',
];

export interface AtencionItem {
  id: string;
  proyectoId: string;
  sedeId: string;
  circuito?: string;
  sedeNombre?: string;
  area: string;
  motivoAtencion: string;
  fechaProgramacion: string; // YYYY-MM-DD
  estado: EstadoAtencion;
  horaInicio?: string; // HH:MM
  horaFin?: string; // HH:MM
  comentarios?: string;
  registradoPor?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}
