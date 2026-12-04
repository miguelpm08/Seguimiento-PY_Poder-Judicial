export type TipoCampoPersonalizado = 'text' | 'date' | 'select' | 'textarea';

export interface CampoPersonalizado {
  key: string; // Clave interna en datos_proyecto (ej. "codigo_sede", "corte")
  label: string; // Etiqueta visible en la interfaz (ej. "Código PJ", "Corte Superior")
  type: TipoCampoPersonalizado;
  options?: string[]; // Solo cuando type === 'select'
  showInTable?: boolean; // Si se muestra como columna en la tabla del proyecto
}

export interface ProyectoItem {
  id: string;
  slug: string;
  nombre: string;
  cliente?: string;
  codigoProyecto?: string;
  jefeProyecto?: string;
  gestorProyecto?: string;
  fechaInicio?: string; // YYYY-MM-DD
  fechaFin?: string; // YYYY-MM-DD
  descripcion?: string;
  activo: boolean;
  camposPersonalizados: CampoPersonalizado[];
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}
