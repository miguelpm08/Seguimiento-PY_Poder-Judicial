import { SedeItem } from '../types/sede';
import { getMRCForSede } from './mrcData';

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://unkabxrfxupsvqtwzeqi.supabase.co';

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'sb_publishable_2f_7xeAxzWUl0IDvLUfIMQ_RdnRmCxI';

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
    mrc: row.mrc !== undefined && row.mrc !== null ? Number(row.mrc) : getMRCForSede(row.codigo_sede),
    lastModified: row.updated_at || row.created_at,
  };
}

export async function getSedesFromSupabase(): Promise<SedeItem[]> {
  const url = `${SUPABASE_URL}/rest/v1/sedes?select=*&order=id.asc&limit=1000`;
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Supabase error ${res.status}: ${res.statusText}`);
  }

  const rows = await res.json();
  return (rows || []).map(normalizeSupabaseRow);
}

export async function updateSedeInSupabase(
  id: string,
  fields: Partial<SedeItem>
): Promise<boolean> {
  const url = `${SUPABASE_URL}/rest/v1/sedes?id=eq.${encodeURIComponent(id)}`;

  const body: Record<string, any> = {
    updated_at: new Date().toISOString(),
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

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  return res.ok;
}

export async function createSedeInSupabase(
  fields: Partial<SedeItem>
): Promise<string | null> {
  const url = `${SUPABASE_URL}/rest/v1/sedes`;

  const newId = fields.id || String(Date.now());
  const body: Record<string, any> = {
    id: newId,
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
    mrc: fields.mrc !== undefined ? fields.mrc : getMRCForSede(fields.codigoSede),
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) return null;
  const created = await res.json();
  return created?.[0]?.id || newId;
}
