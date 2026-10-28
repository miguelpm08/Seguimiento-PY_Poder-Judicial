export type EstadoSede = 'Pendiente' | 'Programado' | 'Validado' | 'Migrado' | 'Observado';

export interface SedeItem {
  id: string; // ID en la tabla sedes de Supabase
  title: string; // Nombre de la Sede
  codigoSede?: string; // Código PJ (ej. SEDE-012)
  corte?: string; // Corte Superior de Justicia
  distritoJudicial?: string;
  circuito?: string; // Circuito de Telecomunicaciones ON Empresas (ej. CIR-LAL-4402)
  departamento: string; // Región / Departamento
  provincia?: string;
  direccion?: string;
  coordenadas?: string; // ej. "-12.05432, -77.03456"
  anchoBanda?: string; // ej. "100 Mbps FO"
  estado: EstadoSede; // Estados: Pendiente, Programado, Validado, Migrado, Observado
  
  // Programación y responsable
  fechaProgramada?: string; // YYYY-MM-DD
  responsable?: string; // Coordinador responsable asignado
  sector?: string; // CENTRO, SUR, NORTE, SELVA
  tipoVisita?: 'Inspección' | 'Mantenimiento' | 'Instalación' | 'Migración' | 'Auditoría';
  observaciones?: string;
  mrc?: number; // Cargo Mensual Recurrente en Soles (S/)

  lastModified?: string;
  updatedBy?: string; // Usuario que hizo el último cambio (auditoría)
}

