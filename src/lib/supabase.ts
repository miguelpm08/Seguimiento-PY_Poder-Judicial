import 'server-only';
import { SedeItem } from '../types/sede';
import { CampoPersonalizado, ProyectoItem, TipoCampoPersonalizado } from '../types/proyecto';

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

  // Respaldo transparente si existen valores heredados de PJ aún no copiados
  const legacyFallbacks: [string, string | null | undefined][] = [
    ['codigo_sede', row.codigo_sede],
    ['corte', row.corte],
    ['tipo_sede', row.tipo_sede],
    ['sector', row.sector],
    ['fecha_programada', row.fecha_programada],
    ['tipo_visita', row.tipo_visita],
    ['observaciones', row.observaciones],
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
    mrc: row.mrc !== undefined && row.mrc !== null && row.mrc !== '' ? Number(row.mrc) : undefined,
    datosProyecto,
    lastModified: row.updated_at || row.created_at || undefined,
    updatedBy: row.updated_by || undefined,
  };
}

// Supabase entrega como máximo 1.000 filas por consulta; se piden bloques hasta traer todos los registros
const FILAS_POR_BLOQUE = 1000;

export async function getSedesFromSupabase(proyectoId?: string): Promise<SedeItem[]> {
  const rows: SedeRow[] = [];
  const filtroProyecto =
    proyectoId && proyectoId !== 'all' ? `&proyecto_id=eq.${encodeURIComponent(proyectoId)}` : '';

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
  actualizadoPor: string
): Promise<SedeItem> {
  const url = `${supabaseConfig().url}/rest/v1/sedes?id=eq.${encodeURIComponent(id)}`;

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
