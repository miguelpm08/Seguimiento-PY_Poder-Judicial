'use client';

import React, { useState, useMemo, useDeferredValue, useEffect } from 'react';
import { AtencionItem, ESTADOS_ATENCION, EstadoAtencion } from '@/types/atencion';
import { SedeItem } from '@/types/sede';
import { ProyectoItem } from '@/types/proyecto';
import {
  Search,
  Filter,
  Plus,
  FileSpreadsheet,
  Calendar,
  Clock,
  Pencil,
  Trash2,
  X,
  Save,
  History,
  RefreshCw,
} from 'lucide-react';

interface AtencionesPageProps {
  atenciones: AtencionItem[];
  isLoading: boolean;
  error: string | null;
  sedes: SedeItem[];
  proyectos: ProyectoItem[];
  activeProyecto: ProyectoItem | null;
  canEdit: boolean;
  canDelete: boolean;
  onRetry: () => void;
  onCreate: (fields: {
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
  onUpdate: (
    id: string,
    fields: {
      area: string;
      motivoAtencion: string;
      fechaProgramacion: string;
      estado: EstadoAtencion;
      horaInicio?: string;
      horaFin?: string;
      comentarios?: string;
    }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const AREAS_SUGERIDAS = [
  'Operaciones',
  'Planta Externa',
  'NOC',
  'Implementación',
  'Ingeniería',
  'Soporte Técnico',
  'Gestión de Proyectos',
];

const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

export default function AtencionesPage({
  atenciones,
  isLoading,
  error,
  sedes,
  proyectos,
  activeProyecto,
  canEdit,
  canDelete,
  onRetry,
  onCreate,
  onUpdate,
  onDelete,
}: AtencionesPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArea, setSelectedArea] = useState('Todas');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [selectedFecha, setSelectedFecha] = useState('');

  // Modal de registro / edición
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AtencionItem | null>(null);
  const [sedeSearch, setSedeSearch] = useState('');
  const [sedeId, setSedeId] = useState('');
  const [area, setArea] = useState('');
  const [motivoAtencion, setMotivoAtencion] = useState('');
  const [fechaProgramacion, setFechaProgramacion] = useState('');
  const [estado, setEstado] = useState<EstadoAtencion>('Programada');
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFin, setHoraFin] = useState('');
  const [comentarios, setComentarios] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [modalOpen]);

  const deferredSearch = useDeferredValue(searchTerm);

  const proyectoById = useMemo(
    () => new Map(proyectos.map((p) => [p.id, p])),
    [proyectos]
  );

  const uniqueAreas = useMemo(() => {
    const set = new Set<string>();
    atenciones.forEach((a) => {
      if (a.area.trim()) set.add(a.area.trim());
    });
    return Array.from(set).sort(collator.compare);
  }, [atenciones]);

  const filtered = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    return atenciones.filter((a) => {
      const matchSearch =
        !term ||
        [
          proyectoById.get(a.proyectoId)?.nombre,
          a.circuito,
          a.sedeNombre,
          a.area,
          a.motivoAtencion,
          a.estado,
          a.comentarios,
          a.registradoPor,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term);

      const matchArea = selectedArea === 'Todas' || a.area === selectedArea;
      const matchEstado = selectedEstado === 'Todos' || a.estado === selectedEstado;
      const matchFecha = !selectedFecha || a.fechaProgramacion === selectedFecha;

      return matchSearch && matchArea && matchEstado && matchFecha;
    });
  }, [atenciones, deferredSearch, selectedArea, selectedEstado, selectedFecha, proyectoById]);

  const sedesFiltradasModal = useMemo(() => {
    const term = sedeSearch.trim().toLowerCase();
    const list = term
      ? sedes.filter((s) =>
          [s.circuito, s.title, s.departamento].filter(Boolean).join(' ').toLowerCase().includes(term)
        )
      : sedes;
    return list.slice(0, 120);
  }, [sedes, sedeSearch]);

  const openNewModal = () => {
    setEditingItem(null);
    setSedeSearch('');
    setSedeId(sedes[0]?.id || '');
    setArea('');
    setMotivoAtencion('');
    setFechaProgramacion(new Date().toISOString().slice(0, 10));
    setEstado('Programada');
    setHoraInicio('');
    setHoraFin('');
    setComentarios('');
    setModalOpen(true);
  };

  const openEditModal = (item: AtencionItem) => {
    setEditingItem(item);
    setSedeId(item.sedeId);
    setArea(item.area);
    setMotivoAtencion(item.motivoAtencion);
    setFechaProgramacion(item.fechaProgramacion);
    setEstado(item.estado);
    setHoraInicio(item.horaInicio || '');
    setHoraFin(item.horaFin || '');
    setComentarios(item.comentarios || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim() || !motivoAtencion.trim() || !fechaProgramacion) return;

    setIsSaving(true);
    try {
      if (editingItem) {
        await onUpdate(editingItem.id, {
          area: area.trim(),
          motivoAtencion: motivoAtencion.trim(),
          fechaProgramacion,
          estado,
          horaInicio: horaInicio || undefined,
          horaFin: horaFin || undefined,
          comentarios: comentarios.trim(),
        });
      } else {
        const sedeSel = sedes.find((s) => s.id === sedeId);
        if (!sedeSel) return;
        await onCreate({
          proyectoId: sedeSel.proyectoId,
          sedeId: sedeSel.id,
          circuito: sedeSel.circuito,
          sedeNombre: sedeSel.title,
          area: area.trim(),
          motivoAtencion: motivoAtencion.trim(),
          fechaProgramacion,
          estado,
          horaInicio: horaInicio || undefined,
          horaFin: horaFin || undefined,
          comentarios: comentarios.trim(),
        });
      }
      setModalOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Proyecto',
      'Circuito',
      'Nombre',
      'Área',
      'Motivo de atención',
      'Fecha de programación',
      'Estado',
      'Hora de inicio',
      'Hora fin',
      'Comentarios',
      'Registrado por',
    ];

    const csvCell = (value: unknown) => {
      let text = String(value ?? '');
      if (/^[=+\-@\t\r]/.test(text) && !/^-?\d[\d.,\s-]*$/.test(text)) {
        text = `'${text}`;
      }
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = filtered.map((a) =>
      [
        proyectoById.get(a.proyectoId)?.nombre || '',
        a.circuito,
        a.sedeNombre,
        a.area,
        a.motivoAtencion,
        a.fechaProgramacion,
        a.estado,
        a.horaInicio,
        a.horaFin,
        a.comentarios,
        a.registradoPor,
      ].map(csvCell)
    );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const slug = activeProyecto ? activeProyecto.slug : 'todos_los_proyectos';
    const url = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Historico_Atenciones_${slug}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getEstadoBadge = (est: EstadoAtencion) => {
    switch (est) {
      case 'Atendida':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'En curso':
        return 'bg-purple-50 text-purple-800 border-purple-300';
      case 'Programada':
        return 'bg-blue-50 text-blue-800 border-blue-300';
      case 'Reprogramada':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'Observada':
        return 'bg-red-50 text-red-800 border-red-300';
      case 'Cancelada':
        return 'bg-slate-100 text-slate-600 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
            Bitácora Operativa
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5 flex items-center gap-2">
            <History className="w-6 h-6 text-red-600" />
            <span>Histórico de Atenciones</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Registro cronológico de atenciones programadas y ejecutadas —{' '}
            {activeProyecto ? activeProyecto.nombre : 'Todos los Proyectos'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Exportar Excel</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={openNewModal}
              disabled={sedes.length === 0}
              className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Atención</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-3">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por circuito, sede, área, motivo de atención o comentarios..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-500 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Filtros:</span>
          </div>

          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-700 outline-none focus:border-slate-500"
          >
            <option value="Todas">Área: Todas</option>
            {uniqueAreas.map((ar) => (
              <option key={ar} value={ar}>
                {ar}
              </option>
            ))}
          </select>

          <select
            value={selectedEstado}
            onChange={(e) => setSelectedEstado(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-700 outline-none focus:border-slate-500"
          >
            <option value="Todos">Estado: Todos</option>
            {ESTADOS_ATENCION.map((est) => (
              <option key={est} value={est}>
                {est}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={selectedFecha}
            onChange={(e) => setSelectedFecha(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-700 outline-none focus:border-slate-500"
            title="Filtrar por Fecha de programación"
          />

          {(searchTerm || selectedArea !== 'Todas' || selectedEstado !== 'Todos' || selectedFecha) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedArea('Todas');
                setSelectedEstado('Todos');
                setSelectedFecha('');
              }}
              className="text-red-600 font-semibold hover:underline ml-1 cursor-pointer"
            >
              Restablecer
            </button>
          )}

          <div className="ml-auto text-slate-500 font-semibold text-xs">
            Mostrando <span className="text-slate-900 font-bold">{filtered.length}</span> atenciones
          </div>
        </div>
      </div>

      {/* Error o Carga */}
      {error ? (
        <div className="bg-white border border-red-200 rounded-md p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">No se pudo cargar el histórico</p>
          <p className="text-xs text-slate-500">{error}</p>
          <p className="text-[11px] text-slate-400">
            Si aún no ejecutaste <code className="font-mono">005_historico_atenciones.sql</code> en
            Supabase, ejecútalo en el SQL Editor y reintenta.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : isLoading ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
          <span>Cargando histórico de atenciones...</span>
        </div>
      ) : (
        /* Tabla de Atenciones */
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-3 w-32">Fecha Prog.</th>
                  <th className="py-2.5 px-3 w-32">Horario</th>
                  <th className="py-2.5 px-3 min-w-[210px]">Circuito / Proyecto</th>
                  <th className="py-2.5 px-3 w-36">Área</th>
                  <th className="py-2.5 px-3 min-w-[180px]">Motivo de atención</th>
                  <th className="py-2.5 px-3 w-32">Estado</th>
                  <th className="py-2.5 px-3 min-w-[220px]">Comentarios</th>
                  {(canEdit || canDelete) && <th className="py-2.5 px-3 w-24 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canEdit || canDelete ? 8 : 7}
                      className="py-14 text-center text-slate-500"
                    >
                      <p className="font-bold text-slate-800 text-sm">
                        No hay atenciones registradas
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Registra la primera atención usando el botón &ldquo;Nueva Atención&rdquo;.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const proy = proyectoById.get(item.proyectoId);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-slate-900">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {item.fechaProgramacion}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-slate-700">
                          {item.horaInicio || item.horaFin ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {item.horaInicio || '--:--'} – {item.horaFin || '--:--'}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900">
                                {item.circuito || item.sedeId}
                              </span>
                              {proy && (
                                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 truncate max-w-[120px]">
                                  {proy.nombre}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 truncate max-w-[240px]">
                              {item.sedeNombre || '—'}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                          {item.area}
                        </td>

                        <td className="py-2.5 px-3 text-slate-800 font-medium">
                          {item.motivoAtencion}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold border ${getEstadoBadge(
                              item.estado
                            )}`}
                          >
                            {item.estado}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 text-slate-600 max-w-[280px]">
                          <p className="line-clamp-2" title={item.comentarios || ''}>
                            {item.comentarios || <span className="text-slate-400">Sin comentarios</span>}
                          </p>
                          {item.registradoPor && (
                            <span className="text-[10px] text-slate-400">
                              Por: {item.registradoPor}
                            </span>
                          )}
                        </td>

                        {(canEdit || canDelete) && (
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
                                  title="Editar atención"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('¿Eliminar este registro de atención?')) {
                                      onDelete(item.id);
                                    }
                                  }}
                                  className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                  title="Eliminar atención"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Registrar / Editar Atención */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-md w-full max-w-2xl max-h-[90vh] flex flex-col shadow-lg overflow-hidden text-xs cursor-default [contain:layout_paint]"
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingItem ? 'Editar Atención' : 'Registrar Nueva Atención'}
                </h3>
                <p className="text-xs text-slate-500">
                  Se guardará en el histórico de atenciones en Supabase
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
              {!editingItem && (
                <div className="space-y-2">
                  <label className="block font-bold text-slate-700">Circuito / Sede *</label>
                  <input
                    type="text"
                    value={sedeSearch}
                    onChange={(e) => setSedeSearch(e.target.value)}
                    placeholder="Filtrar circuito o nombre..."
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:border-red-600 outline-none"
                  />
                  <select
                    required
                    value={sedeId}
                    onChange={(e) => setSedeId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none"
                  >
                    <option value="">Seleccionar circuito...</option>
                    {sedesFiltradasModal.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.circuito || s.id} — {s.title} ({s.departamento})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área *</label>
                  <input
                    type="text"
                    required
                    list="areas-atencion-list"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Ej. Operaciones, Planta Externa, NOC..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                  />
                  <datalist id="areas-atencion-list">
                    {AREAS_SUGERIDAS.map((ar) => (
                      <option key={ar} value={ar} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado *</label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as EstadoAtencion)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none"
                  >
                    {ESTADOS_ATENCION.map((est) => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Motivo de atención *</label>
                <input
                  type="text"
                  required
                  value={motivoAtencion}
                  onChange={(e) => setMotivoAtencion(e.target.value)}
                  placeholder="Ej. Migración de enlace, Revisión de corte de fibra, Cambio de equipo..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Fecha de programación *
                  </label>
                  <input
                    type="date"
                    required
                    value={fechaProgramacion}
                    onChange={(e) => setFechaProgramacion(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hora de inicio</label>
                  <input
                    type="time"
                    value={horaInicio}
                    onChange={(e) => setHoraInicio(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hora fin</label>
                  <input
                    type="time"
                    value={horaFin}
                    onChange={(e) => setHoraFin(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Comentarios</label>
                <textarea
                  rows={3}
                  value={comentarios}
                  onChange={(e) => setComentarios(e.target.value)}
                  placeholder="Detalle técnico, observaciones de campo, acuerdos con cliente..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Guardando...' : editingItem ? 'Guardar Cambios' : 'Registrar Atención'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
