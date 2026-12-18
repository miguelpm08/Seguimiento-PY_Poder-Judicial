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

export interface SubtareaItem {
  id: string;
  texto: string;
  completada: boolean;
  creadoPor?: string;
  fecha?: string;
}

const NOTAS_PREFIX = '__NOTAS_V1__:';
const TAREA_DATA_V2_PREFIX = '__TAREA_DATA_V2__:';

function normalizeNotasArray(raw: unknown, fallbackAutor: string, fallbackFecha?: string): NotaTarea[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((n) => n && typeof n.texto === 'string' && n.texto.trim())
    .map((n, idx) => ({
      id: typeof n.id === 'string' ? n.id : `nota-${idx}`,
      autor: typeof n.autor === 'string' && n.autor.trim() ? n.autor.trim() : fallbackAutor,
      usuario: typeof n.usuario === 'string' ? n.usuario : undefined,
      fecha: typeof n.fecha === 'string' ? n.fecha : fallbackFecha || new Date().toISOString(),
      texto: n.texto.trim(),
    }));
}

function normalizeSubtareasArray(raw: unknown): SubtareaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s) => s && typeof s.texto === 'string' && s.texto.trim())
    .map((s, idx) => ({
      id: typeof s.id === 'string' ? s.id : `sub-${idx}`,
      texto: s.texto.trim(),
      completada: Boolean(s.completada),
      creadoPor: typeof s.creadoPor === 'string' ? s.creadoPor : undefined,
      fecha: typeof s.fecha === 'string' ? s.fecha : undefined,
    }));
}

export function parseTareaData(
  descripcion?: string,
  fallbackAutor = 'Usuario',
  fallbackFecha?: string
): { notas: NotaTarea[]; subtareas: SubtareaItem[] } {
  const raw = (descripcion || '').trim();
  if (!raw) return { notas: [], subtareas: [] };

  if (raw.startsWith(TAREA_DATA_V2_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(TAREA_DATA_V2_PREFIX.length));
      if (parsed && typeof parsed === 'object') {
        return {
          notas: normalizeNotasArray(parsed.notas, fallbackAutor, fallbackFecha),
          subtareas: normalizeSubtareasArray(parsed.subtareas),
        };
      }
    } catch {
      // Si el JSON estuviera corrupto, se muestra como nota simple sin perder texto
    }
  }

  if (raw.startsWith(NOTAS_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(NOTAS_PREFIX.length));
      if (Array.isArray(parsed)) {
        return {
          notas: normalizeNotasArray(parsed, fallbackAutor, fallbackFecha),
          subtareas: [],
        };
      }
    } catch {
      // Si el JSON estuviera corrupto, lo mostramos como nota simple sin perder texto
    }
  }

  return {
    notas: [
      {
        id: 'nota-inicial',
        autor: fallbackAutor,
        fecha: fallbackFecha || new Date().toISOString(),
        texto: raw,
      },
    ],
    subtareas: [],
  };
}

export function parseNotasTarea(
  descripcion?: string,
  fallbackAutor = 'Usuario',
  fallbackFecha?: string
): NotaTarea[] {
  return parseTareaData(descripcion, fallbackAutor, fallbackFecha).notas;
}

export function parseSubtareasTarea(descripcion?: string): SubtareaItem[] {
  return parseTareaData(descripcion).subtareas;
}

export function serializeNotasTarea(notas: NotaTarea[]): string {
  if (notas.length === 0) return '';
  return `${NOTAS_PREFIX}${JSON.stringify(notas)}`;
}

export function serializeTareaData(notas: NotaTarea[], subtareas: SubtareaItem[]): string {
  if (notas.length === 0 && subtareas.length === 0) return '';
  if (subtareas.length === 0) return `${NOTAS_PREFIX}${JSON.stringify(notas)}`;
  return `${TAREA_DATA_V2_PREFIX}${JSON.stringify({ notas, subtareas })}`;
}

export function notasToPlainText(descripcion?: string): string {
  const { notas, subtareas } = parseTareaData(descripcion);
  const parts = [...notas.map((n) => n.texto), ...subtareas.map((s) => s.texto)];
  return parts.join(' • ');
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
