import 'server-only';
import { SedeItem } from '../types/sede';
import { CampoPersonalizado, ProyectoItem, TipoCampoPersonalizado } from '../types/proyecto';
import { AtencionItem, EstadoAtencion } from '../types/atencion';
import {
  EstadoTarea,
  NotaTarea,
  PrioridadTarea,
  SubtareaItem,
  TareaItem,
  parseNotasTarea,
  parseTareaData,
  serializeNotasTarea,
  serializeTareaData,
} from '../types/tarea';
import { EstadoTst, ProgramacionTstItem } from '../types/programacionTst';

// Credenciales solo del servidor (.env.local o variables de la plataforma); nunca llegan al navegador.
// Las tablas proyectos y sedes tienen RLS sin permisos públicos: solo la clave secreta puede leer y escribir.
function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('Faltan las variables SUPABASE_URL y SUPABASE_SECRET_KEY en el servidor.');
  }
  return { url, key };
}

function supabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const { key } = supabaseConfig();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    ...extra,
  };
}

async function supabaseError(res: Response, action: string): Promise<Error> {
  const detail = await res.text().catch(() => '');
  return new Error(`Supabase ${action} falló (${res.status}): ${detail || res.statusText}`);
}

// ============================================================================
// PROYECTOS
// ============================================================================

interface ProyectoRow {
  id: string;
  slug: string;
  nombre: string;
  cliente?: string | null;
  codigo_proyecto?: string | null;
  jefe_proyecto?: string | null;
  gestor_proyecto?: string | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  descripcion?: string | null;
  activo?: boolean | null;
  campos_personalizados?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}

const TIPOS_CAMPO_VALIDOS: TipoCampoPersonalizado[] = ['text', 'date', 'select', 'textarea'];

export function sanitizeCamposPersonalizados(raw: unknown): CampoPersonalizado[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: CampoPersonalizado[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawKey = typeof obj.key === 'string' ? obj.key.trim().toLowerCase() : '';
    const key = rawKey.replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    const label = typeof obj.label === 'string' ? obj.label.trim() : '';
    if (!key || !label || seen.has(key)) continue;
    seen.add(key);

    const type: TipoCampoPersonalizado =
      typeof obj.type === 'string' && TIPOS_CAMPO_VALIDOS.includes(obj.type as TipoCampoPersonalizado)
        ? (obj.type as TipoCampoPersonalizado)
        : 'text';

    const options =
      type === 'select' && Array.isArray(obj.options)
        ? obj.options
            .map((o) => (typeof o === 'string' ? o.trim() : ''))
            .filter(Boolean)
        : undefined;

    result.push({
      key,
      label,
      type,
      ...(options && options.length > 0 ? { options } : {}),
      showInTable: Boolean(obj.showInTable),
    });
  }

  return result;
}

export function normalizeProyectoRow(row: ProyectoRow): ProyectoItem {
  return {
    id: String(row.id),
    slug: row.slug,
    nombre: row.nombre,
    cliente: row.cliente || '',
    codigoProyecto: row.codigo_proyecto || '',
    jefeProyecto: row.jefe_proyecto || '',
    gestorProyecto: row.gestor_proyecto || '',
    fechaInicio: row.fecha_inicio || '',
    fechaFin: row.fecha_fin || '',
    descripcion: row.descripcion || '',
    activo: row.activo !== false,
    camposPersonalizados: sanitizeCamposPersonalizados(row.campos_personalizados),
    createdAt: row.created_at || undefined,
    updatedAt: row.updated_at || undefined,
    updatedBy: row.updated_by || undefined,
  };
}

export async function getProyectosFromSupabase(incluirInactivos = false): Promise<ProyectoItem[]> {
  const filtro = incluirInactivos ? '' : '&activo=eq.true';
  const url = `${supabaseConfig().url}/rest/v1/proyectos?select=*${filtro}&order=created_at.asc`;

  const res = await fetch(url, {
    headers: supabaseHeaders({ Accept: 'application/json' }),
    cache: 'no-store',
  });

  if (!res.ok) throw await supabaseError(res, 'consulta de proyectos');

  const rows: ProyectoRow[] = (await res.json()) || [];
  return rows.map(normalizeProyectoRow);
}

export interface ProyectoInput {
  nombre: string;
  slug?: string;
  cliente?: string;
  codigoProyecto?: string;
  jefeProyecto?: string;
  gestorProyecto?: string;
  fechaInicio?: string;
  fechaFin?: string;
  descripcion?: string;
  activo?: boolean;
  camposPersonalizados?: CampoPersonalizado[];
}

function buildSlug(nombre: string, slug?: string): string {
  const base = (slug || nombre)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || `proyecto-${Date.now()}`;
}

export async function createProyectoInSupabase(
  fields: ProyectoInput,
  creadoPor: string
): Promise<ProyectoItem> {
  const url = `${supabaseConfig().url}/rest/v1/proyectos`;
  const now = new Date().toISOString();

  const body = {
    slug: buildSlug(fields.nombre, fields.slug),
    nombre: fields.nombre.trim(),
    cliente: fields.cliente?.trim() || null,
    codigo_proyecto: fields.codigoProyecto?.trim() || null,
    jefe_proyecto: fields.jefeProyecto?.trim() || null,
    gestor_proyecto: fields.gestorProyecto?.trim() || null,
    fecha_inicio: fields.fechaInicio?.trim() || null,
    fecha_fin: fields.fechaFin?.trim() || null,
    descripcion: fields.descripcion?.trim() || null,
    activo: fields.activo !== false,
    campos_personalizados: sanitizeCamposPersonalizados(fields.camposPersonalizados ?? []),
    updated_at: now,
    updated_by: creadoPor,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'creación de proyecto');

  const created = await res.json();
  return normalizeProyectoRow(created?.[0]);
}

