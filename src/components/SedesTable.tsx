'use client';

import React, { useState, useMemo } from 'react';
import { SedeItem, EstadoOperativo, EstadoProgramacion } from '../types/sede';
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
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Radio,
  Server,
  Network,
  Activity,
  Layers
} from 'lucide-react';
import { DEPARTAMENTOS_PERU } from '../lib/mockData';

interface SedesTableProps {
  sedes: SedeItem[];
  onEditSede: (sede: SedeItem) => void;
  onNewSede: () => void;
  onQuickStatusChange: (sedeId: string, newStatus: EstadoProgramacion) => void;
}

export default function SedesTable({
  sedes,
  onEditSede,
  onNewSede,
  onQuickStatusChange,
}: SedesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('Todos');
  const [selectedProgStatus, setSelectedProgStatus] = useState('Todos');
  const [selectedOperStatus, setSelectedOperStatus] = useState('Todos');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Filtrado reactivo en tiempo real
  const filteredSedes = useMemo(() => {
    return sedes.filter((sede) => {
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
      const matchProg = selectedProgStatus === 'Todos' || sede.estadoProgramacion === selectedProgStatus;
      const matchOper = selectedOperStatus === 'Todos' || sede.estadoOperativo === selectedOperStatus;

      return matchSearch && matchDept && matchProg && matchOper;
    });
  }, [sedes, searchTerm, selectedDept, selectedProgStatus, selectedOperStatus]);

  // Alternar despliegue de información al hacer clic en la fila
  const toggleRow = (id: string) => {
    setExpandedRowId(prev => (prev === id ? null : id));
  };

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
      'IP Router',
      'Ancho de Banda',
      'Estado Operativo',
      'Fecha Programada',
      'Estado Programación',
      'Responsable',
      'Tipo Visita',
      'Observaciones'
    ];

    const rows = filteredSedes.map(s => [
      `"${s.id}"`,
      `"${s.codigoSede || ''}"`,
      `"${s.title.replace(/"/g, '""')}"`,
      `"${(s.corte || s.distritoJudicial || '').replace(/"/g, '""')}"`,
      `"${s.circuito || ''}"`,
      `"${s.departamento}"`,
      `"${s.provincia || ''}"`,
      `"${(s.direccion || '').replace(/"/g, '""')}"`,
      `"${s.coordenadas || ''}"`,
      `"${s.ipRouter || ''}"`,
      `"${s.anchoBanda || ''}"`,
      `"${s.estadoOperativo}"`,
      `"${s.fechaProgramada || ''}"`,
      `"${s.estadoProgramacion}"`,
      `"${s.responsable || ''}"`,
      `"${s.tipoVisita || ''}"`,
      `"${(s.observaciones || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ON_Empresas_Sedes_PJ_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getProgBadge = (status: EstadoProgramacion) => {
    switch (status) {
      case 'Programada':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'En Ejecución':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Atendida':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Reprogramada':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getOperBadge = (status: EstadoOperativo) => {
    switch (status) {
      case 'Operativo':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'En Mantenimiento':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Requiere Atención':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="w-full space-y-4">
      
      {/* Barra de Filtros, Búsqueda y Acciones Superior (Estilo ON Empresas Blanco + Rojo) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
          
          {/* Buscador grande para escritorio */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por sede, corte, circuito ON, código PJ, dirección o técnico..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-600 outline-none transition-all"
            />
          </div>

          {/* Acciones principales */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Exportar Excel</span>
            </button>

            <button
              onClick={onNewSede}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-red-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Sede</span>
            </button>
          </div>

        </div>

        {/* Fila de Filtros Selectores */}
        <div className="flex flex-wrap items-center gap-3 pt-4 mt-4 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
            <Filter className="w-3.5 h-3.5 text-red-600" />
            <span>Filtros:</span>
          </div>

          {/* Filtro Departamento */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium outline-none focus:border-red-600"
          >
            <option value="Todos">Región: Todas</option>
            {DEPARTAMENTOS_PERU.filter(d => d !== 'Todos').map(dep => (
              <option key={dep} value={dep}>{dep}</option>
            ))}
          </select>

          {/* Filtro Estado Programación */}
          <select
            value={selectedProgStatus}
            onChange={(e) => setSelectedProgStatus(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium outline-none focus:border-red-600"
          >
            <option value="Todos">Programación: Todas</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Programada">Programada</option>
            <option value="En Ejecución">En Ejecución</option>
            <option value="Atendida">Atendida</option>
            <option value="Reprogramada">Reprogramada</option>
          </select>

          {/* Filtro Estado Operativo */}
          <select
            value={selectedOperStatus}
            onChange={(e) => setSelectedOperStatus(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium outline-none focus:border-red-600"
          >
            <option value="Todos">Estado Operativo: Todos</option>
            <option value="Operativo">Operativo</option>
            <option value="En Mantenimiento">En Mantenimiento</option>
            <option value="Requiere Atención">Requiere Atención</option>
            <option value="Inactivo">Inactivo</option>
          </select>

          {(searchTerm || selectedDept !== 'Todos' || selectedProgStatus !== 'Todos' || selectedOperStatus !== 'Todos') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedDept('Todos');
                setSelectedProgStatus('Todos');
                setSelectedOperStatus('Todos');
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
      <div className="w-full bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-4 w-10"></th>
                <th className="py-3.5 px-4">Código PJ</th>
                <th className="py-3.5 px-4">Sede Judicial</th>
                <th className="py-3.5 px-4">Corte Superior</th>
                <th className="py-3.5 px-4">Circuito ON</th>
                <th className="py-3.5 px-4">Región / Ubicación</th>
                <th className="py-3.5 px-4">Estado Operativo</th>
                <th className="py-3.5 px-4">Fecha Programada</th>
                <th className="py-3.5 px-4">Programación</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredSedes.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-500">
                    <p className="font-bold text-slate-800 text-sm">No se encontraron sedes coincidentes</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Intenta ajustando los filtros o el texto de búsqueda.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSedes.map((sede) => {
                  const isExpanded = expandedRowId === sede.id;
                  return (
                    <React.Fragment key={sede.id}>
                      {/* Fila Principal de la Sede (Clickeable para desplegar) */}
                      <tr
                        onClick={() => toggleRow(sede.id)}
                        className={`cursor-pointer transition-colors ${
                          isExpanded
                            ? 'bg-red-50/40 border-l-4 border-l-red-600'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* Icono Desplegable */}
                        <td className="py-3.5 px-4 text-slate-400 text-center">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-red-600" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 hover:text-slate-700" />
                          )}
                        </td>

                        {/* Código PJ */}
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {sede.codigoSede || `PJ-${sede.id}`}
                        </td>

                        {/* Nombre de la Sede */}
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          <div className="flex flex-col">
                            <span className="text-slate-900 font-bold hover:text-red-600 transition-colors">
                              {sede.title}
                            </span>
                            <span className="text-[11px] text-slate-500 truncate max-w-xs">
                              {sede.direccion}
                            </span>
                          </div>
                        </td>

                        {/* Corte */}
                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {sede.corte || sede.distritoJudicial || 'Corte Superior'}
                        </td>

                        {/* Circuito ON Empresas */}
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-red-600">
                          {sede.circuito || 'CIR-ON-PENDIENTE'}
                        </td>

                        {/* Región */}
                        <td className="py-3.5 px-4 text-slate-700">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {sede.departamento}
                          </span>
                        </td>

                        {/* Estado Operativo */}
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${getOperBadge(sede.estadoOperativo)}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                            {sede.estadoOperativo}
                          </span>
                        </td>

                        {/* Fecha Programada */}
                        <td className="py-3.5 px-4 font-mono text-xs">
                          {sede.fechaProgramada ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-medium">
                              <Calendar className="w-3.5 h-3.5 text-red-600" />
                              {sede.fechaProgramada}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Sin fecha</span>
                          )}
                        </td>

                        {/* Estado de Programación */}
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${getProgBadge(sede.estadoProgramacion)}`}>
                            {sede.estadoProgramacion}
                          </span>
                        </td>

                        {/* Acciones */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => onEditSede(sede)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                        </td>
                      </tr>

                      {/* Fila Desplegable con Información Detallada (Click en la Sede) */}
                      {isExpanded && (
                        <tr className="bg-slate-50/70 border-b border-slate-200">
                          <td colSpan={10} className="p-6">
                            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                              
                              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <div>
                                  <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest">
                                    Ficha Técnica de Infraestructura & Telecomunicaciones
                                  </span>
                                  <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                                    {sede.title}
                                  </h4>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => onEditSede(sede)}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                                  >
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>Programar Visita Técnica</span>
                                  </button>
                                </div>
                              </div>

                              {/* Cuadrícula con los datos solicitados: CORTE, CÓDIGO PJ, CIRCUITO, DIRECCIÓN, COORDENADAS */}
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                                
                                {/* 1. CORTE */}
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Corte Superior
                                  </span>
                                  <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                                    {sede.corte || sede.distritoJudicial || 'Corte Superior'}
                                  </span>
                                  <span className="text-[11px] text-slate-500 mt-1 block">
                                    Distrito Judicial de {sede.departamento}
                                  </span>
                                </div>

                                {/* 2. CÓDIGO PJ */}
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Código Oficial PJ
                                  </span>
                                  <span className="font-mono font-extrabold text-slate-900 text-sm mt-0.5 block">
                                    {sede.codigoSede || `PJ-${sede.id}`}
                                  </span>
                                  <span className="text-[11px] text-slate-500 mt-1 block">
                                    ID de Sede Institucional
                                  </span>
                                </div>

                                {/* 3. CIRCUITO ON EMPRESAS */}
                                <div className="p-3.5 rounded-xl bg-red-50/50 border border-red-200">
                                  <span className="text-[10px] font-bold text-red-700 uppercase tracking-wider block">
                                    Circuito Enlace (ON Empresas)
                                  </span>
                                  <span className="font-mono font-extrabold text-red-600 text-sm mt-0.5 block">
                                    {sede.circuito || 'CIR-ON-PENDIENTE'}
                                  </span>
                                  <span className="text-[11px] text-slate-600 mt-1 flex items-center gap-1 font-medium">
                                    <Network className="w-3 h-3 text-red-600" />
                                    {sede.anchoBanda || '100 Mbps Fibra Óptica'}
                                  </span>
                                </div>

                                {/* 4. COORDENADAS GPS */}
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Coordenadas Geográficas
                                  </span>
                                  <span className="font-mono font-bold text-slate-800 text-xs mt-0.5 block truncate">
                                    {sede.coordenadas || 'Coordenadas pendientes'}
                                  </span>
                                  {sede.coordenadas ? (
                                    <a
                                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sede.coordenadas)}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline mt-1"
                                    >
                                      <span>Ver en Google Maps</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  ) : (
                                    <span className="text-[11px] text-slate-400 mt-1 block">Sin geolocalización</span>
                                  )}
                                </div>

                              </div>

                              {/* Fila 2: DIRECCIÓN Y DETALLES DE RED */}
                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs pt-1">
                                
                                {/* Dirección completa */}
                                <div className="lg:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Dirección & Ubicación Exacta
                                  </span>
                                  <p className="font-semibold text-slate-800 text-xs mt-1 flex items-start gap-1.5">
                                    <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                                    <span>{sede.direccion || 'Dirección no registrada'}</span>
                                  </p>
                                  <span className="text-[11px] text-slate-500 mt-1 pl-5 block">
                                    Departamento: <strong>{sede.departamento}</strong> | Provincia: <strong>{sede.provincia || sede.departamento}</strong>
                                  </span>
                                </div>

                                {/* IP y Equipamiento */}
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    IP Gestión de Router
                                  </span>
                                  <span className="font-mono font-bold text-slate-900 text-xs mt-1 block">
                                    {sede.ipRouter || '10.240.x.x (DHCP / Estática)'}
                                  </span>
                                  <span className="text-[11px] text-slate-500 mt-1 block">
                                    Técnico Asignado: <strong>{sede.responsable || 'Sin asignar'}</strong>
                                  </span>
                                </div>

                              </div>

                              {/* Observaciones de la sede */}
                              {sede.observaciones && (
                                <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200/80 text-xs text-amber-900">
                                  <span className="font-bold text-amber-800 block text-[11px] uppercase tracking-wide">
                                    Observaciones Operativas:
                                  </span>
                                  <p className="mt-0.5">{sede.observaciones}</p>
                                </div>
                              )}

                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pie de tabla */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>
            Mostrando <strong>{filteredSedes.length}</strong> de <strong>{sedes.length}</strong> sedes registradas en SharePoint List <code className="font-mono text-slate-700">BD_Poder_Judicial</code>
          </span>
          <span className="text-slate-400 text-[11px]">
            Haz clic sobre cualquier fila para desplegar su ficha técnica completa
          </span>
        </div>
      </div>

    </div>
  );
}
