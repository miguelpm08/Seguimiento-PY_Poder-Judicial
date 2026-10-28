import 'server-only';
import { SedeItem } from '../types/sede';

// Credenciales solo del servidor (.env.local o variables de la plataforma); nunca llegan al navegador.
// La tabla sedes tiene RLS sin permisos públicos: solo la clave secreta puede leer y escribir.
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

// Supabase devuelve el detalle del error en el cuerpo; se incluye para poder diagnosticarlo en los logs del servidor
async function supabaseError(res: Response, action: string): Promise<Error> {
  const detail = await res.text().catch(() => '');
  return new Error(`Supabase ${action} falló (${res.status}): ${detail || res.statusText}`);
}

export function normalizeSupabaseRow(row: any): SedeItem {
  return {
    id: String(row.id),
    title: row.title || 'Sede Judicial',
    codigoSede: row.codigo_sede || `PJ-${row.id}`,
    corte: row.corte || 'Corte Superior de Justicia',
    distritoJudicial: row.distrito_judicial || row.corte,
    circuito: row.circuito ? String(row.circuito) : '',
    departamento: row.departamento || 'Lima',
    provincia: row.provincia || row.departamento || '',
    direccion: row.direccion || '',
    coordenadas: row.coordenadas || '',
    anchoBanda: row.tipo_sede || 'Tipo 1',
    estado: (row.estado || 'Pendiente') as any,
    fechaProgramada: row.fecha_programada || '',
    responsable: row.responsable || '',
    sector: row.sector || '',
    tipoVisita: (row.tipo_visita || 'Migración') as any,
    observaciones: row.observaciones || '',
    mrc: row.mrc !== undefined && row.mrc !== null ? Number(row.mrc) : undefined,
    lastModified: row.updated_at || row.created_at,
    updatedBy: row.updated_by || undefined,
  };
}

export async function getSedesFromSupabase(): Promise<SedeItem[]> {
  const url = `${supabaseConfig().url}/rest/v1/sedes?select=*&order=id.asc&limit=1000`;
  const res = await fetch(url, {
    headers: supabaseHeaders({ Accept: 'application/json' }),
    cache: 'no-store',
  });

  if (!res.ok) throw await supabaseError(res, 'consulta de sedes');

  const rows = await res.json();
  return (rows || []).map(normalizeSupabaseRow);
}

export async function updateSedeInSupabase(
  id: string,
  fields: Partial<SedeItem>,
  actualizadoPor: string
): Promise<void> {
  const url = `${supabaseConfig().url}/rest/v1/sedes?id=eq.${encodeURIComponent(id)}`;

  const body: Record<string, any> = {
    updated_at: new Date().toISOString(),
    updated_by: actualizadoPor,
  };

  if (fields.title !== undefined) body.title = fields.title;
  if (fields.codigoSede !== undefined) body.codigo_sede = fields.codigoSede;
  if (fields.corte !== undefined) body.corte = fields.corte;
  if (fields.distritoJudicial !== undefined) body.distrito_judicial = fields.distritoJudicial;
  if (fields.circuito !== undefined) body.circuito = fields.circuito;
  if (fields.departamento !== undefined) body.departamento = fields.departamento;
  if (fields.provincia !== undefined) body.provincia = fields.provincia;
  if (fields.direccion !== undefined) body.direccion = fields.direccion;
  if (fields.coordenadas !== undefined) body.coordenadas = fields.coordenadas;
  if (fields.anchoBanda !== undefined) body.tipo_sede = fields.anchoBanda;
  if (fields.estado !== undefined) body.estado = fields.estado;
  if (fields.fechaProgramada !== undefined) body.fecha_programada = fields.fechaProgramada || null;
  if (fields.responsable !== undefined) body.responsable = fields.responsable || null;
  if (fields.sector !== undefined) body.sector = fields.sector || null;
  if (fields.tipoVisita !== undefined) body.tipo_visita = fields.tipoVisita;
  if (fields.observaciones !== undefined) body.observaciones = fields.observaciones || null;
  if (fields.mrc !== undefined) body.mrc = fields.mrc;

  // return=representation permite detectar un id inexistente (Supabase responde 200 con un arreglo vacío)
  const res = await fetch(url, {
    method: 'PATCH',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'actualización de sede');

  const updated = await res.json();
  if (!Array.isArray(updated) || updated.length === 0) {
    throw new Error(`Supabase no encontró la sede con id ${id} para actualizar`);
  }
}

export async function createSedeInSupabase(
  fields: Partial<SedeItem>,
  creadoPor: string
): Promise<SedeItem> {
  const url = `${supabaseConfig().url}/rest/v1/sedes`;

  const body: Record<string, any> = {
    // El id lo genera el servidor; no se acepta uno enviado por el navegador
    id: String(Date.now()),
    title: fields.title || 'Nueva Sede Judicial',
    codigo_sede: fields.codigoSede || null,
    corte: fields.corte || null,
    distrito_judicial: fields.distritoJudicial || fields.corte || null,
    circuito: fields.circuito || null,
    departamento: fields.departamento || 'Lima',
    provincia: fields.provincia || null,
    direccion: fields.direccion || null,
    coordenadas: fields.coordenadas || null,
    tipo_sede: fields.anchoBanda || 'Tipo 1',
    estado: fields.estado || 'Pendiente',
    fecha_programada: fields.fechaProgramada || null,
    responsable: fields.responsable || null,
    sector: fields.sector || null,
    tipo_visita: fields.tipoVisita || 'Migración',
    observaciones: fields.observaciones || null,
    updated_by: creadoPor,
  };
  if (fields.mrc !== undefined) body.mrc = fields.mrc;

  const res = await fetch(url, {
    method: 'POST',
    headers: supabaseHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });

  if (!res.ok) throw await supabaseError(res, 'creación de sede');

  const created = await res.json();
  return normalizeSupabaseRow(created?.[0] ?? body);
}
