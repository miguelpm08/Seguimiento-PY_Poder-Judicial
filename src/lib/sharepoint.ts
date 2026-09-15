import { SedeItem, SharePointConfig } from '../types/sede';
import { INITIAL_SEDES } from './mockData';

export const DEFAULT_CONFIG: SharePointConfig = {
  sitePath: "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL",
  listName: "BD_Poder_Judicial",
  useSampleData: true,
};

/**
 * Normaliza un elemento retornado por Microsoft Graph API
 */
export function normalizeSharePointItem(rawItem: any): SedeItem {
  const f = rawItem.fields || {};

  // Mapeo flexible de columnas para adaptarse a cualquier estructura en SharePoint
  const title = f.Title || f.Nombre || f.Sede || f.NombreSede || `Sede #${rawItem.id}`;
  const corte = f.Corte || f.DistritoJudicial || f.CorteSuperior || "Corte Superior de Justicia";
  const codigoSede = f.CodigoSede || f.CodigoPJ || f.Codigo || f.ID_Sede || `PJ-${rawItem.id}`;
  const circuito = f.Circuito || f.CircuitoEnlace || f.ID_Circuito || f.Enlace || "CIR-ON-00" + rawItem.id;
  const departamento = f.Departamento || f.Region || f.Ciudad || "Lima";
  const provincia = f.Provincia || f.Ciudad || departamento;
  const direccion = f.Direccion || f.Ubicacion || f.Address || "Dirección no registrada";
  const coordenadas = f.Coordenadas || f.GPS || f.LatLong || "";
  const ipRouter = f.IP_Router || f.IP || f.IPGestion || "";
  const anchoBanda = f.AnchoBanda || f.Velocidad || f.Capacidad || "100 Mbps FO";

  const estadoOperativo = f.EstadoOperativo || f.Estado || f.Status || "Operativo";
  const fechaProgramada = f.FechaProgramada || f.Fecha_x0020_Programada || f.Fecha || "";
  const estadoProgramacion = f.EstadoProgramacion || f.Estado_x0020_Programacion || (fechaProgramada ? "Programada" : "Pendiente");
  const responsable = f.Responsable || f.AsignadoA || f.Tecnico || "Sin asignar";
  const tipoVisita = f.TipoVisita || f.Tipo_x0020_Visita || "Inspección";
  const observaciones = f.Observaciones || f.Comentarios || f.Notas || "";

  // Guardar campos adicionales para permitir columnas dinámicas futuras
  const standardKeys = [
    'Title', 'Nombre', 'Sede', 'Departamento', 'Region', 'CodigoSede', 'Codigo',
    'Provincia', 'Direccion', 'DistritoJudicial', 'Corte', 'Circuito', 'Coordenadas',
    'EstadoOperativo', 'Estado', 'FechaProgramada', 'EstadoProgramacion', 'Responsable',
    'TipoVisita', 'Observaciones', 'id', 'ContentType', 'Modified', 'Created',
    'AuthorLookupId', 'EditorLookupId', '_UIRefCount'
  ];
  
  const extraFields: Record<string, any> = {};
  for (const [key, val] of Object.entries(f)) {
    if (!standardKeys.includes(key) && !key.startsWith('@') && typeof val !== 'object') {
      extraFields[key] = val;
    }
  }

  return {
    id: String(rawItem.id),
    title,
    codigoSede,
    corte,
    distritoJudicial: corte,
    circuito,
    departamento,
    provincia,
    direccion,
    coordenadas,
    ipRouter,
    anchoBanda,
    estadoOperativo: (['Operativo', 'En Mantenimiento', 'Requiere Atención', 'Inactivo'].includes(estadoOperativo) 
      ? estadoOperativo 
      : 'Operativo') as any,
    fechaProgramada: fechaProgramada ? fechaProgramada.split('T')[0] : '',
    estadoProgramacion: (['Pendiente', 'Programada', 'En Ejecución', 'Atendida', 'Reprogramada'].includes(estadoProgramacion)
      ? estadoProgramacion
      : 'Pendiente') as any,
    responsable,
    tipoVisita: (['Inspección', 'Mantenimiento', 'Instalación', 'Auditoría'].includes(tipoVisita)
      ? tipoVisita
      : 'Inspección') as any,
    observaciones,
    extraFields,
    lastModified: rawItem.lastModifiedDateTime || f.Modified,
  };
}

/**
 * Consulta la lista en Microsoft Graph API
 */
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
  const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields`;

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