export async function updateProyectoInSupabase(
  id: string,
  fields: Partial<ProyectoInput>,
  actualizadoPor: string
): Promise<ProyectoItem> {
  const url = `${supabaseConfig().url}/rest/v1/proyectos?id=eq.${encodeURIComponent(id)}`;

  const body: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    updated_by: actualizadoPor,
  };

  if (fields.nombre !== undefined) body.nombre = fields.nombre.trim();
  if (fields.cliente !== undefined) body.cliente = fields.cliente.trim() || null;
  if (fields.codigoProyecto !== undefined) body.codigo_proyecto = fields.codigoProyecto.trim() || null;
  if (fields.jefeProyecto !== undefined) body.jefe_proyecto = fields.jefeProyecto.trim() || null;
  if (fields.gestorProyecto !== undefined) body.gestor_proyecto = fields.gestorProyecto.trim() || null;
  if (fields.fechaInicio !== undefined) body.fecha_inicio = fields.fechaInicio.trim() || null;
  if (fields.fechaFin !== undefined) body.fecha_fin = fields.fechaFin.trim() || null;
  if (fields.descripcion !== undefined) body.descripcion = fields.descripcion.trim() || null;
  if (fields.activo !== undefined) body.activo = Boolean(fields.activo);
  if (fields.camposPersonalizados !== undefined) {
    body.campos_personalizados = sanitizeCamposPersonalizados(fields.camposPersonalizados);
  }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'actualización de proyecto');

  const updated = await res.json();
  if (!Array.isArray(updated) || updated.length === 0) {
    throw new Error(`Supabase no encontró el proyecto con id ${id} para actualizar`);
  }
  return normalizeProyectoRow(updated[0]);
}

// ============================================================================
// SEDES / CIRCUITOS
// ============================================================================

interface SedeRow {
  id: string | number;
  proyecto_id?: string | null;
  circuito?: string | number | null;
  title?: string | null;
  direccion?: string | null;
  servicio?: string | null;
  distrito?: string | null;
  provincia?: string | null;
  departamento?: string | null;
  coordenadas?: string | null;
  estado?: string | null;
  sub_estado?: string | null;
  jefe_proyecto?: string | null;
  gestor_proyecto?: string | null;
  codigo_proyecto?: string | null;
  codigo_crm?: string | null;
  fecha_alta?: string | null;
  proyeccion_alta?: string | null;
  mrc?: number | string | null;
  datos_proyecto?: Record<string, unknown> | null;
  // Columnas heredadas de PJ (solo lectura de respaldo si datos_proyecto no tuviera aún la clave)
  codigo_sede?: string | null;
  corte?: string | null;
  tipo_sede?: string | null;
  sector?: string | null;
  fecha_programada?: string | null;
  tipo_visita?: string | null;
  observaciones?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}

function sanitizeDatosProyecto(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim();
    if (!key || v === null || v === undefined) continue;
    const str = String(v).trim();
    if (str) result[key] = str;
  }
  return result;
}

export function normalizeSupabaseRow(row: SedeRow): SedeItem {
  const datosProyecto = sanitizeDatosProyecto(row.datos_proyecto);

  // Respaldo transparente si existen valores heredados de tipo_sede o sector aún no copiados
  const legacyFallbacks: [string, string | null | undefined][] = [
    ['tipo_sede', row.tipo_sede],
    ['sector', row.sector],
  ];
  for (const [key, val] of legacyFallbacks) {
    if (!datosProyecto[key] && val && String(val).trim()) {
      datosProyecto[key] = String(val).trim();
    }
  }

  return {
    id: String(row.id),
    proyectoId: row.proyecto_id ? String(row.proyecto_id) : '',
    circuito: row.circuito ? String(row.circuito) : '',
    title: row.title || 'Circuito sin nombre',
    direccion: row.direccion || '',
    servicio: row.servicio || '',
    distrito: row.distrito || '',
    provincia: row.provincia || '',
    departamento: row.departamento || 'Lima',
    coordenadas: row.coordenadas || '',
    estado: (row.estado || 'Pendiente') as SedeItem['estado'],
    subEstado: row.sub_estado || '',
    jefeProyecto: row.jefe_proyecto || '',
    gestorProyecto: row.gestor_proyecto || '',
    codigoProyecto: row.codigo_proyecto || '',
    codigoCrm: row.codigo_crm || '',
    fechaAlta: row.fecha_alta || '',
    proyeccionAlta: row.proyeccion_alta || '',
    mrc: row.mrc !== undefined && row.mrc !== null && row.mrc !== '' ? Number(row.mrc) : undefined,
    datosProyecto,
    lastModified: row.updated_at || row.created_at || undefined,
    updatedBy: row.updated_by || undefined,
  };
}

