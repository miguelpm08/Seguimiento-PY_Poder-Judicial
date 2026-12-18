'use client';

import React, { useState, useEffect, useEffectEvent } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import { ProyectoItem } from '../types/proyecto';
import { AtencionItem, ESTADOS_ATENCION, EstadoAtencion } from '../types/atencion';
import { parseNotasTarea } from '../types/tarea';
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
  AlertTriangle,
  Layers,
  History,
  Plus,
  MessageSquare,
  Pencil,
  Trash2,
  Send,
} from 'lucide-react';

function formatNotaFecha(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function CopyButton({
  value,
  fieldKey,
  label,
  copiedField,
  onCopy,
}: {
  value: string;
  fieldKey: string;
  label: string;
  copiedField: string | null;
  onCopy: (text: string, fieldKey: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onCopy(value, fieldKey)}
      className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors font-medium cursor-pointer"
      title={`Copiar ${label}`}
    >
      {copiedField === fieldKey ? (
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
  );
}

interface SedeDetailSubScreenProps {
  sede: SedeItem | null;
  proyectos: ProyectoItem[];
  atenciones: AtencionItem[];
  onAddAtencion?: (fields: {
    proyectoId: string;
    sedeId: string;
    circuito?: string;
    sedeNombre?: string;
    area: string;
    motivoAtencion: string;
    fechaProgramacion: string;
    estado: EstadoAtencion;
    horaInicio?: string;
    horaFin?: string;
    comentarios?: string;
  }) => Promise<void>;
  onNotaAccion?: (
    sedeId: string,
    notaAccion:
      | { tipo: 'add'; texto: string }
      | { tipo: 'edit'; notaId: string; texto: string }
      | { tipo: 'delete'; notaId: string }
  ) => Promise<SedeItem>;
  currentUsername?: string;
  currentUserNombre?: string;
  canDeleteNotas?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSede: SedeItem) => Promise<void>;
  readOnly?: boolean;
  canChangeProyecto?: boolean;
}

export default function SedeDetailSubScreen({
  sede,
  proyectos,
  atenciones,
  onAddAtencion,
  onNotaAccion,
  currentUsername = '',
  currentUserNombre = 'Usuario',
  canDeleteNotas = false,
  isOpen,
  onClose,
  onSave,
  readOnly = false,
  canChangeProyecto = false,
}: SedeDetailSubScreenProps) {
  const [formData, setFormData] = useState<SedeItem | null>(
    sede ? { ...sede, datosProyecto: { ...(sede.datosProyecto || {}) } } : null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  // Pestaña activa del panel derecho: Histórico de Atenciones vs Comentarios / Notas
  const [rightTab, setRightTab] = useState<'atenciones' | 'notas'>('atenciones');
  const [nuevaNota, setNuevaNota] = useState('');
  const [isAddingNota, setIsAddingNota] = useState(false);
  const [editingNotaId, setEditingNotaId] = useState<string | null>(null);
  const [editingNotaText, setEditingNotaText] = useState('');

  // Registro rápido de atención desde la ficha
  const [showNewAtencion, setShowNewAtencion] = useState(false);
  const [atArea, setAtArea] = useState('');
  const [atMotivo, setAtMotivo] = useState('');
  const [atFecha, setAtFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [atEstado, setAtEstado] = useState<EstadoAtencion>('Programada');
  const [atHoraInicio, setAtHoraInicio] = useState('');
  const [atHoraFin, setAtHoraFin] = useState('');
  const [atComentarios, setAtComentarios] = useState('');
  const [isSavingAtencion, setIsSavingAtencion] = useState(false);

  const handleCopy = (text: string, fieldKey: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const checkHasChanges = () => {
    if (!sede || !formData) return false;
    const norm = (v?: string) => (v || '').trim();
    const origMrc = sede.mrc ?? '';
    const currMrc = formData.mrc ?? '';

    if (
      sede.proyectoId !== formData.proyectoId ||
      norm(sede.circuito) !== norm(formData.circuito) ||
      norm(sede.title) !== norm(formData.title) ||
      norm(sede.direccion) !== norm(formData.direccion) ||
      norm(sede.servicio) !== norm(formData.servicio) ||
      norm(sede.distrito) !== norm(formData.distrito) ||
      norm(sede.provincia) !== norm(formData.provincia) ||
      norm(sede.departamento) !== norm(formData.departamento) ||
      norm(sede.coordenadas) !== norm(formData.coordenadas) ||
      sede.estado !== formData.estado ||
      norm(sede.subEstado) !== norm(formData.subEstado) ||
      norm(sede.jefeProyecto) !== norm(formData.jefeProyecto) ||
      norm(sede.gestorProyecto) !== norm(formData.gestorProyecto) ||
      norm(sede.codigoProyecto) !== norm(formData.codigoProyecto) ||
      norm(sede.codigoCrm) !== norm(formData.codigoCrm) ||
      norm(sede.fechaAlta) !== norm(formData.fechaAlta) ||
      norm(sede.proyeccionAlta) !== norm(formData.proyeccionAlta) ||
      String(origMrc) !== String(currMrc)
    ) {
      return true;
    }

    const keys = new Set([
      ...Object.keys(sede.datosProyecto || {}),
      ...Object.keys(formData.datosProyecto || {}),
    ]);
    for (const k of keys) {
      if (k === '__notas_circuito') continue;
      if (norm(sede.datosProyecto?.[k]) !== norm(formData.datosProyecto?.[k])) {
        return true;
      }
    }
    return false;
  };

  const handleRequestClose = () => {
    if (!readOnly && checkHasChanges()) {
      setShowUnsavedModal(true);
    } else {
      onClose();
    }
  };

  const buildPayloadPreservingNotas = (draft: SedeItem): SedeItem => {
    const nextDatos = { ...(draft.datosProyecto || {}) };
    const latestNotas = sede?.datosProyecto?.__notas_circuito;
    if (latestNotas) {
      nextDatos.__notas_circuito = latestNotas;
    } else {
      delete nextDatos.__notas_circuito;
    }
    return { ...draft, datosProyecto: nextDatos };
  };

  const handleSaveAndExit = async () => {
    if (!formData) return;
    setIsSaving(true);
    try {
      await onSave(buildPayloadPreservingNotas(formData));
      setShowUnsavedModal(false);
      onClose();
    } catch {
      // El aviso de error lo muestra la página principal
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardAndExit = () => {
    if (sede) {
      setFormData({ ...sede, datosProyecto: { ...(sede.datosProyecto || {}) } });
    }
    setShowUnsavedModal(false);
    onClose();
  };

  const onEscape = useEffectEvent(() => {
    if (showUnsavedModal) {
      setShowUnsavedModal(false);
    } else if (!readOnly && checkHasChanges()) {
      setShowUnsavedModal(true);
    } else {
      onClose();
    }
  });

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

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
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData || readOnly) return;

    setIsSaving(true);
    try {
      await onSave(buildPayloadPreservingNotas(formData));
      setIsSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch {
      setIsSaving(false);
    }
  };

  const notasCircuito = parseNotasTarea(
    sede?.datosProyecto?.__notas_circuito,
    sede?.updatedBy || 'Usuario',
    sede?.lastModified
  ).sort((a, b) => {
    const ta = new Date(a.fecha).getTime();
    const tb = new Date(b.fecha).getTime();
    if (!Number.isNaN(ta) && !Number.isNaN(tb) && tb !== ta) return tb - ta;
    return (b.fecha || '').localeCompare(a.fecha || '');
  });

  const handleAddNota = async () => {
    if (!sede || !onNotaAccion || readOnly || !nuevaNota.trim() || isAddingNota) return;
    setIsAddingNota(true);
    try {
      await onNotaAccion(sede.id, { tipo: 'add', texto: nuevaNota.trim() });
      setNuevaNota('');
    } finally {
      setIsAddingNota(false);
    }
  };

  const handleSaveEditedNota = async (notaId: string) => {
    if (!sede || !onNotaAccion || readOnly || !editingNotaText.trim()) return;
    try {
      await onNotaAccion(sede.id, { tipo: 'edit', notaId, texto: editingNotaText.trim() });
      setEditingNotaId(null);
      setEditingNotaText('');
    } catch {
      // El aviso de error lo muestra la página principal
    }
  };

  const handleDeleteNota = async (notaId: string) => {
    if (!sede || !onNotaAccion || readOnly) return;
    if (!window.confirm('¿Eliminar esta nota?')) return;
    try {
      await onNotaAccion(sede.id, { tipo: 'delete', notaId });
      if (editingNotaId === notaId) {
        setEditingNotaId(null);
        setEditingNotaText('');
      }
    } catch {
      // El aviso de error lo muestra la página principal
    }
  };

  if (!isOpen || !formData) return null;

  const proyectoActual = proyectos.find((p) => p.id === formData.proyectoId);
  const camposPropios = proyectoActual?.camposPersonalizados || [];

  const updateCustomField = (key: string, value: string) => {
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            datosProyecto: {
              ...prev.datosProyecto,
              [key]: value,
            },
          }
        : prev
    );
  };

  return (
    <div
      onClick={handleRequestClose}
      className="fixed inset-0 z-50 overflow-hidden bg-slate-950/65 flex items-center justify-center p-2 sm:p-3 cursor-pointer overscroll-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[min(96vw,calc(96vh*16/9))] h-[min(96vh,calc(96vw*9/16))] max-md:w-[96vw] max-md:h-[94vh] bg-white rounded-xl shadow-lg flex flex-col border border-slate-200 overflow-hidden cursor-default [contain:layout_paint]"
      >
        {/* Cabecera */}
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleRequestClose}
              className="p-2 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver</span>
            </button>
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest block truncate">
                {proyectoActual?.nombre || 'Ficha Técnica de Circuito'}
              </span>
              <h2 className="text-base font-extrabold text-slate-900 leading-tight truncate">
                {formData.title}
              </h2>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-wider border shrink-0 ${getStatusBadge(formData.estado)}`}>
            {formData.estado}
          </span>
        </div>

        {/* Cuerpo dividido: 40% izquierda (Información) / 60% derecha (Histórico de Atenciones) */}
        <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col text-xs">
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* COLUMNA IZQUIERDA (40%): Toda la información del circuito */}
            <div className="w-full lg:w-[40%] lg:shrink-0 lg:border-r border-slate-200 overflow-y-auto overscroll-contain p-5 space-y-4">
          {/* SECCIÓN 1: IDENTIFICACIÓN, PROYECTO & MRC */}
          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-red-600" />
                <span>Identificadores y Datos Principales</span>
              </span>
              {formData.updatedBy && (
                <span className="text-[10px] text-slate-400">
                  Últ. edición: {formData.updatedBy}
                </span>
              )}
            </div>

            {/* Proyecto + Circuito */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">
                  PROYECTO (1.er ID)
                </label>
                {canChangeProyecto && !readOnly ? (
                  <select
                    value={formData.proyectoId}
                    onChange={(e) => setFormData({ ...formData, proyectoId: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none"
                  >
                    {proyectos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value={proyectoActual?.nombre || ''}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-md font-semibold text-slate-800 outline-none"
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">CIRCUITO (2.do ID)</label>
                  <CopyButton
                    value={formData.circuito || ''}
                    fieldKey="circuito"
                    label="circuito"
                    copiedField={copiedField}
                    onCopy={handleCopy}
                  />
                </div>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.circuito || ''}
                  onChange={(e) => setFormData({ ...formData, circuito: e.target.value })}
                  placeholder="Código único de circuito"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono font-bold text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>
            </div>

            {/* Nombre */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 text-[11px]">NOMBRE *</label>
                <CopyButton
                  value={formData.title || ''}
                  fieldKey="title"
                  label="nombre"
                  copiedField={copiedField}
                  onCopy={handleCopy}
                />
              </div>
              <input
                type="text"
                required
                readOnly={readOnly}
                value={formData.title || ''}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-bold text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
              />
            </div>

            {/* Servicio, Código de Proyecto, Código CRM, MRC */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">SERVICIO</label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.servicio || ''}
                  onChange={(e) => setFormData({ ...formData, servicio: e.target.value })}
                  placeholder="Ej. Internet Dedicado 100 Mbps, MPLS..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="font-bold text-emerald-800 text-[11px] flex items-center gap-1 mb-1">
                  <Coins className="w-3.5 h-3.5 text-emerald-600" />
                  <span>MRC (S/)</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  readOnly={readOnly}
                  value={formData.mrc ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      mrc: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-emerald-50/60 border border-emerald-300 rounded-md font-mono font-bold text-emerald-900 focus:border-emerald-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">
                  CÓDIGO DE PROYECTO
                </label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.codigoProyecto || ''}
                  onChange={(e) => setFormData({ ...formData, codigoProyecto: e.target.value })}
                  placeholder="Ej. PRY-2026-001"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">CÓDIGO CRM</label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.codigoCrm || ''}
                  onChange={(e) => setFormData({ ...formData, codigoCrm: e.target.value })}
                  placeholder="Ej. CRM-88421"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>
            </div>

            {/* Estado, Sub Estado, Jefe de Proyecto, Gestor de Proyecto */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70">
              <div>
                <label className="block font-bold text-slate-800 mb-1 text-[11px]">ESTADO *</label>
                <select
                  disabled={readOnly}
                  value={formData.estado}
                  onChange={(e) => setFormData({ ...formData, estado: e.target.value as EstadoSede })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-bold text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="Programado">Programado</option>
                  <option value="Validado">Validado</option>
                  <option value="Migrado">Migrado</option>
                  <option value="Observado">Observado</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">SUB ESTADO</label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.subEstado || ''}
                  onChange={(e) => setFormData({ ...formData, subEstado: e.target.value })}
                  placeholder="Ej. En factibilidad, Permisos municipales..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  JEFE DE PROYECTO
                </label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.jefeProyecto || ''}
                  onChange={(e) => setFormData({ ...formData, jefeProyecto: e.target.value })}
                  placeholder="Nombre del Jefe de Proyecto"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  GESTOR DE PROYECTO
                </label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.gestorProyecto || ''}
                  onChange={(e) => setFormData({ ...formData, gestorProyecto: e.target.value })}
                  placeholder="Nombre del Gestor de Proyecto"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  FECHA DE ALTA
                </label>
                <input
                  type="date"
                  readOnly={readOnly}
                  value={formData.fechaAlta || ''}
                  onChange={(e) => setFormData({ ...formData, fechaAlta: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  PROYECCIÓN ALTA
                </label>
                <input
                  type="date"
                  readOnly={readOnly}
                  value={formData.proyeccionAlta || ''}
                  onChange={(e) => setFormData({ ...formData, proyeccionAlta: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 2: UBICACIÓN GEOGRÁFICA */}
          <div className="p-4 rounded-md bg-white border border-slate-200 space-y-3.5">
            <span className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <MapPin className="w-4 h-4 text-red-600" />
              <span>Ubicación Geográfica & Dirección</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">
                  DEPARTAMENTO
                </label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.departamento || ''}
                  onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">PROVINCIA</label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.provincia || ''}
                  onChange={(e) => setFormData({ ...formData, provincia: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-[11px] mb-1">DISTRITO</label>
                <input
                  type="text"
                  readOnly={readOnly}
                  value={formData.distrito || ''}
                  onChange={(e) => setFormData({ ...formData, distrito: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 text-[11px]">DIRECCIÓN</label>
              <input
                type="text"
                readOnly={readOnly}
                value={formData.direccion || ''}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                placeholder="Av., Calle, Jr. y número"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 text-[11px]">
                  COORDENADAS GPS (LATITUD, LONGITUD)
                </label>
                {Boolean(formData.coordenadas?.trim()) && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      formData.coordenadas!.trim()
                    )}`}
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
                readOnly={readOnly}
                value={formData.coordenadas || ''}
                onChange={(e) => setFormData({ ...formData, coordenadas: e.target.value })}
                placeholder="-12.05432, -77.03456"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
              />
            </div>
          </div>

          {/* SECCIÓN 3: INFORMACIÓN ADICIONAL DEL PROYECTO */}
          {camposPropios.length > 0 && (
            <div className="p-4 rounded-md bg-white border border-slate-200 space-y-3.5">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                <Layers className="w-4 h-4 text-red-600" />
                <span>Información adicional</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {camposPropios.map((campo) => {
                  const val = formData.datosProyecto?.[campo.key] || '';
                  const isFull = campo.type === 'textarea';
                  return (
                    <div key={campo.key} className={isFull ? 'sm:col-span-2' : ''}>
                      <label className="block font-bold text-slate-700 text-[11px] mb-1 uppercase">
                        {campo.label}
                      </label>
                      {campo.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          readOnly={readOnly}
                          value={val}
                          onChange={(e) => updateCustomField(campo.key, e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none resize-none read-only:bg-slate-100"
                        />
                      ) : campo.type === 'select' && campo.options && campo.options.length > 0 ? (
                        <select
                          disabled={readOnly}
                          value={val}
                          onChange={(e) => updateCustomField(campo.key, e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
                        >
                          <option value="">Seleccionar...</option>
                          {campo.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                          {val && !campo.options.includes(val) && <option value={val}>{val}</option>}
                        </select>
                      ) : (
                        <input
                          type={campo.type === 'date' ? 'date' : 'text'}
                          readOnly={readOnly}
                          value={val}
                          onChange={(e) => updateCustomField(campo.key, e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

            </div>

            {/* COLUMNA DERECHA (60%): Selector entre Histórico de Atenciones y Comentarios / Notas */}
            <div className="w-full lg:w-[60%] flex-1 min-h-0 flex flex-col bg-slate-50/50">
              {/* Barra superior de pestañas */}
              <div className="px-5 pt-3.5 pb-2.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0 flex-wrap">
                <div className="inline-flex rounded-md border border-slate-200 bg-slate-100/90 p-0.5">
                  <button
                    type="button"
                    onClick={() => setRightTab('atenciones')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                      rightTab === 'atenciones'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <History
                      className={`w-3.5 h-3.5 ${
                        rightTab === 'atenciones' ? 'text-red-600' : 'text-slate-400'
                      }`}
                    />
                    <span>Histórico de Atenciones</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
                      {atenciones.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightTab('notas')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                      rightTab === 'notas'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <MessageSquare
                      className={`w-3.5 h-3.5 ${
                        rightTab === 'notas' ? 'text-red-600' : 'text-slate-400'
                      }`}
                    />
                    <span>Comentarios / Notas</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
                      {notasCircuito.length}
                    </span>
                  </button>
                </div>

                {rightTab === 'atenciones' && !readOnly && onAddAtencion && (
                  <button
                    type="button"
                    onClick={() => setShowNewAtencion((v) => !v)}
                    className="px-2.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showNewAtencion ? 'Cerrar formulario' : 'Registrar atención'}</span>
                  </button>
                )}

                {rightTab === 'notas' && (
                  <span className="text-[11px] text-slate-400">
                    Autor, fecha y hora automáticos
                  </span>
                )}
              </div>

              {rightTab === 'atenciones' ? (
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
                  <div className="p-5 rounded-md bg-white border border-slate-200 space-y-4">
                    {showNewAtencion && !readOnly && onAddAtencion && (
              <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">ÁREA *</label>
                    <input
                      type="text"
                      value={atArea}
                      onChange={(e) => setAtArea(e.target.value)}
                      placeholder="Operaciones, NOC, Planta Externa..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">
                      FECHA DE PROGRAMACIÓN *
                    </label>
                    <input
                      type="date"
                      value={atFecha}
                      onChange={(e) => setAtFecha(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">ESTADO</label>
                    <select
                      value={atEstado}
                      onChange={(e) => setAtEstado(e.target.value as EstadoAtencion)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 font-semibold outline-none focus:border-red-600"
                    >
                      {ESTADOS_ATENCION.map((est) => (
                        <option key={est} value={est}>
                          {est}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">
                      MOTIVO DE ATENCIÓN *
                    </label>
                    <input
                      type="text"
                      value={atMotivo}
                      onChange={(e) => setAtMotivo(e.target.value)}
                      placeholder="Motivo de la atención..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">
                      HORA INICIO
                    </label>
                    <input
                      type="time"
                      value={atHoraInicio}
                      onChange={(e) => setAtHoraInicio(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono text-slate-900 outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">HORA FIN</label>
                    <input
                      type="time"
                      value={atHoraFin}
                      onChange={(e) => setAtHoraFin(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono text-slate-900 outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">COMENTARIOS</label>
                  <textarea
                    rows={2}
                    value={atComentarios}
                    onChange={(e) => setAtComentarios(e.target.value)}
                    placeholder="Detalle u observaciones..."
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 outline-none focus:border-red-600 resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isSavingAtencion || !atArea.trim() || !atMotivo.trim() || !atFecha}
                    onClick={async () => {
                      if (!formData) return;
                      setIsSavingAtencion(true);
                      try {
                        await onAddAtencion({
                          proyectoId: formData.proyectoId,
                          sedeId: formData.id,
                          circuito: formData.circuito,
                          sedeNombre: formData.title,
                          area: atArea.trim(),
                          motivoAtencion: atMotivo.trim(),
                          fechaProgramacion: atFecha,
                          estado: atEstado,
                          horaInicio: atHoraInicio || undefined,
                          horaFin: atHoraFin || undefined,
                          comentarios: atComentarios.trim(),
                        });
                        setAtArea('');
                        setAtMotivo('');
                        setAtHoraInicio('');
                        setAtHoraFin('');
                        setAtComentarios('');
                        setShowNewAtencion(false);
                      } finally {
                        setIsSavingAtencion(false);
                      }
                    }}
                    className="px-4 py-1.5 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    {isSavingAtencion ? 'Guardando...' : 'Guardar Atención'}
                  </button>
                </div>
              </div>
            )}

            {atenciones.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                No hay atenciones registradas para este circuito todavía.
              </p>
            ) : (
              <div className="space-y-2">
                {atenciones.map((at) => (
                  <div
                    key={at.id}
                    className="p-3 rounded-md bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">{at.fechaProgramacion}</span>
                        {(at.horaInicio || at.horaFin) && (
                          <span className="font-mono text-[11px] text-slate-500">
                            ({at.horaInicio || '--:--'} – {at.horaFin || '--:--'})
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded-sm bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">
                          {at.area}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-sm bg-slate-900 text-white text-[10px] font-semibold">
                          {at.estado}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-800">{at.motivoAtencion}</p>
                      {at.comentarios && (
                        <p className="text-[11px] text-slate-600">{at.comentarios}</p>
                      )}
                    </div>
                    {at.registradoPor && (
                      <span className="text-[10px] text-slate-400 shrink-0">
                        Por: {at.registradoPor}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
                  </div>
                </div>
              ) : (
                /* PESTAÑA: COMENTARIOS EN FORMATO DE NOTAS */
                <div className="flex-1 min-h-0 flex flex-col">
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3">
                    {notasCircuito.length === 0 ? (
                      <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-slate-400">
                        <MessageSquare className="w-7 h-7 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-500">
                          Aún no hay comentarios registrados en este circuito
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Agrega una nota abajo y quedará guardada con tu nombre, fecha y hora.
                        </p>
                      </div>
                    ) : (
                      notasCircuito.map((nota) => {
                        const puedeGestionarNota =
                          !readOnly &&
                          Boolean(onNotaAccion) &&
                          (canDeleteNotas || !nota.usuario || nota.usuario === currentUsername);
                        const isEditingThis = editingNotaId === nota.id;
                        return (
                          <div
                            key={nota.id}
                            className="bg-white border border-slate-200 rounded-md shadow-2xs overflow-hidden"
                          >
                            <div className="px-3 py-1.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-5 h-5 rounded-sm bg-slate-800 text-white text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                                  {nota.autor.substring(0, 1).toUpperCase()}
                                </span>
                                <span className="font-bold text-slate-900 text-[11px] truncate">
                                  {nota.autor}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-sans text-[11px] font-semibold text-slate-600 tabular-nums">
                                  {formatNotaFecha(nota.fecha)}
                                </span>
                                {puedeGestionarNota && !isEditingThis && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNotaId(nota.id);
                                        setEditingNotaText(nota.texto);
                                      }}
                                      className="p-0.5 rounded-sm text-slate-400 hover:text-slate-800 hover:bg-slate-200/70 cursor-pointer"
                                      title="Editar nota"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteNota(nota.id)}
                                      className="p-0.5 rounded-sm text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                      title="Eliminar nota"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="px-3 py-2.5">
                              {isEditingThis ? (
                                <div className="space-y-2">
                                  <textarea
                                    rows={3}
                                    value={editingNotaText}
                                    onChange={(e) => setEditingNotaText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSaveEditedNota(nota.id);
                                      } else if (e.key === 'Escape') {
                                        setEditingNotaId(null);
                                        setEditingNotaText('');
                                      }
                                    }}
                                    className="w-full p-2.5 bg-slate-50 focus:bg-white border border-slate-300 rounded-md text-xs sm:text-[13px] text-slate-900 focus:border-red-600 outline-none resize-none"
                                    autoFocus
                                  />
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNotaId(null);
                                        setEditingNotaText('');
                                      }}
                                      className="px-2.5 py-1 rounded-sm bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveEditedNota(nota.id)}
                                      disabled={!editingNotaText.trim()}
                                      className="px-2.5 py-1 rounded-sm bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Guardar</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs sm:text-[13px] text-slate-800 whitespace-pre-wrap leading-relaxed">
                                  {nota.texto}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {!readOnly && onNotaAccion && (
                    <div className="p-4 border-t border-slate-200 bg-white shrink-0 space-y-2">
                      <textarea
                        rows={2}
                        value={nuevaNota}
                        onChange={(e) => setNuevaNota(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            handleAddNota();
                          }
                        }}
                        placeholder="Escribe un comentario o nota de seguimiento... (Ctrl + Enter para agregar)"
                        className="w-full p-3 bg-slate-50 focus:bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-900 focus:border-red-600 outline-none resize-none"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          Publicando como <strong className="text-slate-600">{currentUserNombre}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={handleAddNota}
                          disabled={isAddingNota || !nuevaNota.trim()}
                          className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isAddingNota ? 'Guardando...' : 'Agregar nota'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Barra inferior fija */}
          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={isSaving}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-xs transition-colors cursor-pointer"
            >
              Cerrar
            </button>
            {!readOnly && (
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all text-xs"
              >
                {isSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Guardando...</span>
                  </>
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>¡Guardado!</span>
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

      {/* Modal de cambios sin guardar */}
      {showUnsavedModal && (
        <div
          className="fixed inset-0 z-60 bg-slate-950/65 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setShowUnsavedModal(false);
          }}
        >
          <div
            className="bg-white rounded-md shadow-2xl border border-slate-200 max-w-md w-full p-6 text-center cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3 border border-amber-200">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              ¿Guardar los cambios antes de salir?
            </h3>
            <p className="text-xs text-slate-600 mb-5">
              Has modificado la ficha de <strong className="text-slate-900">{formData.title}</strong>.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSaveAndExit}
                disabled={isSaving}
                className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
              <button
                type="button"
                onClick={handleDiscardAndExit}
                disabled={isSaving}
                className="w-full py-2 px-4 bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 font-semibold rounded-md text-xs border border-slate-200 cursor-pointer"
              >
                Salir sin guardar
              </button>
              <button
                type="button"
                onClick={() => setShowUnsavedModal(false)}
                disabled={isSaving}
                className="w-full py-1.5 text-slate-400 hover:text-slate-700 font-medium text-xs cursor-pointer"
              >
                Seguir editando
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
