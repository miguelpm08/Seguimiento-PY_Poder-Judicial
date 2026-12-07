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

export interface NotaTarea {
  id: string;
  autor: string;
  usuario?: string;
  fecha: string; // ISO timestamp
  texto: string;
}

const NOTAS_PREFIX = '__NOTAS_V1__:';

export function parseNotasTarea(
  descripcion?: string,
  fallbackAutor = 'Usuario',
  fallbackFecha?: string
): NotaTarea[] {
  const raw = (descripcion || '').trim();
  if (!raw) return [];

  if (raw.startsWith(NOTAS_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(NOTAS_PREFIX.length));
      if (Array.isArray(parsed)) {
        return parsed
          .filter((n) => n && typeof n.texto === 'string' && n.texto.trim())
          .map((n, idx) => ({
            id: typeof n.id === 'string' ? n.id : `nota-${idx}`,
            autor: typeof n.autor === 'string' && n.autor.trim() ? n.autor.trim() : fallbackAutor,
            usuario: typeof n.usuario === 'string' ? n.usuario : undefined,
            fecha: typeof n.fecha === 'string' ? n.fecha : fallbackFecha || new Date().toISOString(),
            texto: n.texto.trim(),
          }));
      }
    } catch {
      // Si el JSON estuviera corrupto, lo mostramos como nota simple sin perder texto
    }
  }

  return [
    {
      id: 'nota-inicial',
      autor: fallbackAutor,
      fecha: fallbackFecha || new Date().toISOString(),
      texto: raw,
    },
  ];
}

export function serializeNotasTarea(notas: NotaTarea[]): string {
  if (notas.length === 0) return '';
  return `${NOTAS_PREFIX}${JSON.stringify(notas)}`;
}

export function notasToPlainText(descripcion?: string): string {
  const notas = parseNotasTarea(descripcion);
  if (notas.length === 0) return '';
  return notas.map((n) => n.texto).join(' • ');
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
