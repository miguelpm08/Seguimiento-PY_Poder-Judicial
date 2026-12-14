export type EstadoTst =
  | 'Programada'
  | 'En curso'
  | 'Completada'
  | 'Reprogramada'
  | 'Cancelada';

export const ESTADOS_TST: EstadoTst[] = [
  'Programada',
  'En curso',
  'Completada',
  'Reprogramada',
  'Cancelada',
];

export interface ProgramacionTstItem {
  id: string;
  proyectoId: string;
  sedeId?: string;
  circuito?: string;
  sedeNombre?: string;
  titulo: string;
  especialista?: string;
  fecha: string; // YYYY-MM-DD
  horaInicio: string; // HH:MM
  horaFin: string; // HH:MM
  estado: EstadoTst;
  notas?: string; // Texto libre simple para el especialista
  creadoPor?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Determina si la actividad está fuera del horario laboral estándar del TST (09:00 a 18:00). */
export function esFueraDeHorarioTst(horaInicio: string, horaFin: string): boolean {
  if (!horaInicio || !horaFin) return false;
  return horaInicio < '09:00' || horaFin > '18:00' || horaFin < horaInicio;
}
