'use client';

import React, { useState, useEffect } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import {
  ArrowLeft,
  Building2,
  MapPin,
  CheckCircle2,
  ExternalLink,
  Save,
  Coins,
  Copy,
  Check,
  AlertTriangle
} from 'lucide-react';
import { formatMRC } from '../lib/format';

interface SedeDetailSubScreenProps {
  sede: SedeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSede: SedeItem) => Promise<void>;
  readOnly?: boolean; // Rol lector: puede consultar pero no guardar (la API también lo bloquea)
}

export default function SedeDetailSubScreen({
  sede,
  isOpen,
  onClose,
  onSave,
  readOnly = false,
}: SedeDetailSubScreenProps) {
  const [formData, setFormData] = useState<SedeItem | null>(sede ? { ...sede } : null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  const handleCopy = (text: string, fieldKey: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => {
      setCopiedField(null);
    }, 1800);
  };

  useEffect(() => {
    if (sede) {
      setFormData({ ...sede });
      setSaveSuccess(false);
      setShowUnsavedModal(false);
    }
  }, [sede]);

  // Verificar si hay cambios sin guardar respecto a los datos originales de la sede
  const checkHasChanges = () => {
    if (!sede || !formData) return false;
    const sEstado = sede.estado || 'Pendiente';
    const fEstado = formData.estado || 'Pendiente';
    const sFecha = sede.fechaProgramada || '';
    const fFecha = formData.fechaProgramada || '';
    const sResp = sede.responsable || '';
    const fResp = formData.responsable || '';
    const sTipo = sede.tipoVisita || 'Migración';
    const fTipo = formData.tipoVisita || 'Migración';
    const sDir = (sede.direccion || '').trim();
    const fDir = (formData.direccion || '').trim();
    const sCoord = typeof sede.coordenadas === 'string' ? sede.coordenadas.trim() : '';
    const fCoord = typeof formData.coordenadas === 'string' ? formData.coordenadas.trim() : '';
    const sObs = (sede.observaciones || '').trim();
    const fObs = (formData.observaciones || '').trim();

    return (
      sEstado !== fEstado ||
      sFecha !== fFecha ||
      sResp !== fResp ||
      sTipo !== fTipo ||
      sDir !== fDir ||
      sCoord !== fCoord ||
      sObs !== fObs
    );
  };

  // Manejador de solicitud de cierre
  const handleRequestClose = () => {
    if (!readOnly && checkHasChanges()) {
      setShowUnsavedModal(true);
    } else {
      onClose();
    }
  };

  // Guardar cambios y luego salir
  const handleSaveAndExit = async () => {
    if (!formData) return;
    setIsSaving(true);
    try {
      await onSave(formData);
      setShowUnsavedModal(false);
      onClose();
    } catch {
      // El aviso de error lo muestra la página principal; el panel queda abierto
    } finally {
      setIsSaving(false);
    }
  };

  // Descartar cambios y salir
  const handleDiscardAndExit = () => {
    if (sede) {
      setFormData({ ...sede });
    }
    setShowUnsavedModal(false);
    onClose();
  };

  // Cancelar y continuar editando
  const handleCancelExit = () => {
    setShowUnsavedModal(false);
  };

  // Cerrar o consultar al presionar la tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showUnsavedModal) {
          setShowUnsavedModal(false);
        } else if (checkHasChanges()) {
          setShowUnsavedModal(true);
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, formData, sede, showUnsavedModal]);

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
    if (!formData || readOnly) return;

    setIsSaving(true);
    try {
      await onSave(formData);
      setSaveSuccess(true);
      setTimeout(() => {
        setIsSaving(false);
      }, 1500);
    } catch {
      // El aviso de error lo muestra la página principal
      setIsSaving(false);
    }
  };

  // Retorno condicional estricto DESPUÉS de todos los hooks de React
  if (!isOpen || !formData) return null;

  return (
    <div
      onClick={handleRequestClose}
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
              onClick={handleRequestClose}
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
          </div>
        </div>

        {/* Contenido Desplazable de la Sub-pantalla */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          
          {/* CUADRO UNIFICADO: DATOS GENERALES */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-red-600" />
                <span>Datos Generales</span>
              </span>
              {formData.sector && (
                <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px] uppercase tracking-wider">
                  Sector {formData.sector}
                </span>
              )}
            </div>

            {/* Fila 1: Nombre de Sede y Código PJ (Solo lectura, seleccionable y copiable) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    NOMBRE DE LA SEDE JUDICIAL
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.title || '', 'title')}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar nombre de sede"
                  >
                    {copiedField === 'title' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formData.title || ''}
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl font-bold text-slate-800 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    CÓDIGO PJ
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.codigoSede || '', 'codigoSede')}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar código PJ"
                  >
                    {copiedField === 'codigoSede' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formData.codigoSede || ''}
                  placeholder="PJ-001"
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl font-mono font-bold text-slate-800 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
                />
              </div>
            </div>

            {/* Fila 2: Corte Superior de Justicia (Solo lectura, seleccionable y copiable) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 text-[11px]">
                  CORTE SUPERIOR DE JUSTICIA
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy(formData.corte || formData.distritoJudicial || '', 'corte')}
                  className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                  title="Copiar corte superior"
                >
                  {copiedField === 'corte' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                readOnly
                value={formData.corte || formData.distritoJudicial || ''}
                placeholder="Corte Superior de Justicia"
                className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl font-semibold text-slate-800 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                title="Selecciona o copia el texto"
              />
            </div>

            {/* Fila 3: Telecomunicaciones ON Empresas (Circuito, Tipo de Sede y MRC) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-slate-200/60">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    CIRCUITO ON
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.circuito || '', 'circuito')}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar circuito ON"
                  >
                    {copiedField === 'circuito' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formData.circuito || ''}
                  placeholder="CIR-ON-..."
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl font-mono font-bold text-slate-800 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    TIPO DE SEDE
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.anchoBanda || 'Tipo 1', 'anchoBanda')}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar tipo de sede"
                  >
                    {copiedField === 'anchoBanda' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formData.anchoBanda || 'Tipo 1'}
                  placeholder="Tipo 1, Tipo 2..."
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl text-slate-800 font-semibold cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-emerald-800 text-[11px] flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-emerald-600" />
                    <span>MRC (CARGO MENSUAL)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formatMRC(formData.mrc), 'mrc')}
                    className="inline-flex items-center gap-1 text-[10px] text-emerald-700 hover:text-emerald-900 bg-emerald-100/80 hover:bg-emerald-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar MRC"
                  >
                    {copiedField === 'mrc' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-800 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formatMRC(formData.mrc)}
                  className="w-full px-3.5 py-2 bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-300 rounded-xl font-mono font-black text-emerald-900 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-emerald-400 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
                />
              </div>
            </div>

            {/* Fila 4: Control Operativo: ESTADO & Fecha Programada */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-200/60">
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

            {/* Fila 5: Coordinador Responsable & Tipo de Visita */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5 text-[11px]">
                  COORDINADOR RESPONSABLE
                </label>
                <select
                  value={formData.responsable || ''}
                  onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:border-red-600 outline-none"
                >
                  <option value="">Seleccionar Coordinador...</option>
                  <option value="Rodrigo Romero">Rodrigo Romero (Sector CENTRO)</option>
                  <option value="Angel Cruz">Angel Cruz (Sector SUR)</option>
                  <option value="Noemi Rivera">Noemi Rivera (Sector NORTE)</option>
                  <option value="Miguel Pando">Miguel Pando (Sector SELVA)</option>
                  {formData.responsable && !['Rodrigo Romero', 'Angel Cruz', 'Noemi Rivera', 'Miguel Pando'].includes(formData.responsable) && (
                    <option value={formData.responsable}>{formData.responsable}</option>
                  )}
                </select>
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

          {/* SECTOR 4: UBICACIÓN, DIRECCIÓN & COORDENADAS */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-2xs">
            <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <MapPin className="w-4 h-4 text-red-600" />
              <span>Ubicación Geográfica & Dirección</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    DEPARTAMENTO / REGIÓN
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.departamento || '', 'departamento')}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar departamento"
                  >
                    {copiedField === 'departamento' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formData.departamento || ''}
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl font-semibold text-slate-800 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    PROVINCIA / CIUDAD
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.provincia || '', 'provincia')}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
                    title="Copiar provincia"
                  >
                    {copiedField === 'provincia' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={formData.provincia || ''}
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-xl font-semibold text-slate-800 cursor-text select-text focus:outline-none focus:ring-1 focus:ring-slate-300 shadow-2xs transition-colors"
                  title="Selecciona o copia el texto"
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

          {/* Botón Inferior de Guardado & Cerrar */}
          <div className="pt-3 sticky bottom-0 bg-white border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={isSaving}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Cerrar
            </button>
            {!readOnly && (
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto px-8 py-2.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all text-xs"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Guardando cambios...</span>
                </>
              ) : saveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>¡Guardado con éxito!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Guardar Cambios</span>
                </>
              )}
            </button>
            )}
          </div>

        </form>

      </div>

      {/* Recuadro Modal de Confirmación: Cambios sin Guardar */}
      {showUnsavedModal && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={(e) => {
            e.stopPropagation();
            setShowUnsavedModal(false);
          }}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 text-center animate-scaleUp cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200 shadow-xs">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <h3 className="text-base font-black text-slate-900 mb-2">
              ¿Deseas guardar los cambios antes de salir?
            </h3>

            <p className="text-xs text-slate-600 mb-6 leading-relaxed">
              Has realizado modificaciones en la ficha técnica de <strong className="text-slate-900">{formData.title}</strong> que aún no han sido guardadas.
            </p>

            <div className="flex flex-col gap-2.5">
              {/* Botón 1: Guardar cambios y salir */}
              <button
                type="button"
                onClick={handleSaveAndExit}
                disabled={isSaving}
                className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-600/20 cursor-pointer transition-all disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Guardando y saliendo...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Guardar cambios</span>
                  </>
                )}
              </button>

              {/* Botón 2: Salir sin guardar */}
              <button
                type="button"
                onClick={handleDiscardAndExit}
                disabled={isSaving}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
              >
                Salir sin guardar
              </button>

              {/* Botón 3: Cancelar / Seguir editando */}
              <button
                type="button"
                onClick={handleCancelExit}
                disabled={isSaving}
                className="w-full py-2 text-slate-400 hover:text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancelar y continuar editando
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