// Supabase entrega como máximo 1.000 filas por consulta; se piden bloques hasta traer todos los registros
const FILAS_POR_BLOQUE = 1000;

function buildProyectoFilter(proyectoId?: string, allowedProyectoIds?: string[] | null): string {
  if (proyectoId && proyectoId !== 'all') {
    return `&proyecto_id=eq.${encodeURIComponent(proyectoId)}`;
  }
  if (Array.isArray(allowedProyectoIds)) {
    if (allowedProyectoIds.length === 0) return '&proyecto_id=is.null';
    return `&proyecto_id=in.(${allowedProyectoIds.map(encodeURIComponent).join(',')})`;
  }
  return '';
}

export async function getSedesFromSupabase(
  proyectoId?: string,
  allowedProyectoIds?: string[] | null
): Promise<SedeItem[]> {
  if (Array.isArray(allowedProyectoIds) && allowedProyectoIds.length === 0) return [];
  const rows: SedeRow[] = [];
  const filtroProyecto = buildProyectoFilter(proyectoId, allowedProyectoIds);

  for (let offset = 0; ; offset += FILAS_POR_BLOQUE) {
    const url = `${supabaseConfig().url}/rest/v1/sedes?select=*${filtroProyecto}&order=id.asc&limit=${FILAS_POR_BLOQUE}&offset=${offset}`;
    const res = await fetch(url, {
      headers: supabaseHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });

    if (!res.ok) throw await supabaseError(res, 'consulta de sedes');

    const bloque: SedeRow[] = (await res.json()) || [];
    rows.push(...bloque);
    if (bloque.length < FILAS_POR_BLOQUE) break;
  }

  return rows.map(normalizeSupabaseRow);
}

export async function updateSedeInSupabase(
  id: string,
  fields: Partial<SedeItem>,
  actualizadoPor: string,
  allowedProyectoIds?: string[] | null
): Promise<SedeItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const url = `${supabaseConfig().url}/rest/v1/sedes?id=eq.${encodeURIComponent(id)}${scope}`;

  const body: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    updated_by: actualizadoPor,
  };

  if (fields.proyectoId !== undefined) body.proyecto_id = fields.proyectoId;
  if (fields.circuito !== undefined) body.circuito = fields.circuito.trim() || null;
  if (fields.title !== undefined) body.title = fields.title.trim();
  if (fields.direccion !== undefined) body.direccion = fields.direccion.trim() || null;
  if (fields.servicio !== undefined) body.servicio = fields.servicio.trim() || null;
  if (fields.distrito !== undefined) body.distrito = fields.distrito.trim() || null;
  if (fields.provincia !== undefined) body.provincia = fields.provincia.trim() || null;
  if (fields.departamento !== undefined) body.departamento = fields.departamento.trim() || null;
  if (fields.coordenadas !== undefined) body.coordenadas = fields.coordenadas.trim() || null;
  if (fields.estado !== undefined) body.estado = fields.estado;
  if (fields.subEstado !== undefined) body.sub_estado = fields.subEstado.trim() || null;
  if (fields.jefeProyecto !== undefined) body.jefe_proyecto = fields.jefeProyecto.trim() || null;
  if (fields.gestorProyecto !== undefined) body.gestor_proyecto = fields.gestorProyecto.trim() || null;
  if (fields.codigoProyecto !== undefined) body.codigo_proyecto = fields.codigoProyecto.trim() || null;
  if (fields.codigoCrm !== undefined) body.codigo_crm = fields.codigoCrm.trim() || null;
  if (fields.fechaAlta !== undefined) body.fecha_alta = fields.fechaAlta.trim() || null;
  if (fields.proyeccionAlta !== undefined) body.proyeccion_alta = fields.proyeccionAlta.trim() || null;
  if (fields.mrc !== undefined) body.mrc = fields.mrc === null ? null : Number(fields.mrc);
  if (fields.datosProyecto !== undefined) {
    body.datos_proyecto = sanitizeDatosProyecto(fields.datosProyecto);
  }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'actualización de circuito');

  const updated = await res.json();
  if (!Array.isArray(updated) || updated.length === 0) {
    throw new Error(`Supabase no encontró el registro con id ${id} para actualizar`);
  }
  return normalizeSupabaseRow(updated[0]);
}

export async function createSedeInSupabase(
  fields: Partial<SedeItem> & { proyectoId: string },
  creadoPor: string
): Promise<SedeItem> {
  const url = `${supabaseConfig().url}/rest/v1/sedes`;

  const body: Record<string, unknown> = {
    id: String(Date.now()),
    proyecto_id: fields.proyectoId,
    circuito: fields.circuito?.trim() || null,
    title: fields.title?.trim() || 'Nuevo Circuito',
    direccion: fields.direccion?.trim() || null,
    servicio: fields.servicio?.trim() || null,
    distrito: fields.distrito?.trim() || null,
    provincia: fields.provincia?.trim() || null,
    departamento: fields.departamento?.trim() || 'Lima',
    coordenadas: fields.coordenadas?.trim() || null,
    estado: fields.estado || 'Pendiente',
    sub_estado: fields.subEstado?.trim() || null,
    jefe_proyecto: fields.jefeProyecto?.trim() || null,
    gestor_proyecto: fields.gestorProyecto?.trim() || null,
    codigo_proyecto: fields.codigoProyecto?.trim() || null,
    codigo_crm: fields.codigoCrm?.trim() || null,
    fecha_alta: fields.fechaAlta?.trim() || null,
    proyeccion_alta: fields.proyeccionAlta?.trim() || null,
    datos_proyecto: sanitizeDatosProyecto(fields.datosProyecto ?? {}),
    updated_by: creadoPor,
  };
  if (fields.mrc !== undefined && !Number.isNaN(Number(fields.mrc))) {
    body.mrc = Number(fields.mrc);
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'creación de circuito');

  const created = await res.json();
  return normalizeSupabaseRow(created?.[0] ?? (body as unknown as SedeRow));
}

