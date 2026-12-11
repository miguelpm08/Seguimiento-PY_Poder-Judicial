'use client';

import React, { useState, useMemo, useDeferredValue } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import { ProyectoItem } from '../types/proyecto';
import {
  Search,
  Filter,
  Plus,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { formatMRC } from '../lib/format';

const FILAS_POR_PAGINA = 50;
const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

interface SedesTableProps {
  sedes: SedeItem[];
  proyectos: ProyectoItem[];
  activeProyecto: ProyectoItem | null; // null cuando se ven todos los proyectos
  departamentos: string[];
  onSelectSede: (sede: SedeItem) => void;
  onNewSede?: () => void;
}

export default function SedesTable({
  sedes,
  proyectos,
  activeProyecto,
  departamentos,
  onSelectSede,
  onNewSede,
}: SedesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [selectedGestor, setSelectedGestor] = useState('Todos');
  const [selectedServicio, setSelectedServicio] = useState('Todos');
  const [page, setPage] = useState(1);

  const deferredSearch = useDeferredValue(searchTerm);

  const withPageReset = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };
  const changeSearch = withPageReset(setSearchTerm);
  const changeDept = withPageReset(setSelectedDept);
  const changeEstado = withPageReset(setSelectedEstado);
  const changeGestor = withPageReset(setSelectedGestor);
  const changeServicio = withPageReset(setSelectedServicio);

  const proyectoById = useMemo(
    () => new Map(proyectos.map((p) => [p.id, p])),
    [proyectos]
  );

  // Columnas propias del proyecto configuradas para mostrarse en tabla
  const tableCustomFields = useMemo(
    () => (activeProyecto ? activeProyecto.camposPersonalizados.filter((c) => c.showInTable) : []),
    [activeProyecto]
  );

  const uniqueGestores = useMemo(() => {
    const set = new Set<string>();
    sedes.forEach((s) => {
      const val = (s.gestorProyecto || '').trim();
      if (val) set.add(val);
    });
    return Array.from(set).sort(collator.compare);
  }, [sedes]);

  const uniqueServicios = useMemo(() => {
    const set = new Set<string>();
    sedes.forEach((s) => {
      const val = (s.servicio || '').trim();
      if (val) set.add(val);
    });
    return Array.from(set).sort(collator.compare);
  }, [sedes]);

  // Índice de búsqueda precalculado
  const searchIndex = useMemo(
    () =>
      new Map(
        sedes.map((s) => {
          const proyNombre = proyectoById.get(s.proyectoId)?.nombre || '';
          const customVals = Object.values(s.datosProyecto || {});
          return [
            s.id,
            [
              proyNombre,
              s.circuito,
              s.title,
              s.direccion,
              s.servicio,
              s.distrito,
              s.provincia,
              s.departamento,
              s.estado,
              s.subEstado,
              s.jefeProyecto,
              s.gestorProyecto,
              s.codigoProyecto,
              s.codigoCrm,
              ...customVals,
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase(),
          ];
        })
      ),
    [sedes, proyectoById]
  );

  const filteredSedes = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    const filtered = sedes.filter((sede) => {
      const matchSearch = !term || (searchIndex.get(sede.id) ?? '').includes(term);
      const matchDept = selectedDept === 'Todos' || sede.departamento === selectedDept;
      const matchEstado = selectedEstado === 'Todos' || sede.estado === selectedEstado;
      const matchGestor =
        selectedGestor === 'Todos' || (sede.gestorProyecto || '').trim() === selectedGestor;
      const matchServicio =
        selectedServicio === 'Todos' || (sede.servicio || '').trim() === selectedServicio;

      return matchSearch && matchDept && matchEstado && matchGestor && matchServicio;
    });

    // Orden por defecto: Circuito (2.do identificador único)
    return filtered.sort((a, b) =>
      collator.compare(a.circuito || a.id, b.circuito || b.id)
    );
  }, [sedes, searchIndex, deferredSearch, selectedDept, selectedEstado, selectedGestor, selectedServicio]);

  const totalPages = Math.max(1, Math.ceil(filteredSedes.length / FILAS_POR_PAGINA));
  const currentPage = Math.min(page, totalPages);
  const firstRow = (currentPage - 1) * FILAS_POR_PAGINA;
  const pageSedes = filteredSedes.slice(firstRow, firstRow + FILAS_POR_PAGINA);

  const handleExportCSV = () => {
    const customFields = activeProyecto ? activeProyecto.camposPersonalizados : [];
    const headers = [
      'Proyecto',
      'Circuito',
      'Nombre',
      'Dirección',
      'Servicio',
      'Distrito',
      'Provincia',
      'Departamento',
      'Coordenadas',
      'Estado',
      'Sub Estado',
      'Jefe de Proyecto',
      'Gestor de Proyecto',
      'Código de Proyecto',
      'Código CRM',
      'Fecha de alta',
      'Proyección alta',
      'MRC (S/)',
      ...customFields.map((c) => c.label),
    ];

    const csvCell = (value: unknown) => {
      let text = String(value ?? '');
      if (/^[=+\-@\t\r]/.test(text) && !/^-?\d[\d.,\s-]*$/.test(text)) {
        text = `'${text}`;
      }
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = filteredSedes.map((s) =>
      [
        proyectoById.get(s.proyectoId)?.nombre || '',
        s.circuito,
        s.title,
        s.direccion,
        s.servicio,
        s.distrito,
        s.provincia,
        s.departamento,
        s.coordenadas,
        s.estado,
        s.subEstado,
        s.jefeProyecto,
        s.gestorProyecto,
        s.codigoProyecto,
        s.codigoCrm,
        s.fechaAlta,
        s.proyeccionAlta,
        s.mrc,
        ...customFields.map((c) => s.datosProyecto?.[c.key] || ''),
      ].map(csvCell)
    );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((e) => e.join(';'))].join('\n');
    const slug = activeProyecto ? activeProyecto.slug : 'todos_los_proyectos';
    const url = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ON_Empresas_${slug}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: EstadoSede) => {
    switch (status) {
      case 'Pendiente':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'Programado':
        return 'bg-blue-50 text-blue-800 border-blue-300';
      case 'Validado':
      case 'Migrado':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'Observado':
        return 'bg-red-50 text-red-800 border-red-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const totalColSpan = 11 + tableCustomFields.length;

  return (
    <div className="w-full space-y-4">
      {/* Barra de Filtros y Búsqueda */}
      <div className="bg-white border border-slate-200 rounded-md p-3.5 shadow-none">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder="Buscar por circuito, nombre, dirección, código CRM, proyecto, jefe o gestor..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-500 focus:ring-1 focus:ring-slate-400 outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Exportar Excel</span>
            </button>

            {onNewSede && (
              <button
                onClick={onNewSede}
                className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Circuito</span>
              </button>
            )}
          </div>
        </div>

        {/* Filtros Selectores */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 mt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Filtros:</span>
          </div>

          <select
            value={selectedDept}
            onChange={(e) => changeDept(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500"
          >
            <option value="Todos">Departamento: Todos</option>
            {departamentos.map((dep) => (
              <option key={dep} value={dep}>
                {dep}
              </option>
            ))}
          </select>

          <select
            value={selectedEstado}
            onChange={(e) => changeEstado(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500"
          >
            <option value="Todos">Estado: Todos</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Programado">Programado</option>
            <option value="Validado">Validado</option>
            <option value="Migrado">Migrado</option>
            <option value="Observado">Observado (Incidente)</option>
          </select>

          {uniqueServicios.length > 0 && (
            <select
              value={selectedServicio}
              onChange={(e) => changeServicio(e.target.value)}
              className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500 max-w-[190px] truncate"
            >
              <option value="Todos">Servicio: Todos</option>
              {uniqueServicios.map((srv) => (
                <option key={srv} value={srv}>
                  {srv}
                </option>
              ))}
            </select>
          )}

          {uniqueGestores.length > 0 && (
            <select
              value={selectedGestor}
              onChange={(e) => changeGestor(e.target.value)}
              className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500 max-w-[190px] truncate"
            >
              <option value="Todos">Gestor: Todos</option>
              {uniqueGestores.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}

          {(searchTerm ||
            selectedDept !== 'Todos' ||
            selectedEstado !== 'Todos' ||
            selectedGestor !== 'Todos' ||
            selectedServicio !== 'Todos') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedDept('Todos');
                setSelectedEstado('Todos');
                setSelectedGestor('Todos');
                setSelectedServicio('Todos');
                setPage(1);
              }}
              className="text-red-600 font-semibold hover:underline ml-1 cursor-pointer"
            >
              Restablecer
            </button>
          )}

          <div className="ml-auto text-slate-500 font-semibold text-xs">
            Mostrando <span className="text-slate-900 font-bold">{filteredSedes.length}</span> circuitos
          </div>
        </div>
      </div>

      {/* Tabla Principal */}
      <div className="w-full bg-white border border-slate-200 rounded-md shadow-none overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-600 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200">
                <th className="py-2.5 px-3 w-40">Proyecto</th>
                <th className="py-2.5 px-3 w-36">Circuito</th>
                <th className="py-2.5 px-3 min-w-[220px] max-w-[300px]">Nombre / Dirección</th>
                <th className="py-2.5 px-3 w-32">Servicio</th>
                <th className="py-2.5 px-3 w-40">Ubicación</th>
                <th className="py-2.5 px-3 w-36">Estado / Sub Estado</th>
                <th className="py-2.5 px-3 w-44">Jefe / Gestor</th>
                <th className="py-2.5 px-3 w-36">Cód. Proy / CRM</th>
                <th className="py-2.5 px-3 w-28">Fecha de alta</th>
                <th className="py-2.5 px-3 w-28">Proyección alta</th>
                {tableCustomFields.map((campo) => (
                  <th key={campo.key} className="py-2.5 px-3 w-36">
                    {campo.label}
                  </th>
                ))}
                <th className="py-2.5 px-3 w-32 text-right">MRC (S/)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredSedes.length === 0 ? (
                <tr>
                  <td colSpan={totalColSpan} className="py-16 text-center text-slate-500">
                    <p className="font-bold text-slate-800 text-sm">No se encontraron circuitos coincidentes</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Intenta ajustando los filtros, cambiando de proyecto o registrando un nuevo circuito.
                    </p>
                  </td>
                </tr>
              ) : (
                pageSedes.map((sede) => {
                  const proyecto = proyectoById.get(sede.proyectoId);
                  return (
                    <tr
                      key={sede.id}
                      onClick={() => onSelectSede(sede)}
                      className="cursor-pointer transition-colors hover:bg-red-50/40 hover:border-l-4 hover:border-l-red-600 group"
                      title="Haz clic para abrir la ficha técnica completa"
                    >
                      {/* 1.er Identificador: Proyecto */}
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 max-w-[160px] truncate">
                          {proyecto?.nombre || 'Sin proyecto'}
                        </span>
                      </td>

                      {/* 2.do Identificador: Circuito */}
                      <td className="py-2 px-3 font-mono text-xs font-bold text-slate-900 whitespace-nowrap tracking-tight">
                        {sede.circuito || 'SIN-CIRCUITO'}
                      </td>

                      {/* Nombre y Dirección */}
                      <td className="py-2 px-3 min-w-[220px] max-w-[300px]">
                        <div className="flex flex-col">
                          <span className="text-slate-900 font-semibold group-hover:text-red-700 transition-colors truncate">
                            {sede.title}
                          </span>
                          <span className="text-[11px] text-slate-500 font-normal truncate">
                            {sede.direccion || 'Sin dirección'}
                          </span>
                        </div>
                      </td>

                      {/* Servicio */}
                      <td className="py-2 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {sede.servicio || <span className="text-slate-400">—</span>}
                      </td>

                      {/* Ubicación: Departamento / Provincia / Distrito */}
                      <td className="py-2 px-3 text-slate-700">
                        <div className="flex flex-col">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{sede.departamento}</span>
                          </span>
                          {(sede.provincia || sede.distrito) && (
                            <span className="text-[10px] text-slate-400 truncate">
                              {[sede.provincia, sede.distrito].filter(Boolean).join(' • ')}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Estado y Sub Estado */}
                      <td className="py-2 px-3">
                        <div className="flex flex-col items-start gap-0.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-medium border whitespace-nowrap ${getStatusBadge(
                              sede.estado
                            )}`}
                          >
                            {sede.estado === 'Observado' ? (
                              <AlertTriangle className="w-3 h-3 text-red-600" />
                            ) : sede.estado === 'Migrado' ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                            )}
                            <span>{sede.estado}</span>
                          </span>
                          {sede.subEstado && (
                            <span className="text-[10px] text-slate-500 truncate max-w-[140px]">
                              {sede.subEstado}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Jefe / Gestor de Proyecto */}
                      <td className="py-2 px-3">
                        <div className="flex flex-col">
                          <span className="text-slate-800 font-medium truncate max-w-[165px]">
                            {sede.gestorProyecto || <span className="text-slate-400">Sin gestor</span>}
                          </span>
                          {sede.jefeProyecto && (
                            <span className="text-[10px] text-slate-400 truncate max-w-[165px]">
                              JP: {sede.jefeProyecto}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Código de Proyecto / CRM */}
                      <td className="py-2 px-3 font-mono text-[11px] whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-slate-800 font-semibold">
                            {sede.codigoProyecto || proyecto?.codigoProyecto || '—'}
                          </span>
                          {sede.codigoCrm && (
                            <span className="text-[10px] text-slate-400">CRM: {sede.codigoCrm}</span>
                          )}
                        </div>
                      </td>

                      {/* Fecha de alta */}
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {sede.fechaAlta || <span className="text-slate-300">—</span>}
                      </td>

                      {/* Proyección alta */}
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {sede.proyeccionAlta || <span className="text-slate-300">—</span>}
                      </td>

                      {/* Columnas propias del proyecto */}
                      {tableCustomFields.map((campo) => (
                        <td
                          key={campo.key}
                          className="py-2 px-3 text-slate-700 font-medium whitespace-nowrap max-w-[160px] truncate"
                        >
                          {sede.datosProyecto?.[campo.key] || <span className="text-slate-300">—</span>}
                        </td>
                      ))}

                      {/* MRC */}
                      <td className="py-2 px-3 whitespace-nowrap font-mono text-xs font-semibold text-slate-900 text-right tabular-nums">
                        {formatMRC(sede.mrc)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pie de tabla */}
        <div className="px-3 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span className="tabular-nums">
            {filteredSedes.length === 0 ? (
              <>
                Mostrando <strong>0</strong> de <strong>{sedes.length}</strong> circuitos
              </>
            ) : (
              <>
                Mostrando <strong>{firstRow + 1}–{firstRow + pageSedes.length}</strong> de{' '}
                <strong>{filteredSedes.length}</strong> circuitos
                {filteredSedes.length !== sedes.length && <> (filtrados de {sedes.length})</>}
              </>
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1 rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="tabular-nums text-slate-600">
              Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>
            </span>
            <button
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-1 rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
