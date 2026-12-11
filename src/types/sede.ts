export type EstadoSede = 'Pendiente' | 'Programado' | 'Validado' | 'Migrado' | 'Observado';

export interface SedeItem {
  id: string; // Clave técnica interna en Supabase
  proyectoId: string; // 1.er identificador: Proyecto al que pertenece el circuito
  circuito: string; // 2.do identificador único en el sistema de ON Empresas
  title: string; // Nombre del circuito / sede
  direccion?: string;
  servicio?: string;
  distrito?: string;
  provincia?: string;
  departamento: string;
  coordenadas?: string; // ej. "-12.05432, -77.03456"
  estado: EstadoSede;
  subEstado?: string;
  jefeProyecto?: string;
  gestorProyecto?: string;
  codigoProyecto?: string;
  codigoCrm?: string;
  fechaAlta?: string; // YYYY-MM-DD
  proyeccionAlta?: string; // YYYY-MM-DD
  mrc?: number; // Cargo Mensual Recurrente en Soles (S/)

  // Campos propios de cada proyecto (ej. en Poder Judicial: codigo_sede, corte, tipo_sede, sector, fecha_programada, tipo_visita, observaciones)
  datosProyecto: Record<string, string>;

  lastModified?: string;
  updatedBy?: string; // Usuario que hizo el último cambio (auditoría)
}
