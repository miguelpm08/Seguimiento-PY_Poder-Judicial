'use client';

import React, { useState } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import { X, PlusCircle, CheckCircle } from 'lucide-react';
import { DEPARTAMENTOS_PERU } from '../lib/mockData';

interface NewSedeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (newSede: Partial<SedeItem>) => Promise<void>;
}

export default function NewSedeModal({
  isOpen,
  onClose,
  onAdd,
}: NewSedeModalProps) {
  const [title, setTitle] = useState('');
  const [codigoSede, setCodigoSede] = useState('');
  const [corte, setCorte] = useState('');
  const [circuito, setCircuito] = useState('');
  const [departamento, setDepartamento] = useState('Lima');
  const [provincia, setProvincia] = useState('');
  const [direccion, setDireccion] = useState('');
  const [coordenadas, setCoordenadas] = useState('');
  const [estado, setEstado] = useState<EstadoSede>('Pendiente');
  const [fechaProgramada, setFechaProgramada] = useState('');
  const [responsable, setResponsable] = useState('');
  const [tipoVisita, setTipoVisita] = useState<'Inspección' | 'Mantenimiento' | 'Instalación' | 'Migración' | 'Auditoría'>('Migración');
  const [observaciones, setObservaciones] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSuccess, setCreatedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      await onAdd({
        title,
        codigoSede: codigoSede || `PJ-${departamento.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
        corte: corte || `Corte Superior de ${departamento}`,
        distritoJudicial: corte || `Corte Superior de ${departamento}`,
        circuito: circuito || `CIR-ON-${departamento.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 9000 + 1000)}`,
        departamento,
        provincia: provincia || departamento,
        direccion,
        coordenadas,
        estado: fechaProgramada && estado === 'Pendiente' ? 'Programado' : estado,
        fechaProgramada,
        responsable,
        tipoVisita,
        observaciones,
      });

      setCreatedSuccess(true);
      setTimeout(() => {
        setIsSubmitting(false);
        onClose();
      }, 700);
    } catch (err) {
      setIsSubmitting(false);
      alert('Error al registrar la sede');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs cursor-default"
      >
        
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white font-extrabold flex items-center justify-center shadow-xs">
              ON
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Registrar Nueva Sede Judicial
              </h3>
              <p className="text-xs text-slate-500">
                Se guardará directamente en SharePoint List <strong className="font-mono text-red-600">BD_Poder_Judicial</strong>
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
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nombre de la Sede Judicial *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Sede Modulo Básico de Justicia de Huancayo"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:bg-white focus:border-red-600 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Departamento / Región
              </label>
              <select
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              >
                {DEPARTAMENTOS_PERU.filter(d => d !== 'Todos').map(dep => (
                  <option key={dep} value={dep}>{dep}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Corte Superior
              </label>
              <input
                type="text"
                value={corte}
                onChange={(e) => setCorte(e.target.value)}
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
                value={circuito}
                onChange={(e) => setCircuito(e.target.value)}
                placeholder="CIR-ON-..."
                className="w-full px-3 py-2 bg-red-50/40 border border-red-200 rounded-xl text-slate-900 font-mono font-bold focus:bg-white focus:border-red-600 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                ESTADO INICIAL
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoSede)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:bg-white focus:border-red-600 outline-none"
              >
                <option value="Pendiente">Pendiente</option>
                <option value="Programado">Programado</option>
                <option value="Validado">Validado</option>
                <option value="Migrado">Migrado</option>
                <option value="Observado">Observado</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Dirección
              </label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Calle, avenida o número"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-red-600 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Coordenadas GPS
              </label>
              <input
                type="text"
                value={coordenadas}
                onChange={(e) => setCoordenadas(e.target.value)}
                placeholder="-12.05432, -77.03456"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:bg-white focus:border-red-600 outline-none"
              />
            </div>
          </div>

          {/* Programación inicial */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <span className="font-bold text-red-600 block uppercase tracking-wider text-[10px]">
              Programación Técnica Inicial (Opcional)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Fecha Programada</label>
                <input
                  type="date"
                  value={fechaProgramada}
                  onChange={(e) => setFechaProgramada(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Coordinador Responsable</label>
                <select
                  value={responsable}
                  onChange={(e) => setResponsable(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-semibold focus:border-red-600 outline-none"
                >
                  <option value="">Seleccionar Coordinador...</option>
                  <option value="Rodrigo Romero">Rodrigo Romero (Sector CENTRO)</option>
                  <option value="Angel Cruz">Angel Cruz (Sector SUR)</option>
                  <option value="Noemi Rivera">Noemi Rivera (Sector NORTE)</option>
                  <option value="Miguel Pando">Miguel Pando (Sector SELVA)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Botones */}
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
              disabled={isSubmitting}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md shadow-red-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
            >
              {isSubmitting ? (
                <span>Registrando en SharePoint...</span>
              ) : createdSuccess ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>¡Creado con éxito!</span>
                </>
              ) : (
                <span>Crear Sede</span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
