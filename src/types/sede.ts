export type EstadoSede = 'Pendiente' | 'Programado' | 'Validado' | 'Migrado' | 'Observado';

export interface SedeItem {
  id: string; // ID en SharePoint List
  title: string; // Nombre de la Sede
  codigoSede?: string; // Código PJ (ej. SEDE-012)
  corte?: string; // Corte Superior de Justicia
  distritoJudicial?: string;
  circuito?: string; // Circuito de Telecomunicaciones ON Empresas (ej. CIR-LAL-4402)
  departamento: string; // Región / Departamento
  provincia?: string;
  direccion?: string;
  coordenadas?: string; // ej. "-12.05432, -77.03456"
  ipRouter?: string; // IP de gestión o enlace
  anchoBanda?: string; // ej. "100 Mbps FO"
  estado: EstadoSede; // Estados: Pendiente, Programado, Validado, Migrado, Observado
  
  // Programación y responsable
  fechaProgramada?: string; // YYYY-MM-DD
  responsable?: string; // Técnico asignado
  tipoVisita?: 'Inspección' | 'Mantenimiento' | 'Instalación' | 'Migración' | 'Auditoría';
  observaciones?: string;

  // Campos adicionales dinámicos de SharePoint
  extraFields?: Record<string, any>;
  lastModified?: string;
}

export interface SharePointConfig {
  token?: string;
  sitePath: string;
  listName: string;
  useSampleData: boolean;
}