// ============================================================================
// HISTÓRICO DE ATENCIONES
// ============================================================================

interface AtencionRow {
  id: string;
  proyecto_id: string;
  sede_id: string;
  circuito?: string | null;
  sede_nombre?: string | null;
  area: string;
  motivo_atencion: string;
  fecha_programacion: string;
  estado?: string | null;
  hora_inicio?: string | null;
  hora_fin?: string | null;
  comentarios?: string | null;
  registrado_por?: string | null;
  updated_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export function normalizeAtencionRow(row: AtencionRow): AtencionItem {
  return {
    id: String(row.id),
    proyectoId: String(row.proyecto_id),
    sedeId: String(row.sede_id),
    circuito: row.circuito || '',
    sedeNombre: row.sede_nombre || '',
    area: row.area || '',
    motivoAtencion: row.motivo_atencion || '',
    fechaProgramacion: row.fecha_programacion || '',
    estado: (row.estado || 'Programada') as EstadoAtencion,
    horaInicio: row.hora_inicio || '',
    horaFin: row.hora_fin || '',
    comentarios: row.comentarios || '',
    registradoPor: row.registrado_por || undefined,
    updatedBy: row.updated_by || undefined,
    createdAt: row.created_at || undefined,
    updatedAt: row.updated_at || undefined,
  };
}

export async function getAtencionesFromSupabase(filters?: {
  proyectoId?: string;
  sedeId?: string;
  allowedProyectoIds?: string[] | null;
}): Promise<AtencionItem[]> {
  if (Array.isArray(filters?.allowedProyectoIds) && filters.allowedProyectoIds.length === 0) {
    return [];
  }
  const rows: AtencionRow[] = [];
  const filtroProyecto = buildProyectoFilter(filters?.proyectoId, filters?.allowedProyectoIds);
  const filtroSede = filters?.sedeId ? `&sede_id=eq.${encodeURIComponent(filters.sedeId)}` : '';
  const filtro = `${filtroProyecto}${filtroSede}`;

  for (let offset = 0; ; offset += FILAS_POR_BLOQUE) {
    const url = `${supabaseConfig().url}/rest/v1/atenciones?select=*${filtro}&order=fecha_programacion.desc,created_at.desc&limit=${FILAS_POR_BLOQUE}&offset=${offset}`;
    const res = await fetch(url, {
      headers: supabaseHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });

    if (!res.ok) throw await supabaseError(res, 'consulta de atenciones');

    const bloque: AtencionRow[] = (await res.json()) || [];
    rows.push(...bloque);
    if (bloque.length < FILAS_POR_BLOQUE) break;
  }

  return rows.map(normalizeAtencionRow);
}

export interface AtencionInput {
  proyectoId: string;
  sedeId: string;
  circuito?: string;
  sedeNombre?: string;
  area: string;
  motivoAtencion: string;
  fechaProgramacion: string;
  estado?: EstadoAtencion;
  horaInicio?: string;
  horaFin?: string;
  comentarios?: string;
}

export async function createAtencionInSupabase(
  fields: AtencionInput,
  registradoPor: string
): Promise<AtencionItem> {
  const url = `${supabaseConfig().url}/rest/v1/atenciones`;
  const now = new Date().toISOString();

  const body = {
    proyecto_id: fields.proyectoId,
    sede_id: fields.sedeId,
    circuito: fields.circuito?.trim() || null,
    sede_nombre: fields.sedeNombre?.trim() || null,
    area: fields.area.trim(),
    motivo_atencion: fields.motivoAtencion.trim(),
    fecha_programacion: fields.fechaProgramacion,
    estado: fields.estado || 'Programada',
    hora_inicio: fields.horaInicio?.trim() || null,
    hora_fin: fields.horaFin?.trim() || null,
    comentarios: fields.comentarios?.trim() || null,
    registrado_por: registradoPor,
    updated_by: registradoPor,
    updated_at: now,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'creación de atención');

  const created = await res.json();
  return normalizeAtencionRow(created?.[0]);
}

export async function updateAtencionInSupabase(
  id: string,
  fields: Partial<AtencionInput>,
  actualizadoPor: string,
  allowedProyectoIds?: string[] | null
): Promise<AtencionItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const url = `${supabaseConfig().url}/rest/v1/atenciones?id=eq.${encodeURIComponent(id)}${scope}`;

