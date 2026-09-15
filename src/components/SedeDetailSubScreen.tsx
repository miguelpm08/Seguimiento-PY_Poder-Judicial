'use client';

import React, { useState, useEffect } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import {
  X,
  ArrowLeft,
  Building2,
  Network,
  MapPin,
  Calendar,
  User,
  AlertOctagon,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Clock,
  CheckCheck,
  AlertTriangle,
  Edit3,
  Save,
  Radio
} from 'lucide-react';
import { DEPARTAMENTOS_PERU } from '../lib/mockData';

interface SedeDetailSubScreenProps {
  sede: SedeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSede: SedeItem) => Promise<void>;
}

export default function SedeDetailSubScreen({
  sede,
  isOpen,
  onClose,
  onSave,
}: SedeDetailSubScreenProps) {
  const [formData, setFormData] = useState<SedeItem | null>(sede ? { ...sede } : null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (sede) {
      setFormData({ ...sede });
      setSaveSuccess(false);
    }
  }, [sede]);

  // Cerrar al presionar la tecla Escape (Hook a nivel superior antes de cualquier return condicional)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const getStatusBadge = (status?: EstadoSede) => {
    switch (status) {
      case 'Pendiente':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Programado':
        return 'bg-blue-50 text-blue-700 border-blue-300';
      case 'Validado':
        return 'bg-purple-50 text-purple-700 border-purple-300';
      case 'Migrado':
        return 'bg-emerald-50 text-emerald-700 border-emerald-300';
      case 'Observado':
        return 'bg-red-100 text-red-700 border-red-300 animate-pulse';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    setIsSaving(true);
    try {
      await onSave(formData);
      setSaveSuccess(true);
      setTimeout(() => {
        setIsSaving(false);
      }, 1500);
    } catch (err) {
      setIsSaving(false);
      alert('Error al guardar los datos en SharePoint');
    }
  };

  // Retorno condicional estricto DESPUÉS de todos los hooks de React
  if (!isOpen || !formData) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex justify-end animate-fadeIn cursor-pointer"
      title="Haz clic en el área sombreada izquierda para cerrar"
    >
      {/* Sub-pantalla Lateral (Slide-Over Panel de Alto Rendimiento para Escritorio) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 transform transition-transform duration-300 ease-out cursor-default"
      >
        
        {/* Cabecera de la Sub-pantalla */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="Volver a la lista"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver</span>
            </button>
            <div>
              <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest block">
                Ficha Técnica de Sede
              </span>
              <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                {formData.title || 'Sede Judicial'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${getStatusBadge(formData.estado)}`}>
              {formData.estado || 'Pendiente'}
            </span>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido Desplazable de la Sub-pantalla */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          
          {/* SECTOR 1: ESTADO OPERATIVO & PROGRAMACIÓN (Requerimiento 2) */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                <Radio className="w-4 h-4 text-red-600" />
                <span>Control de Estado Operativo de Sede</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">SharePoint BD_Poder_Judicial</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nuevo Selector ESTADO: Pendiente, Programado, Validado, Migrado, Observado */}
              <div>
                <label className="block font-black text-slate-800 mb-1.5 uppercase text-[11px]">
                  ESTADO *
                </label>
                <select
                  value={formData.estado}
                  onChange={(e) => setFormData({ ...formData, estado: e.target.value as EstadoSede })}
                  className="w-full px-3.5 py-2.5 bg-white border-2 border-slate-300 rounded-xl text-xs font-black text-slate-900 focus:border-red-600 outline-none shadow-xs"
                >
                  <option value="Pendiente">⏳ Pendiente</option>
                  <option value="Programado">📅 Programado</option>
                  <option value="Validado">🔍 Validado</option>
                  <option value="Migrado">✅ Migrado (Completado)</option>
                  <option value="Observado">⚠️ Observado (Con Incidente)</option>
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  {formData.estado === 'Observado' && '⚠️ Estado de alerta: ingrese el detalle del incidente en Observaciones.'}
                  {formData.estado === 'Migrado' && '✅ Sede con pase a producción culminado.'}
                  {formData.estado === 'Validado' && '🔍 Pruebas técnicas superadas satisfactoriamente.'}
                  {formData.estado === 'Programado' && '📅 Fecha de visita técnica fijada.'}
                  {formData.estado === 'Pendiente' && '⏳ En espera de coordinación inicial.'}
                </span>
              </div>

              {/* Fecha Programada */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5 text-[11px]">
                  FECHA PROGRAMADA
                </label>
                <input
                  type="date"
                  value={formData.fechaProgramada || ''}
                  onChange={(e) => {
                    const d = e.target.value;
                    setFormData({
                      ...formData,
                      fechaProgramada: d,
                      estado: d && formData.estado === 'Pendiente' ? 'Programado' : formData.estado
                    });
                  }}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:border-red-600 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5 text-[11px]">
                  TÉCNICO RESPONSABLE
                </label>
                <input
                  type="text"
                  value={formData.responsable || ''}
                  onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                  placeholder="Ej. Ing. Carlos Mendoza"
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5 text-[11px]">
                  TIPO DE VISITA
                </label>
                <select
                  value={formData.tipoVisita || 'Migración'}
                  onChange={(e) => setFormData({ ...formData, tipoVisita: e.target.value as any })}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:border-red-600 outline-none"
                >
                  <option value="Migración">Migración de Enlace</option>
                  <option value="Inspección">Inspección Técnica</option>
                  <option value="Mantenimiento">Mantenimiento Preventivo / Correctivo</option>
                  <option value="Instalación">Instalación de Equipos</option>
                  <option value="Auditoría">Auditoría / Certificación</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTOR 2: DATOS DE TELECOMUNICACIONES ON EMPRESAS */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-2xs">
            <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <Network className="w-4 h-4 text-red-600" />
              <span>Infraestructura & Telecomunicaciones (ON Empresas)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-red-600 mb-1 text-[11px]">
                  CIRCUITO
                </label>
                <input
                  type="text"
                  value={formData.circuito || ''}
                  onChange={(e) => setFormData({ ...formData, circuito: e.target.value })}
                  placeholder="CIR-ON-..."
                  className="w-full px-3.5 py-2 bg-red-50/50 border border-red-200 rounded-xl font-mono font-black text-red-700 focus:bg-white focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  ANCHO DE BANDA
                </label>
                <input
                  type="text"
                  value={formData.anchoBanda || ''}
                  onChange={(e) => setFormData({ ...formData, anchoBanda: e.target.value })}
                  placeholder="100 Mbps Fibra Óptica"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  IP ROUTER GESTIÓN
                </label>
                <input
                  type="text"
                  value={formData.ipRouter || ''}
                  onChange={(e) => setFormData({ ...formData, ipRouter: e.target.value })}
                  placeholder="10.240.x.x"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                />
              </div>
            </div>
          </div>

          {/* SECTOR 3: DATOS INSTITUCIONALES DEL PODER JUDICIAL */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-2xs">
            <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <Building2 className="w-4 h-4 text-slate-700" />
              <span>Datos Institucionales del Poder Judicial</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  NOMBRE DE LA SEDE JUDICIAL *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  CÓDIGO PJ
                </label>
                <input
                  type="text"
                  value={formData.codigoSede || ''}
                  onChange={(e) => setFormData({ ...formData, codigoSede: e.target.value })}
                  placeholder="PJ-001"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                CORTE SUPERIOR DE JUSTICIA
              </label>
              <input
                type="text"
                value={formData.corte || formData.distritoJudicial || ''}
                onChange={(e) => setFormData({ ...formData, corte: e.target.value, distritoJudicial: e.target.value })}
                placeholder="Corte Superior de Justicia de..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* SECTOR 4: UBICACIÓN, DIRECCIÓN & COORDENADAS */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-2xs">
            <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <MapPin className="w-4 h-4 text-red-600" />
              <span>Ubicación Geográfica & Dirección</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  DEPARTAMENTO / REGIÓN
                </label>
                <select
                  value={formData.departamento}
                  onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                >
                  {DEPARTAMENTOS_PERU.filter(d => d !== 'Todos').map(dep => (
                    <option key={dep} value={dep}>{dep}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  PROVINCIA / CIUDAD
                </label>
                <input
                  type="text"
                  value={formData.provincia || ''}
                  onChange={(e) => setFormData({ ...formData, provincia: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                DIRECCIÓN EXACTA
              </label>
              <input
                type="text"
                value={formData.direccion || ''}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                placeholder="Av., Calle, Jr. y número"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 text-[11px]">
                  COORDENADAS GPS (LATITUD, LONGITUD)
                </label>
                {Boolean(typeof formData.coordenadas === 'string' && formData.coordenadas.trim()) && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formData.coordenadas!.trim())}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red-600 font-bold hover:underline inline-flex items-center gap-1 text-[11px]"
                  >
                    <span>Abrir en Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <input
                type="text"
                value={typeof formData.coordenadas === 'string' ? formData.coordenadas : ''}
                onChange={(e) => setFormData({ ...formData, coordenadas: e.target.value })}
                placeholder="-12.05432, -77.03456"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* SECTOR 5: OBSERVACIONES / BITÁCORA DE INCIDENTES */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-2xs">
            <label className="block font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">
              Bitácora de Observaciones & Reporte de Incidentes
            </label>
            <textarea
              rows={3}
              value={formData.observaciones || ''}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              placeholder="Detalle de incidencias, observaciones técnicas, motivos de reprogramación o acuerdos con la administración de la Corte..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none resize-none"
            />
          </div>

          {/* Botón Flotante / Inferior de Guardado */}
          <div className="pt-2 sticky bottom-0 bg-white border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cerrar Ficha
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl shadow-lg shadow-red-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all text-xs"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Sincronizando con SharePoint...</span>
                </>
              ) : saveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>¡Guardado en SharePoint!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Guardar Cambios</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
