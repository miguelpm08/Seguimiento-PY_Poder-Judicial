'use client';

import React, { useState, useMemo } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import {
  Search,
  Filter,
  Download,
  Plus,
  Edit,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  ExternalLink,
  ChevronRight,
  AlertOctagon
} from 'lucide-react';
import { formatMRC } from '../lib/format';

interface SedesTableProps {
  sedes: SedeItem[];
  departamentos: string[];
  onSelectSede: (sede: SedeItem) => void;
  onNewSede?: () => void; // Sin función (rol sin permiso de creación) no se muestra el botón
}

export default function SedesTable({
  sedes,
  departamentos,
  onSelectSede,
  onNewSede,
}: SedesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [selectedCorte, setSelectedCorte] = useState('Todos');
  const [selectedCoordinador, setSelectedCoordinador] = useState('Todos');

  // Listas dinámicas únicas para filtros de Corte Superior y Coordinador Responsable
  const uniqueCortes = useMemo(() => {
    const set = new Set<string>();
    sedes.forEach((s) => {
      const corte = (s.corte || s.distritoJudicial || '').trim();
      if (corte) set.add(corte);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [sedes]);

  const uniqueCoordinadores = useMemo(() => {
    const set = new Set<string>();
    sedes.forEach((s) => {
      const resp = (s.responsable || '').trim();
      if (resp) set.add(resp);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [sedes]);

  // Filtrado reactivo en tiempo real y orden predefinido por Código PJ
  const filteredSedes = useMemo(() => {
    const filtered = sedes.filter((sede) => {
      const term = searchTerm.toLowerCase();
      const matchSearch =
        sede.title.toLowerCase().includes(term) ||
        (sede.codigoSede && sede.codigoSede.toLowerCase().includes(term)) ||
        (sede.corte && sede.corte.toLowerCase().includes(term)) ||
        (sede.circuito && sede.circuito.toLowerCase().includes(term)) ||
        (sede.direccion && sede.direccion.toLowerCase().includes(term)) ||
        (sede.responsable && sede.responsable.toLowerCase().includes(term)) ||
        (sede.departamento && sede.departamento.toLowerCase().includes(term));

      const matchDept = selectedDept === 'Todos' || sede.departamento === selectedDept;
      const matchEstado = selectedEstado === 'Todos' || sede.estado === selectedEstado;
      const matchCorte =
        selectedCorte === 'Todos' ||
        (sede.corte || sede.distritoJudicial || '').trim() === selectedCorte;
      const matchCoordinador =
        selectedCoordinador === 'Todos' ||
        (sede.responsable || '').trim() === selectedCoordinador;

      return matchSearch && matchDept && matchEstado && matchCorte && matchCoordinador;
    });

    // Organizado por la columna de Código PJ de manera predefinida (ascendente natural)
    return filtered.sort((a, b) => {
      const codeA = a.codigoSede || `PJ-${a.id}`;
      const codeB = b.codigoSede || `PJ-${b.id}`;
      return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [sedes, searchTerm, selectedDept, selectedEstado, selectedCorte, selectedCoordinador]);

  // Exportar a CSV / Excel
  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Código PJ',
      'Sede Judicial',
      'Corte',
      'Circuito ON Empresas',
      'Departamento',
      'Provincia',
      'Dirección',
      'Coordenadas',
      'ESTADO',
      'Fecha Programada',
      'Coordinador Responsable',
      'Tipo Visita',
      'MRC (S/)',
      'Observaciones'
    ];

    // Escapa comillas y neutraliza f\u00F3rmulas (=, +, -, @) para que Excel no ejecute contenido malicioso;
    // los valores num\u00E9ricos como coordenadas negativas se mantienen tal cual
    const csvCell = (value: unknown) => {
      let text = String(value ?? '');
      if (/^[=+\-@\t\r]/.test(text) && !/^-?\d[\d.,\s-]*$/.test(text)) {
        text = `'${text}`;
      }
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = filteredSedes.map(s => [
      s.id,
      s.codigoSede,
      s.title,
      s.corte || s.distritoJudicial,
      s.circuito,
      s.departamento,
      s.provincia,
      s.direccion,
      s.coordenadas,
      s.estado,
      s.fechaProgramada,
      s.responsable,
      s.tipoVisita,
      s.mrc,
      s.observaciones
    ].map(csvCell));

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');

    const url = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ON_Empresas_Sedes_PJ_${new Date().toISOString().slice(0, 10)}.csv`);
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

  return (
    <div className="w-full space-y-4">
      
      {/* Barra de Filtros y Búsqueda Superior */}
      <div className="bg-white border border-slate-200 rounded-md p-3.5 shadow-none">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
          
          {/* Buscador de alta capacidad */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por sede, corte, circuito ON, código PJ, dirección o coordinador..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-500 focus:ring-1 focus:ring-slate-400 outline-none transition-colors"
            />
          </div>

          {/* Acciones principales */}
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
                <span>Nueva Sede</span>
              </button>
            )}
          </div>

        </div>

        {/* Fila de Filtros Selectores */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 mt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Filtros:</span>
          </div>

          {/* Filtro Departamento */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500"
          >
            <option value="Todos">Región: Todas</option>
            {departamentos.map(dep => (
              <option key={dep} value={dep}>{dep}</option>
            ))}
          </select>

          {/* Filtro ESTADO: Pendiente, Programado, Validado, Migrado, Observado */}
          <select
            value={selectedEstado}
            onChange={(e) => setSelectedEstado(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500"
          >
            <option value="Todos">Estado: Todos</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Programado">Programado</option>
            <option value="Validado">Validado</option>
            <option value="Migrado">Migrado</option>
            <option value="Observado">Observado (Incidente)</option>
          </select>

          {/* Filtro Corte Superior */}
          <select
            value={selectedCorte}
            onChange={(e) => setSelectedCorte(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500 max-w-[190px] truncate"
            title="Filtrar por Corte Superior"
          >
            <option value="Todos">Corte: Todas</option>
            {uniqueCortes.map(corte => (
              <option key={corte} value={corte}>{corte}</option>
            ))}
          </select>

          {/* Filtro Coordinador Responsable */}
          <select
            value={selectedCoordinador}
            onChange={(e) => setSelectedCoordinador(e.target.value)}
            className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-normal text-slate-700 outline-none focus:border-slate-500 max-w-[190px] truncate"
            title="Filtrar por Coordinador Responsable"
          >
            <option value="Todos">Coordinador: Todos</option>
            {uniqueCoordinadores.map(coord => (
              <option key={coord} value={coord}>{coord}</option>
            ))}
          </select>

          {(searchTerm || selectedDept !== 'Todos' || selectedEstado !== 'Todos' || selectedCorte !== 'Todos' || selectedCoordinador !== 'Todos') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedDept('Todos');
                setSelectedEstado('Todos');
                setSelectedCorte('Todos');
                setSelectedCoordinador('Todos');
              }}
              className="text-red-600 font-semibold hover:underline ml-1"
            >
              Restablecer
            </button>
          )}

          <div className="ml-auto text-slate-500 font-semibold text-xs">
            Mostrando <span className="text-slate-900 font-bold">{filteredSedes.length}</span> sedes
          </div>
        </div>
      </div>

      {/* Tabla Ancha para Escritorio */}
      <div className="w-full bg-white border border-slate-200 rounded-md shadow-none overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-600 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200">
                <th className="py-2.5 px-3 w-28">Código PJ</th>
                <th className="py-2.5 px-3 min-w-[200px] max-w-[280px]">Sede Judicial</th>
                <th className="py-2.5 px-3 w-44">Corte Superior</th>
                <th className="py-2.5 px-3 w-36">Circuito ON</th>
                <th className="py-2.5 px-3 w-32">Región / Ubicación</th>
                <th className="py-2.5 px-3 w-28">Estado</th>
                <th className="py-2.5 px-3 w-32">Fecha Programada</th>
                <th className="py-2.5 px-3 w-40">Coordinador Responsable</th>
                <th className="py-2.5 px-3 w-32 text-right">MRC (Soles)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredSedes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-500">
                    <p className="font-bold text-slate-800 text-sm">No se encontraron sedes coincidentes</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Intenta ajustando los filtros o el texto de búsqueda.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSedes.map((sede) => (
                  <tr
                    key={sede.id}
                    onClick={() => onSelectSede(sede)}
                    className="cursor-pointer transition-colors hover:bg-red-50/40 hover:border-l-4 hover:border-l-red-600 group"
                    title="Haz clic para abrir la ficha técnica completa en una sub-pantalla"
                  >
                    {/* Código PJ */}
                    <td className="py-2 px-3 font-mono font-semibold tracking-tight tabular-nums text-slate-900 whitespace-nowrap">
                      {sede.codigoSede || `PJ-${sede.id}`}
                    </td>

                    {/* Nombre de la Sede */}
                    <td className="py-2 px-3 font-semibold text-slate-900 min-w-[200px] max-w-[280px]">
                      <div className="flex flex-col">
                        <span className="text-slate-900 font-semibold group-hover:text-red-700 transition-colors">
                          {sede.title}
                        </span>
                        <span className="text-[11px] text-slate-500 font-normal truncate">
                          {sede.direccion}
                        </span>
                      </div>
                    </td>

                    {/* Corte */}
                    <td className="py-2 px-3 font-medium text-slate-700">
                      {sede.corte || sede.distritoJudicial || 'Corte Superior'}
                    </td>

                    {/* Circuito ON Empresas */}
                    <td className="py-2 px-3 font-mono text-xs text-slate-700 font-medium whitespace-nowrap tracking-tight">
                      {sede.circuito || 'CIR-ON-PENDIENTE'}
                    </td>

                    {/* Región */}
                    <td className="py-2 px-3 text-slate-700">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {sede.departamento}
                      </span>
                    </td>

                    {/* ESTADO (Nuevo campo unificado con estilo) */}
                    <td className="py-2 px-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-medium border whitespace-nowrap ${getStatusBadge(sede.estado)}`}>
                        {sede.estado === 'Observado' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                        ) : sede.estado === 'Migrado' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                        )}
                        <span>{sede.estado}</span>
                      </span>
                    </td>

                    {/* Fecha Programada */}
                    <td className="py-2 px-3 text-xs whitespace-nowrap">
                      {sede.fechaProgramada ? (
                        <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {sede.fechaProgramada}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-normal not-italic text-xs">Sin fecha</span>
                      )}
                    </td>

                    {/* Responsable */}
                    <td className="py-2 px-3 text-slate-700 font-medium">
                      {sede.responsable || 'Sin asignar'}
                    </td>

                    {/* MRC (Soles) */}
                    <td className="py-2 px-3 whitespace-nowrap font-mono text-xs font-semibold text-slate-900 text-right tabular-nums">
                      {formatMRC(sede.mrc)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pie de tabla */}
        <div className="px-3 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>
            Mostrando <strong>{filteredSedes.length}</strong> de <strong>{sedes.length}</strong> sedes registradas en el Proyecto Poder Judicial
          </span>
          <span className="text-slate-400 text-[11px] font-semibold">
            👉 Haz clic en cualquier sede para abrir su Ficha Técnica en la sub-pantalla
          </span>
        </div>
      </div>

    </div>
  );
}