  const body: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    updated_by: actualizadoPor,
  };

  if (fields.area !== undefined) body.area = fields.area.trim();
  if (fields.motivoAtencion !== undefined) body.motivo_atencion = fields.motivoAtencion.trim();
  if (fields.fechaProgramacion !== undefined) body.fecha_programacion = fields.fechaProgramacion;
  if (fields.estado !== undefined) body.estado = fields.estado;
  if (fields.horaInicio !== undefined) body.hora_inicio = fields.horaInicio.trim() || null;
  if (fields.horaFin !== undefined) body.hora_fin = fields.horaFin.trim() || null;
  if (fields.comentarios !== undefined) body.comentarios = fields.comentarios.trim() || null;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'actualización de atención');

  const updated = await res.json();
  if (!Array.isArray(updated) || updated.length === 0) {
    throw new Error(`Supabase no encontró la atención con id ${id} para actualizar`);
  }
  return normalizeAtencionRow(updated[0]);
}

export async function deleteAtencionInSupabase(id: string): Promise<void> {
  const url = `${supabaseConfig().url}/rest/v1/atenciones?id=eq.${encodeURIComponent(id)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: supabaseHeaders(),
  });
  if (!res.ok) throw await supabaseError(res, 'eliminación de atención');
}

// ============================================================================
// TABLERO BACKLOG & CRONOGRAMA (TAREAS)
// ============================================================================

interface TareaRow {
  id: string;
  proyecto_id: string;
  sede_id?: string | null;
  circuito?: string | null;
  sede_nombre?: string | null;
  titulo: string;
  descripcion?: string | null;
  estado?: string | null;
  prioridad?: string | null;
  porcentaje_avance?: number | null;
  responsable_usuario?: string | null;
  responsable_nombre?: string | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  area?: string | null;
  orden?: number | null;
  creado_por?: string | null;
  updated_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export function normalizeTareaRow(row: TareaRow): TareaItem {
  const pct =
    typeof row.porcentaje_avance === 'number' && !Number.isNaN(row.porcentaje_avance)
      ? Math.max(0, Math.min(100, Math.round(row.porcentaje_avance)))
      : 0;

  return {
    id: String(row.id),
    proyectoId: String(row.proyecto_id),
    sedeId: row.sede_id || '',
    circuito: row.circuito || '',
    sedeNombre: row.sede_nombre || '',
    titulo: row.titulo || '',
    descripcion: row.descripcion || '',
    estado: (row.estado || 'Backlog') as EstadoTarea,
    prioridad: (row.prioridad || 'Media') as PrioridadTarea,
    porcentajeAvance: pct,
    responsableUsuario: row.responsable_usuario || '',
    responsableNombre: row.responsable_nombre || '',
    fechaInicio: row.fecha_inicio || '',
    fechaFin: row.fecha_fin || '',
    area: row.area || '',
    orden: typeof row.orden === 'number' ? row.orden : 0,
    creadoPor: row.creado_por || undefined,
    updatedBy: row.updated_by || undefined,
    createdAt: row.created_at || undefined,
    updatedAt: row.updated_at || undefined,
  };
}

export async function getTareasFromSupabase(
  proyectoId?: string,
  allowedProyectoIds?: string[] | null
): Promise<TareaItem[]> {
  if (Array.isArray(allowedProyectoIds) && allowedProyectoIds.length === 0) return [];
  const rows: TareaRow[] = [];
  const filtro = buildProyectoFilter(proyectoId, allowedProyectoIds);

  for (let offset = 0; ; offset += FILAS_POR_BLOQUE) {
    const url = `${supabaseConfig().url}/rest/v1/tareas?select=*${filtro}&order=orden.asc,created_at.desc&limit=${FILAS_POR_BLOQUE}&offset=${offset}`;
    const res = await fetch(url, {
      headers: supabaseHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });

    if (!res.ok) throw await supabaseError(res, 'consulta de tareas');

    const bloque: TareaRow[] = (await res.json()) || [];
    rows.push(...bloque);
    if (bloque.length < FILAS_POR_BLOQUE) break;
  }

  return rows.map(normalizeTareaRow);
}

export interface TareaInput {
  proyectoId: string;
  sedeId?: string;
  circuito?: string;
  sedeNombre?: string;
  titulo: string;
  descripcion?: string;
  estado?: EstadoTarea;
  prioridad?: PrioridadTarea;
  porcentajeAvance?: number;
  responsableUsuario?: string;
  responsableNombre?: string;
  fechaInicio?: string;
  fechaFin?: string;
  area?: string;
  orden?: number;
}

export async function createTareaInSupabase(
  fields: TareaInput,
  creadoPor: string
): Promise<TareaItem> {
  const url = `${supabaseConfig().url}/rest/v1/tareas`;
  const now = new Date().toISOString();
  const estado = fields.estado || 'Backlog';
  const pct =
    fields.porcentajeAvance !== undefined
      ? Math.max(0, Math.min(100, Math.round(Number(fields.porcentajeAvance))))
      : estado === 'Completado'
      ? 100
      : 0;

  const body = {
    proyecto_id: fields.proyectoId,
    sede_id: fields.sedeId?.trim() || null,
    circuito: fields.circuito?.trim() || null,
    sede_nombre: fields.sedeNombre?.trim() || null,
    titulo: fields.titulo.trim(),
    descripcion: fields.descripcion?.trim() || null,
    estado,
    prioridad: fields.prioridad || 'Media',
    porcentaje_avance: pct,
    responsable_usuario: fields.responsableUsuario?.trim() || null,
    responsable_nombre: fields.responsableNombre?.trim() || null,
    fecha_inicio: fields.fechaInicio?.trim() || null,
    fecha_fin: fields.fechaFin?.trim() || null,
    area: fields.area?.trim() || null,
    orden: typeof fields.orden === 'number' ? fields.orden : 0,
    creado_por: creadoPor,
    updated_by: creadoPor,
    updated_at: now,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'creación de tarea');

  const created = await res.json();
  return normalizeTareaRow(created?.[0]);
}

export async function updateTareaInSupabase(
  id: string,
  fields: Partial<TareaInput>,
  actualizadoPor: string,
  allowedProyectoIds?: string[] | null
): Promise<TareaItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const url = `${supabaseConfig().url}/rest/v1/tareas?id=eq.${encodeURIComponent(id)}${scope}`;

  const body: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    updated_by: actualizadoPor,
  };

  if (fields.sedeId !== undefined) body.sede_id = fields.sedeId.trim() || null;
  if (fields.circuito !== undefined) body.circuito = fields.circuito.trim() || null;
  if (fields.sedeNombre !== undefined) body.sede_nombre = fields.sedeNombre.trim() || null;
  if (fields.titulo !== undefined) body.titulo = fields.titulo.trim();
  if (fields.descripcion !== undefined) body.descripcion = fields.descripcion.trim() || null;
  if (fields.estado !== undefined) body.estado = fields.estado;
  if (fields.prioridad !== undefined) body.prioridad = fields.prioridad;
  if (fields.porcentajeAvance !== undefined) {
    body.porcentaje_avance = Math.max(0, Math.min(100, Math.round(Number(fields.porcentajeAvance))));
  }
  if (fields.responsableUsuario !== undefined) {
    body.responsable_usuario = fields.responsableUsuario.trim() || null;
  }
  if (fields.responsableNombre !== undefined) {
    body.responsable_nombre = fields.responsableNombre.trim() || null;
  }
  if (fields.fechaInicio !== undefined) body.fecha_inicio = fields.fechaInicio.trim() || null;
  if (fields.fechaFin !== undefined) body.fecha_fin = fields.fechaFin.trim() || null;
  if (fields.area !== undefined) body.area = fields.area.trim() || null;
  if (fields.orden !== undefined) body.orden = fields.orden;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'actualización de tarea');

  const updated = await res.json();
  if (!Array.isArray(updated) || updated.length === 0) {
    throw new Error(`Supabase no encontró la tarea con id ${id} para actualizar`);
  }
  return normalizeTareaRow(updated[0]);
}

export async function deleteTareaInSupabase(id: string): Promise<void> {
  const url = `${supabaseConfig().url}/rest/v1/tareas?id=eq.${encodeURIComponent(id)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: supabaseHeaders(),
  });
  if (!res.ok) throw await supabaseError(res, 'eliminación de tarea');
}

