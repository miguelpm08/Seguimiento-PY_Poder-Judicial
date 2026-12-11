'use client';

import React, { useState, useEffect } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import { ProyectoItem } from '../types/proyecto';
import { X, CheckCircle } from 'lucide-react';

interface NewSedeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (newSede: Partial<SedeItem> & { proyectoId: string }) => Promise<void>;
  proyectos: ProyectoItem[];
  defaultProyectoId: string;
  departamentos: string[];
}

export default function NewSedeModal({
  isOpen,
  onClose,
  onAdd,
  proyectos,
  defaultProyectoId,
  departamentos,
}: NewSedeModalProps) {
  const activos = proyectos.filter((p) => p.activo);
  const initialProyecto =
    activos.find((p) => p.id === defaultProyectoId) || activos[0] || proyectos[0];

  const [proyectoId, setProyectoId] = useState(initialProyecto?.id || '');
  const [circuito, setCircuito] = useState('');
  const [title, setTitle] = useState('');
  const [direccion, setDireccion] = useState('');
  const [servicio, setServicio] = useState('');
  const [departamento, setDepartamento] = useState(departamentos[0] || 'Lima');
  const [provincia, setProvincia] = useState('');
  const [distrito, setDistrito] = useState('');
  const [coordenadas, setCoordenadas] = useState('');
  const [estado, setEstado] = useState<EstadoSede>('Pendiente');
  const [subEstado, setSubEstado] = useState('');
  const [jefeProyecto, setJefeProyecto] = useState(initialProyecto?.jefeProyecto || '');
  const [gestorProyecto, setGestorProyecto] = useState(initialProyecto?.gestorProyecto || '');
  const [codigoProyecto, setCodigoProyecto] = useState(initialProyecto?.codigoProyecto || '');
  const [codigoCrm, setCodigoCrm] = useState('');
  const [fechaAlta, setFechaAlta] = useState('');
  const [proyeccionAlta, setProyeccionAlta] = useState('');
  const [mrc, setMrc] = useState('');
  const [datosProyecto, setDatosProyecto] = useState<Record<string, string>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSuccess, setCreatedSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedProyecto = proyectos.find((p) => p.id === proyectoId);
  const camposPropios = selectedProyecto?.camposPersonalizados || [];

  const handleProyectoChange = (newId: string) => {
    setProyectoId(newId);
    const proy = proyectos.find((p) => p.id === newId);
    if (proy) {
      if (proy.codigoProyecto) setCodigoProyecto(proy.codigoProyecto);
      if (proy.jefeProyecto) setJefeProyecto(proy.jefeProyecto);
      if (proy.gestorProyecto) setGestorProyecto(proy.gestorProyecto);
    }
    setDatosProyecto({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !proyectoId) return;

    setIsSubmitting(true);
    try {
      await onAdd({
        proyectoId,
        circuito: circuito.trim(),
        title: title.trim(),
        direccion: direccion.trim(),
        servicio: servicio.trim(),
        departamento: departamento.trim() || 'Lima',
        provincia: provincia.trim(),
        distrito: distrito.trim(),
        coordenadas: coordenadas.trim(),
        estado,
        subEstado: subEstado.trim(),
        jefeProyecto: jefeProyecto.trim(),
        gestorProyecto: gestorProyecto.trim(),
        codigoProyecto: codigoProyecto.trim(),
        codigoCrm: codigoCrm.trim(),
        fechaAlta: fechaAlta || undefined,
        proyeccionAlta: proyeccionAlta || undefined,
        mrc: mrc !== '' ? Number(mrc) : undefined,
        datosProyecto,
      });

      setCreatedSuccess(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setCreatedSuccess(false);
        onClose();
      }, 600);
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-md w-full max-w-2xl max-h-[90vh] flex flex-col shadow-lg overflow-hidden text-xs cursor-default [contain:layout_paint]"
      >
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-red-600 text-white font-extrabold flex items-center justify-center">
              ON
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Registrar Nuevo Circuito</h3>
              <p className="text-xs text-slate-500">
                Se guardará directamente en Supabase vinculado al proyecto seleccionado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {/* Proyecto y Circuito */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Proyecto *</label>
              <select
                required
                value={proyectoId}
                onChange={(e) => handleProyectoChange(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-semibold focus:border-red-600 outline-none"
              >
                {activos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-red-600 mb-1">Circuito (ID Único) *</label>
              <input
                type="text"
                required
                value={circuito}
                onChange={(e) => setCircuito(e.target.value)}
                placeholder="Ej. CIR-ON-4402"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono font-semibold text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Nombre y Servicio */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Nombre *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Sede Central Huancayo"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-semibold focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Servicio</label>
              <input
                type="text"
                value={servicio}
                onChange={(e) => setServicio(e.target.value)}
                placeholder="Ej. MPLS 100 Mbps"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Ubicación */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Departamento</label>
              <input
                type="text"
                list="departamentos-list"
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value)}
                placeholder="Lima"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
              <datalist id="departamentos-list">
                {departamentos.map((dep) => (
                  <option key={dep} value={dep} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Provincia</label>
              <input
                type="text"
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                placeholder="Provincia"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Distrito</label>
              <input
                type="text"
                value={distrito}
                onChange={(e) => setDistrito(e.target.value)}
                placeholder="Distrito"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Dirección</label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Av., Calle, Jr. y número"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Coordenadas</label>
              <input
                type="text"
                value={coordenadas}
                onChange={(e) => setCoordenadas(e.target.value)}
                placeholder="-12.0543, -77.0345"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Estado, Sub Estado y MRC */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Estado</label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoSede)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-semibold focus:border-red-600 outline-none"
              >
                <option value="Pendiente">Pendiente</option>
                <option value="Programado">Programado</option>
                <option value="Validado">Validado</option>
                <option value="Migrado">Migrado</option>
                <option value="Observado">Observado</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Sub Estado</label>
              <input
                type="text"
                value={subEstado}
                onChange={(e) => setSubEstado(e.target.value)}
                placeholder="Detalle de estado"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-emerald-700 mb-1">MRC (S/)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={mrc}
                onChange={(e) => setMrc(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-emerald-600 outline-none"
              />
            </div>
          </div>

          {/* Responsables y Códigos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Jefe de Proyecto</label>
              <input
                type="text"
                value={jefeProyecto}
                onChange={(e) => setJefeProyecto(e.target.value)}
                placeholder="Nombre del Jefe de Proyecto"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Gestor de Proyecto</label>
              <input
                type="text"
                value={gestorProyecto}
                onChange={(e) => setGestorProyecto(e.target.value)}
                placeholder="Nombre del Gestor de Proyecto"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Código de Proyecto</label>
              <input
                type="text"
                value={codigoProyecto}
                onChange={(e) => setCodigoProyecto(e.target.value)}
                placeholder="Ej. PRY-2026-001"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Código CRM</label>
              <input
                type="text"
                value={codigoCrm}
                onChange={(e) => setCodigoCrm(e.target.value)}
                placeholder="Ej. CRM-88421"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha de alta</label>
              <input
                type="date"
                value={fechaAlta}
                onChange={(e) => setFechaAlta(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Proyección alta</label>
              <input
                type="date"
                value={proyeccionAlta}
                onChange={(e) => setProyeccionAlta(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Información adicional del proyecto seleccionado */}
          {camposPropios.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Información adicional
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {camposPropios.map((campo) => (
                  <div key={campo.key} className={campo.type === 'textarea' ? 'sm:col-span-2' : ''}>
                    <label className="block font-bold text-slate-700 mb-1">{campo.label}</label>
                    {campo.type === 'textarea' ? (
                      <textarea
                        rows={2}
                        value={datosProyecto[campo.key] || ''}
                        onChange={(e) =>
                          setDatosProyecto((prev) => ({ ...prev, [campo.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none resize-none"
                      />
                    ) : campo.type === 'select' && campo.options && campo.options.length > 0 ? (
                      <select
                        value={datosProyecto[campo.key] || ''}
                        onChange={(e) =>
                          setDatosProyecto((prev) => ({ ...prev, [campo.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                      >
                        <option value="">Seleccionar...</option>
                        {campo.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={campo.type === 'date' ? 'date' : 'text'}
                        value={datosProyecto[campo.key] || ''}
                        onChange={(e) =>
                          setDatosProyecto((prev) => ({ ...prev, [campo.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Botones */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !proyectoId}
              className="px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold flex items-center gap-2 cursor-pointer"
            >
              {createdSuccess ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>¡Registrado!</span>
                </>
              ) : (
                <span>{isSubmitting ? 'Guardando...' : 'Registrar Circuito'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
