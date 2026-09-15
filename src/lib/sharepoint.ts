import { SedeItem, SharePointConfig, EstadoSede, COORDINADORES_POR_SECTOR } from '../types/sede';
import { INITIAL_SEDES } from './mockData';

export const DEFAULT_CONFIG: SharePointConfig = {
  sitePath: "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL",
  listName: "BD_Poder_Judicial",
  useSampleData: true,
};

const VALID_ESTADOS: EstadoSede[] = ['Pendiente', 'Programado', 'Validado', 'Migrado', 'Observado'];

/**
 * Normaliza un elemento retornado por Microsoft Graph API mapeando tanto
 * los nombres internos de SharePoint (field_1..field_23) como nombres estándar.
 */
export function normalizeSharePointItem(rawItem: any): SedeItem {
  const f = rawItem.fields || {};

  // Mapeo con nombres internos reales de SharePoint
  const title = String(f.field_4 || f.Title || f.Nombre || f.Sede || f.NombreSede || `Sede #${rawItem.id}`);
  const corte = String(f.field_2 || f.Corte || f.DistritoJudicial || f.CorteSuperior || "Corte Superior de Justicia");
  const codigoSede = String(f.field_3 || f.CodigoSede || f.CodigoPJ || f.Codigo || f.ID_Sede || `PJ-${rawItem.id}`);
  const circuito = String(f.field_1 || f.Circuito || f.CircuitoEnlace || `CIR-ON-${rawItem.id}`);
  const departamento = String(f.field_9 || f.Departamento || f.Region || f.Ciudad || "Lima");
  const provincia = String(f.field_10 || f.Provincia || f.Ciudad || departamento);
  const distrito = f.field_11 ? String(f.field_11) : '';
  const direccion = String(f.field_7 || f.Direccion || f.Ubicacion || f.Address || "Dirección no registrada");
  
  let coordenadas = typeof f.Coordenadas === 'string' ? f.Coordenadas : '';
  if (f.field_12 !== undefined && f.field_13 !== undefined && f.field_12 !== null && f.field_13 !== null) {
    coordenadas = `${f.field_12}, ${f.field_13}`;
  }

  const ipRouter = f.IP_Router ? String(f.IP_Router) : (f.IP ? String(f.IP) : (f.IPGestion ? String(f.IPGestion) : ""));
  const anchoBanda = String(f.field_5 || f.AnchoBanda || f.Velocidad || "Fibra Óptica ON Empresas");

  // Mapeo flexible de ESTADO (field_20)
  const rawEstado = f.field_20 || f.Estado || f.ESTADO || f.EstadoSede || "Pendiente";
  let estado: EstadoSede = 'Pendiente';
  if (VALID_ESTADOS.includes(rawEstado as EstadoSede)) {
    estado = rawEstado as EstadoSede;
  } else if (rawEstado === 'RACKEADO' || rawEstado === 'Operativo' || rawEstado === 'Atendida') {
    estado = 'Migrado';
  } else if (rawEstado === 'Programada' || rawEstado === 'PROGRAMADO') {
    estado = 'Programado';
  } else if (rawEstado === 'VALIDADO') {
    estado = 'Validado';
  } else if (rawEstado === 'Requiere Atención' || rawEstado === 'En Mantenimiento') {
    estado = 'Observado';
  }

  const fechaProgramada = f.field_21 || f.FechaProgramada || f.Fecha_x0020_Programada || f.Fecha || "";
  const tipoVisita = f.TipoVisita || f.Tipo_x0020_Visita || "Migración";
  const observaciones = f.field_23 || f.Observaciones || f.Comentarios || f.Notas || "";

  let sector = f.field_6 || f.Sector || f.SECTOR || '';
  if (!sector && observaciones) {
    const m = String(observaciones).match(/Sector:\s*([^|]+)/i);
    if (m) sector = m[1].trim().toUpperCase();
  }
  sector = String(sector).trim().toUpperCase();

  let responsable = f.field_22 || f.Responsable || f.AsignadoA || f.Tecnico || '';
  if (!responsable || responsable === 'Sin asignar') {
    responsable = COORDINADORES_POR_SECTOR[sector] || 'Sin asignar';
  }

  return {
    id: String(rawItem.id),
    title,
    codigoSede,
    corte,
    distritoJudicial: distrito ? `${distrito} (${departamento})` : corte,
    circuito,
    departamento,
    provincia,
    direccion,
    coordenadas,
    ipRouter,
    anchoBanda,
    estado,
    fechaProgramada: fechaProgramada ? String(fechaProgramada).split('T')[0] : '',
    responsable,
    sector,
    tipoVisita: (['Inspección', 'Mantenimiento', 'Instalación', 'Migración', 'Auditoría'].includes(tipoVisita)
      ? tipoVisita
      : 'Migración') as any,
    observaciones,
    lastModified: rawItem.lastModifiedDateTime || f.Modified,
  };
}

export async function getSedesFromSharePoint(token: string, config: Partial<SharePointConfig> = {}): Promise<{
  success: boolean;
  sedes: SedeItem[];
  error?: string;
  source: 'sharepoint' | 'sample';
}> {
  if (!token) {
    return {
      success: true,
      sedes: INITIAL_SEDES,
      source: 'sample',
    };
  }

  const sitePath = config.sitePath || DEFAULT_CONFIG.sitePath;
  const listName = config.listName || DEFAULT_CONFIG.listName;
  const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields&$top=999`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      return {
        success: false,
        sedes: INITIAL_SEDES,
        source: 'sample',
        error: errJson.error?.message || `Error ${res.status}: ${res.statusText}`,
      };
    }

    const data = await res.json();
    const items: SedeItem[] = (data.value || []).map(normalizeSharePointItem);

    return {
      success: true,
      sedes: items.length > 0 ? items : INITIAL_SEDES,
      source: 'sharepoint',
    };
  } catch (error: any) {
    return {
      success: false,
      sedes: INITIAL_SEDES,
      source: 'sample',
      error: error.message || 'Error de conexión con Microsoft Graph',
    };
  }
}