export type NotaAccionInput =
  | { tipo: 'add'; texto: string; autor: string; usuario: string }
  | { tipo: 'edit'; notaId: string; texto: string; usuario: string; esAdmin: boolean }
  | { tipo: 'delete'; notaId: string; usuario: string; esAdmin: boolean };

/**
 * Aplica una operación sobre las notas de una tarea leyendo primero la versión más reciente
 * en Supabase, para evitar que dos compañeros que comentan al mismo tiempo se sobrescriban.
 */
export async function applyNotaAccionInSupabase(
  id: string,
  accion: NotaAccionInput,
  allowedProyectoIds?: string[] | null
): Promise<TareaItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const getUrl = `${supabaseConfig().url}/rest/v1/tareas?id=eq.${encodeURIComponent(id)}${scope}&select=*`;
  const getRes = await fetch(getUrl, {
    headers: supabaseHeaders({ Accept: 'application/json' }),
    cache: 'no-store',
  });
  if (!getRes.ok) throw await supabaseError(getRes, 'lectura de tarea para notas');

  const rows: TareaRow[] = (await getRes.json()) || [];
  if (rows.length === 0) {
    throw new Error(`No se encontró la tarea con id ${id} o no tiene acceso.`);
  }

  const actual = normalizeTareaRow(rows[0]);
  const { notas: notasActuales, subtareas: subtareasActuales } = parseTareaData(
    actual.descripcion,
    actual.updatedBy || actual.creadoPor || 'Usuario',
    actual.updatedAt || actual.createdAt
  );

  let nextNotas: NotaTarea[] = notasActuales;
  if (accion.tipo === 'add') {
    const nueva: NotaTarea = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      autor: accion.autor,
      usuario: accion.usuario,
      fecha: new Date().toISOString(),
      texto: accion.texto.trim(),
    };
    nextNotas = [...notasActuales, nueva];
  } else if (accion.tipo === 'edit') {
    nextNotas = notasActuales.map((n) => {
      if (n.id !== accion.notaId) return n;
      if (!accion.esAdmin && n.usuario && n.usuario !== accion.usuario) return n;
      return { ...n, texto: accion.texto.trim() };
    });
  } else if (accion.tipo === 'delete') {
    nextNotas = notasActuales.filter((n) => {
      if (n.id !== accion.notaId) return true;
      if (!accion.esAdmin && n.usuario && n.usuario !== accion.usuario) return true;
      return false;
    });
  }

  return updateTareaInSupabase(
    id,
    { descripcion: serializeTareaData(nextNotas, subtareasActuales) },
    accion.usuario,
    allowedProyectoIds
  );
}

