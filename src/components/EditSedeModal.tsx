'use client';

import React, { useState, useEffect } from 'react';
import { SedeItem, EstadoOperativo, EstadoProgramacion } from '../types/sede';
import { X, Calendar, MapPin, Building, Network, CheckCircle, Radio } from 'lucide-react';
import { DEPARTAMENTOS_PERU } from '../lib/mockData';

interface EditSedeModalProps {
  sede: SedeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSede: SedeItem) => Promise<void>;
}

export default function EditSedeModal({
  sede,
  isOpen,
  onClose,
  onSave,
}: EditSedeModalProps) {
  const [formData, setFormData] = useState<SedeItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (sede) {
      setFormData({ ...sede });
      setSaveSuccess(false);
    }
  }, [sede]);

  if (!isOpen || !formData) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    setIsSaving(true);
    try {
      await onSave(formData);
      setSaveSuccess(true);
      setTimeout(() => {
        setIsSaving(false);
        onClose();
      }, 700);
    } catch (err) {
      setIsSaving(false);
      alert('Error al guardar los cambios en SharePoint');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Cabecera del Modal */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white font-extrabold flex items-center justify-center shadow-xs">
              ON
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Editar Ficha Técnica & Programación
              </h3>
              <p className="text-xs text-slate-500">
                Sincronización directa con SharePoint List: <strong className="text-red-600 font-mono">BD_Poder_Judicial</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 text-xs">
          
          {/* Identificación de Sede */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Nombre de la Sede Judicial *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 font-semibold focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Código PJ
              </label>
              <input
                type="text"
                value={formData.codigoSede || ''}
                onChange={(e) => setFormData({ ...formData, codigoSede: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 font-mono font-bold focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Corte y Telecomunicaciones ON Empresas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Corte Superior
              </label>
              <input
                type="text"
                value={formData.corte || formData.distritoJudicial || ''}
                onChange={(e) => setFormData({ ...formData, corte: e.target.value, distritoJudicial: e.target.value })}
                placeholder="Corte Superior de..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-red-600 mb-1">
                Circuito ON Empresas
              </label>
              <input
                type="text"
                value={formData.circuito || ''}
                onChange={(e) => setFormData({ ...formData, circuito: e.target.value })}
                placeholder="CIR-ON-..."
                className="w-full px-3 py-2 bg-red-50/40 border border-red-200 rounded-xl text-slate-900 font-mono font-bold focus:bg-white focus:border-red-600 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Ancho de Banda / Enlace
              </label>
              <input
                type="text"
                value={formData.anchoBanda || ''}
                onChange={(e) => setFormData({ ...formData, anchoBanda: e.target.value })}
                placeholder="100 Mbps Fibra Óptica"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Ubicación y Coordenadas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Departamento / Región
              </label>
              <select
                value={formData.departamento}
                onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:border-red-600 outline-none"
              >
                {DEPARTAMENTOS_PERU.filter(d => d !== 'Todos').map(dep => (
                  <option key={dep} value={dep}>{dep}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Dirección
              </label>
              <input
                type="text"
                value={formData.direccion || ''}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Coordenadas GPS (Lat, Long)
              </label>
              <input
                type="text"
                value={formData.coordenadas || ''}
                onChange={(e) => setFormData({ ...formData, coordenadas: e.target.value })}
                placeholder="-12.05432, -77.03456"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Módulo de Programación (Fondo con toque rojo institucional) */}
          <div className="p-4 rounded-xl bg-red-50/50 border border-red-200 space-y-3">
            <div className="flex items-center gap-1.5 text-red-700 font-bold uppercase tracking-wider text-[11px]">
              <Calendar className="w-4 h-4 text-red-600" />
              <span>Programación Operativa de Sede</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Fecha Programada
                </label>
                <input
                  type="date"
                  value={formData.fechaProgramada || ''}
                  onChange={(e) => {
                    const d = e.target.value;
                    setFormData({
                      ...formData,
                      fechaProgramada: d,
                      estadoProgramacion: d && formData.estadoProgramacion === 'Pendiente' ? 'Programada' : formData.estadoProgramacion
                    });
                  }}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Estado de Programación
                </label>
                <select
                  value={formData.estadoProgramacion}
                  onChange={(e) => setFormData({ ...formData, estadoProgramacion: e.target.value as EstadoProgramacion })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-semibold focus:border-red-600 outline-none"
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="Programada">Programada</option>
                  <option value="En Ejecución">En Ejecución</option>
                  <option value="Atendida">Atendida</option>
                  <option value="Reprogramada">Reprogramada</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Técnico / Responsable
                </label>
                <input
                  type="text"
                  value={formData.responsable || ''}
                  onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                  placeholder="Ing. Asignado"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-red-600 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Estado Operativo y Observaciones */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Estado Operativo de Conectividad
              </label>
              <select
                value={formData.estadoOperativo}
                onChange={(e) => setFormData({ ...formData, estadoOperativo: e.target.value as EstadoOperativo })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:bg-white focus:border-red-600 outline-none"
              >
                <option value="Operativo">Operativo</option>
                <option value="En Mantenimiento">En Mantenimiento</option>
                <option value="Requiere Atención">Requiere Atención</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Observaciones Técnicas / Bitácora
              </label>
              <textarea
                rows={2}
                value={formData.observaciones || ''}
                onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                placeholder="Incidencias, acuerdos o detalles de la visita..."
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none resize-none"
              />
            </div>
          </div>

          {/* Botones de acción */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md shadow-red-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
            >
              {isSaving ? (
                <span>Guardando en SharePoint...</span>
              ) : saveSuccess ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>¡Guardado con Éxito!</span>
                </>
              ) : (
                <span>Guardar Cambios</span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
