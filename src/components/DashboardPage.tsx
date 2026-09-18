'use client';

import React from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import {
  Building2,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Network,
  Activity,
  MapPin,
  CheckCheck,
  Calendar,
  AlertOctagon,
  ChevronRight
} from 'lucide-react';

interface DashboardPageProps {
  sedes: SedeItem[];
  onSelectSede: (sede: SedeItem) => void;
}

export default function DashboardPage({ sedes, onSelectSede }: DashboardPageProps) {
  const total = sedes.length;

  // Conteos por el nuevo ESTADO
  const pendientes = sedes.filter(s => s.estado === 'Pendiente').length;
  const programadas = sedes.filter(s => s.estado === 'Programado').length;
  const validadas = sedes.filter(s => s.estado === 'Validado').length;
  const migradas = sedes.filter(s => s.estado === 'Migrado').length;
  const observadas = sedes.filter(s => s.estado === 'Observado').length;

  // Agrupación por Región / Departamento
  const sedesPorRegion: Record<string, number> = {};
  sedes.forEach(s => {
    const reg = s.departamento || 'Otros';
    sedesPorRegion[reg] = (sedesPorRegion[reg] || 0) + 1;
  });

  const sortedRegions = Object.entries(sedesPorRegion).sort((a, b) => b[1] - a[1]);

  // Sedes observadas (con incidente) para atención inmediata
  const sedesConIncidente = sedes.filter(s => s.estado === 'Observado');

  // Próximas visitas programadas
  const proximasVisitas = sedes
    .filter(s => s.fechaProgramada)
    .sort((a, b) => (a.fechaProgramada! > b.fechaProgramada! ? 1 : -1))
    .slice(0, 6);

  return (
    <div className="w-full space-y-6">
      
      {/* Cabecera */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-black text-red-600 uppercase tracking-widest">
            Centro de Control & Analítica Operativa
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            Dashboards Ejecutivos de Sedes PJ
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Métricas del flujo de migración: Pendiente ➔ Programado ➔ Validado ➔ Migrado / Observado
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200">
          <Activity className="w-3.5 h-3.5 text-red-600" />
          <span>Métricas ON Empresas en Vivo</span>
        </div>
      </div>

      {/* Fila 1: Tarjetas KPI por cada ESTADO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total Sedes */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Sedes
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-900">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-slate-900">{total}</span>
            <span className="text-[11px] text-slate-400 block mt-1">100% de la red nacional</span>
          </div>
        </div>

        {/* Pendientes */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pendientes
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-700">{pendientes}</span>
              <span className="text-[11px] font-bold text-slate-500">
                {total > 0 ? Math.round((pendientes / total) * 100) : 0}%
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1">Sin coordinación aún</span>
          </div>
        </div>

        {/* Programados & Validados */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              En Proceso
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-blue-700">{programadas + validadas}</span>
              <span className="text-[11px] font-bold text-blue-600">
                {programadas} Prog / {validadas} Val
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1">Con fecha o en pruebas</span>
          </div>
        </div>

        {/* Migrados (Éxito) */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              Migradas
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-700">{migradas}</span>
              <span className="text-[11px] font-bold text-emerald-600">
                {total > 0 ? Math.round((migradas / total) * 100) : 0}% avance
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1">En producción activa</span>
          </div>
        </div>

        {/* Observados (Alerta) */}
        <div className="p-5 bg-white border border-red-200 rounded-2xl shadow-xs flex flex-col justify-between bg-red-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-700 uppercase tracking-wider">
              Observadas
            </span>
            <div className="p-2 rounded-xl bg-red-100 text-red-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-red-600">{observadas}</span>
              <span className="text-[11px] font-bold text-red-600">Con Incidente</span>
            </div>
            <span className="text-[11px] text-red-500 block mt-1">Requieren atención técnica</span>
          </div>
        </div>

      </div>

      {/* Fila 2: Distribución por Región y Panel de Alertas de Incidencias */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Distribución por Región */}
        <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Distribución de Sedes por Región
              </h3>
              <p className="text-xs text-slate-400">
                Presencia de circuitos de telecomunicaciones ON Empresas
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500">{sortedRegions.length} Regiones</span>
          </div>

          <div className="space-y-3 pt-2">
            {sortedRegions.map(([region, count]) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={region} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-800 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-red-600" />
                      {region}
                    </span>
                    <span className="text-slate-500">
                      {count} sedes ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-600 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(pct, 5)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel de Sedes Observadas (Incidentes Activos) */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-red-600" />
                <span>Sedes Observadas (Incidentes)</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-100 text-red-700">
                {observadas} alertas
              </span>
            </div>

            <div className="space-y-2.5 pt-3">
              {sedesConIncidente.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 text-xs">Sin incidencias registradas</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Todas las sedes operan en flujo normal.</p>
                </div>
              ) : (
                sedesConIncidente.map(sede => (
                  <div
                    key={sede.id}
                    onClick={() => onSelectSede(sede)}
                    className="p-3 rounded-xl bg-red-50/60 border border-red-200 hover:border-red-400 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[10px] text-red-700">{sede.codigoSede}</span>
                      <span className="text-[10px] text-slate-400">{sede.departamento}</span>
                    </div>
                    <p className="font-bold text-slate-900 text-xs mt-1 truncate">{sede.title}</p>
                    <p className="text-[11px] text-red-700 mt-1 line-clamp-2">
                      {sede.observaciones || 'Incidente no detallado'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Haz clic en cualquier sede observada para revisar su ficha en la sub-pantalla.
          </div>
        </div>

      </div>

      {/* Fila 3: Cronograma de Próximas Visitas Técnicas */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-red-600" />
              <span>Cronograma de Próximas Visitas e Inspecciones Técnicas</span>
            </h3>
            <p className="text-xs text-slate-400">
              Sedes agendadas en la base de datos Supabase
            </p>
          </div>
          <span className="text-xs font-bold text-red-600">
            {proximasVisitas.length} programadas en agenda
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {proximasVisitas.map((sede) => (
            <div
              key={sede.id}
              onClick={() => onSelectSede(sede)}
              className="p-4 rounded-xl bg-slate-50 hover:bg-red-50/40 border border-slate-200 hover:border-red-300 transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono text-xs font-extrabold text-red-600">
                  {sede.fechaProgramada}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-white text-slate-700 border border-slate-200">
                  {sede.estado}
                </span>
              </div>

              <h4 className="font-bold text-slate-900 text-xs mt-2 group-hover:text-red-600 transition-colors">
                {sede.title}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {sede.corte || sede.departamento} • {sede.circuito}
              </p>

              <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>Coordinador: <strong className="text-slate-800">{sede.responsable || 'Sin asignar'}</strong></span>
                <span className="font-bold text-red-600 group-hover:underline inline-flex items-center">
                  <span>Abrir ficha</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