export type SubtareaAccionInput =
  | { tipo: 'add'; texto: string; usuario: string }
  | { tipo: 'toggle'; subtareaId: string; usuario: string }
  | { tipo: 'edit'; subtareaId: string; texto: string; usuario: string }
  | { tipo: 'delete'; subtareaId: string; usuario: string };

/**
 * Aplica una operación sobre las subtareas de una tarea leyendo primero la versión más reciente
 * en Supabase, preservando intactas las notas existentes.
 */
export async function applySubtareaAccionInSupabase(
  id: string,
  accion: SubtareaAccionInput,
  allowedProyectoIds?: string[] | null
): Promise<TareaItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const getUrl = `${supabaseConfig().url}/rest/v1/tareas?id=eq.${encodeURIComponent(id)}${scope}&select=*`;
  const getRes = await fetch(getUrl, {
    headers: supabaseHeaders({ Accept: 'application/json' }),
    cache: 'no-store',
  });
  if (!getRes.ok) throw await supabaseError(getRes, 'lectura de tarea para subtareas');

  const rows: TareaRow[] = (await getRes.json()) || [];
  if (rows.length === 0) {
    throw new Error(`No se encontró la tarea con id ${id} o no tiene acceso.`);
  }

  const actual = normalizeTareaRow(rows[0]);
  const { notas: notasActuales, subtareas: subtareasActuales } = parseTareaData(
    actual.descripcion,
    actual.updatedBy || actual.creadoPor || 'Usuario',
    actual.updatedAt || actual.createdAt
  );

  let nextSubtareas: SubtareaItem[] = subtareasActuales;
  if (accion.tipo === 'add') {
    const nueva: SubtareaItem = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      texto: accion.texto.trim(),
      completada: false,
      creadoPor: accion.usuario,
      fecha: new Date().toISOString(),
    };
    nextSubtareas = [...subtareasActuales, nueva];
  } else if (accion.tipo === 'toggle') {
    nextSubtareas = subtareasActuales.map((s) =>
      s.id === accion.subtareaId ? { ...s, completada: !s.completada } : s
    );
  } else if (accion.tipo === 'edit') {
    nextSubtareas = subtareasActuales.map((s) =>
      s.id === accion.subtareaId ? { ...s, texto: accion.texto.trim() } : s
    );
  } else if (accion.tipo === 'delete') {
    nextSubtareas = subtareasActuales.filter((s) => s.id !== accion.subtareaId);
  }

  return updateTareaInSupabase(
    id,
    { descripcion: serializeTareaData(notasActuales, nextSubtareas) },
    accion.usuario,
    allowedProyectoIds
  );
}

export async function applySedeNotaAccionInSupabase(
  id: string,
  accion: NotaAccionInput,
  allowedProyectoIds?: string[] | null
): Promise<SedeItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const getUrl = `${supabaseConfig().url}/rest/v1/sedes?id=eq.${encodeURIComponent(id)}${scope}&select=*`;
  const getRes = await fetch(getUrl, {
    headers: supabaseHeaders({ Accept: 'application/json' }),
    cache: 'no-store',
  });
  if (!getRes.ok) throw await supabaseError(getRes, 'lectura de circuito para notas');

  const rows: SedeRow[] = (await getRes.json()) || [];
  if (rows.length === 0) {
    throw new Error(`No se encontró el circuito con id ${id} o no tiene acceso.`);
  }

  const actual = normalizeSupabaseRow(rows[0]);
  const notasActuales = parseNotasTarea(
    actual.datosProyecto?.__notas_circuito,
    actual.updatedBy || 'Usuario',
    actual.lastModified
  );

  let nextNotas: NotaTarea[] = notasActuales;
  if (accion.tipo === 'add') {
    const nueva: NotaTarea = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      autor: accion.autor,
      usuario: accion.usuario,
      fecha: new Date().toISOString(),
      texto: accion.texto.trim(),
    };
    nextNotas = [...notasActuales, nueva];
  } else if (accion.tipo === 'edit') {
    nextNotas = notasActuales.map((n) => {
      if (n.id !== accion.notaId) return n;
      if (!accion.esAdmin && n.usuario && n.usuario !== accion.usuario) return n;
      return { ...n, texto: accion.texto.trim() };
    });
  } else if (accion.tipo === 'delete') {
    nextNotas = notasActuales.filter((n) => {
      if (n.id !== accion.notaId) return true;
      if (!accion.esAdmin && n.usuario && n.usuario !== accion.usuario) return true;
      return false;
    });
  }

  const nextDatosProyecto: Record<string, string> = { ...(actual.datosProyecto || {}) };
  const serialized = serializeNotasTarea(nextNotas);
  if (serialized) {
    nextDatosProyecto.__notas_circuito = serialized;
  } else {
    delete nextDatosProyecto.__notas_circuito;
  }

  return updateSedeInSupabase(
    id,
    { datosProyecto: nextDatosProyecto },
    accion.usuario,
    allowedProyectoIds
  );
}

// ============================================================================
// PROGRAMACIÓN TST (ESPECIALISTA EN CONFIGURACIONES)
// ============================================================================

interface ProgramacionTstRow {
  id: string;
  proyecto_id: string;
  sede_id?: string | null;
  circuito?: string | null;
  sede_nombre?: string | null;
  titulo: string;
  especialista?: string | null;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  estado?: string | null;
  notas?: string | null;
  creado_por?: string | null;
  updated_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export function normalizeProgramacionTstRow(row: ProgramacionTstRow): ProgramacionTstItem {
  return {
    id: String(row.id),
    proyectoId: String(row.proyecto_id),
    sedeId: row.sede_id || '',
    circuito: row.circuito || '',
    sedeNombre: row.sede_nombre || '',
    titulo: row.titulo || '',
    especialista: row.especialista || '',
    fecha: row.fecha || '',
    horaInicio: row.hora_inicio || '09:00',
    horaFin: row.hora_fin || '10:00',
    estado: (row.estado || 'Programada') as EstadoTst,
    notas: row.notas || '',
    creadoPor: row.creado_por || undefined,
    updatedBy: row.updated_by || undefined,
    createdAt: row.created_at || undefined,
    updatedAt: row.updated_at || undefined,
  };
}

export async function getProgramacionTstFromSupabase(
  proyectoId?: string,
  allowedProyectoIds?: string[] | null
): Promise<ProgramacionTstItem[]> {
  if (Array.isArray(allowedProyectoIds) && allowedProyectoIds.length === 0) return [];
  const rows: ProgramacionTstRow[] = [];
  const filtro = buildProyectoFilter(proyectoId, allowedProyectoIds);

  for (let offset = 0; ; offset += FILAS_POR_BLOQUE) {
    const url = `${supabaseConfig().url}/rest/v1/programacion_tst?select=*${filtro}&order=fecha.asc,hora_inicio.asc&limit=${FILAS_POR_BLOQUE}&offset=${offset}`;
    const res = await fetch(url, {
      headers: supabaseHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });

    if (!res.ok) throw await supabaseError(res, 'consulta de programación TST');

    const bloque: ProgramacionTstRow[] = (await res.json()) || [];
    rows.push(...bloque);
    if (bloque.length < FILAS_POR_BLOQUE) break;
  }

  return rows.map(normalizeProgramacionTstRow);
}

export interface ProgramacionTstInput {
  proyectoId: string;
  sedeId?: string;
  circuito?: string;
  sedeNombre?: string;
  titulo: string;
  especialista?: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado?: EstadoTst;
  notas?: string;
}

export async function createProgramacionTstInSupabase(
  fields: ProgramacionTstInput,
  creadoPor: string
): Promise<ProgramacionTstItem> {
  const url = `${supabaseConfig().url}/rest/v1/programacion_tst`;
  const now = new Date().toISOString();

  const body = {
    proyecto_id: fields.proyectoId,
    sede_id: fields.sedeId?.trim() || null,
    circuito: fields.circuito?.trim() || null,
    sede_nombre: fields.sedeNombre?.trim() || null,
    titulo: fields.titulo.trim(),
    especialista: fields.especialista?.trim() || null,
    fecha: fields.fecha,
    hora_inicio: fields.horaInicio,
    hora_fin: fields.horaFin,
    estado: fields.estado || 'Programada',
    notas: fields.notas?.trim() || null,
    creado_por: creadoPor,
    updated_by: creadoPor,
    updated_at: now,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'creación de programación TST');

  const created = await res.json();
  return normalizeProgramacionTstRow(created?.[0]);
}

export async function updateProgramacionTstInSupabase(
  id: string,
  fields: Partial<ProgramacionTstInput>,
  actualizadoPor: string,
  allowedProyectoIds?: string[] | null
): Promise<ProgramacionTstItem> {
  const scope = buildProyectoFilter(undefined, allowedProyectoIds);
  const url = `${supabaseConfig().url}/rest/v1/programacion_tst?id=eq.${encodeURIComponent(id)}${scope}`;

  const body: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    updated_by: actualizadoPor,
  };

  if (fields.sedeId !== undefined) body.sede_id = fields.sedeId.trim() || null;
  if (fields.circuito !== undefined) body.circuito = fields.circuito.trim() || null;
  if (fields.sedeNombre !== undefined) body.sede_nombre = fields.sedeNombre.trim() || null;
  if (fields.titulo !== undefined) body.titulo = fields.titulo.trim();
  if (fields.especialista !== undefined) body.especialista = fields.especialista.trim() || null;
  if (fields.fecha !== undefined) body.fecha = fields.fecha;
  if (fields.horaInicio !== undefined) body.hora_inicio = fields.horaInicio;
  if (fields.horaFin !== undefined) body.hora_fin = fields.horaFin;
  if (fields.estado !== undefined) body.estado = fields.estado;
  if (fields.notas !== undefined) body.notas = fields.notas.trim() || null;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'actualización de programación TST');

  const updated = await res.json();
  if (!Array.isArray(updated) || updated.length === 0) {
    throw new Error(`Supabase no encontró la programación TST con id ${id}`);
  }
  return normalizeProgramacionTstRow(updated[0]);
}

export async function deleteProgramacionTstInSupabase(id: string): Promise<void> {
  const url = `${supabaseConfig().url}/rest/v1/programacion_tst?id=eq.${encodeURIComponent(id)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: supabaseHeaders(),
  });
  if (!res.ok) throw await supabaseError(res, 'eliminación de programación TST');
}

