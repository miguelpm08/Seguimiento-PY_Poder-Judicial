'use client';

import React from 'react';
import { SedeItem } from '../types/sede';
import {
  Building2,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Network,
  Activity,
  MapPin,
  TrendingUp,
  Radio,
  Calendar
} from 'lucide-react';

interface DashboardPageProps {
  sedes: SedeItem[];
  onSelectSede: (sede: SedeItem) => void;
}

export default function DashboardPage({ sedes, onSelectSede }: DashboardPageProps) {
  const total = sedes.length;
  const operativas = sedes.filter(s => s.estadoOperativo === 'Operativo').length;
  const mantenimiento = sedes.filter(s => s.estadoOperativo === 'En Mantenimiento').length;
  const atencion = sedes.filter(s => s.estadoOperativo === 'Requiere Atención').length;

  const programadas = sedes.filter(s => s.estadoProgramacion === 'Programada' || s.estadoProgramacion === 'En Ejecución').length;
  const pendientes = sedes.filter(s => s.estadoProgramacion === 'Pendiente').length;
  const atendidas = sedes.filter(s => s.estadoProgramacion === 'Atendida').length;

  // Agrupación por Región / Departamento
  const sedesPorRegion: Record<string, number> = {};
  sedes.forEach(s => {
    const reg = s.departamento || 'Otros';
    sedesPorRegion[reg] = (sedesPorRegion[reg] || 0) + 1;
  });

  const sortedRegions = Object.entries(sedesPorRegion).sort((a, b) => b[1] - a[1]);

  // Próximas visitas programadas
  const proximasVisitas = sedes
    .filter(s => s.fechaProgramada)
    .sort((a, b) => (a.fechaProgramada! > b.fechaProgramada! ? 1 : -1))
    .slice(0, 5);

  return (
    <div className="w-full space-y-6">
      
      {/* Cabecera de la página */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-extrabold text-red-600 uppercase tracking-widest">
            Centro de Control & Analítica
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            Dashboards Ejecutivos - Sedes PJ
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Supervisión integral de infraestructura, telecomunicaciones y programación técnica
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200">
          <Activity className="w-3.5 h-3.5 text-red-600" />
          <span>Métricas en Tiempo Real</span>
        </div>
      </div>

      {/* Fila 1: KPIs Principales (Tarjetas Blancas con acento Rojo y Negro) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Sedes */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Sedes PJ
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-900">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-black text-slate-900">{total}</span>
            <span className="text-xs text-slate-400 block mt-1">
              Circuitos registrados a nivel nacional
            </span>
          </div>
        </div>

        {/* Sedes Operativas */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Operatividad de Red
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Network className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{operativas}</span>
              <span className="text-xs font-bold text-emerald-600">
                {total > 0 ? Math.round((operativas / total) * 100) : 0}% activo
              </span>
            </div>
            <span className="text-xs text-slate-400 block mt-1">
              {mantenimiento + atencion} sedes en mantenimiento o alerta
            </span>
          </div>
        </div>

        {/* Sedes Programadas */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Programadas
            </span>
            <div className="p-2 rounded-xl bg-red-50 text-red-600">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-red-600">{programadas}</span>
              <span className="text-xs font-bold text-slate-600">
                {total > 0 ? Math.round((programadas / total) * 100) : 0}% asignadas
              </span>
            </div>
            <span className="text-xs text-slate-400 block mt-1">
              Con fecha de visita técnica fijada
            </span>
          </div>
        </div>

        {/* Sedes Pendientes */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Por Programar
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{pendientes}</span>
              <span className="text-xs font-bold text-amber-600">Prioridad</span>
            </div>
            <span className="text-xs text-slate-400 block mt-1">
              Requieren asignación de fecha técnica
            </span>
          </div>
        </div>

      </div>

      {/* Fila 2: Gráficos de Distribución por Región y Estado Operativo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Distribución de Sedes por Región */}
        <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Distribución Geográfica de Sedes por Región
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

        {/* Estado Operativo y Salud de Sedes */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">
              Estado Operativo de Sedes
            </h3>
            <p className="text-xs text-slate-400">
              Salud de conectividad y equipamiento
            </p>
          </div>

          <div className="space-y-4">
            {/* Operativas */}
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                <span className="font-bold text-slate-900 text-xs">Operativas</span>
              </div>
              <span className="font-black text-emerald-700 text-base">{operativas}</span>
            </div>

            {/* En Mantenimiento */}
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                <span className="font-bold text-slate-900 text-xs">En Mantenimiento</span>
              </div>
              <span className="font-black text-amber-700 text-base">{mantenimiento}</span>
            </div>

            {/* Requiere Atención */}
            <div className="p-3.5 rounded-xl bg-red-50/60 border border-red-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-600"></div>
                <span className="font-bold text-slate-900 text-xs">Requiere Atención</span>
              </div>
              <span className="font-black text-red-600 text-base">{atencion}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <span className="font-bold text-slate-900 block mb-1">
              Indicador de Cumplimiento (SLA)
            </span>
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span>Disponibilidad Promedio</span>
              <span className="text-emerald-600 font-bold">99.8%</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full w-[99.8%]"></div>
            </div>
          </div>
        </div>

      </div>

      {/* Fila 3: Próximas Visitas Técnicas Calendarizadas */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-red-600" />
              <span>Cronograma de Próximas Visitas e Inspecciones</span>
            </h3>
            <p className="text-xs text-slate-400">
              Sedes programadas con fecha próxima en la lista de SharePoint
            </p>
          </div>
          <span className="text-xs font-bold text-red-600">
            {proximasVisitas.length} en agenda próxima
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
                  {sede.tipoVisita || 'Inspección'}
                </span>
              </div>

              <h4 className="font-bold text-slate-900 text-xs mt-2 group-hover:text-red-600 transition-colors">
                {sede.title}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {sede.corte || sede.departamento} • {sede.circuito}
              </p>

              <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>Técnico: <strong className="text-slate-800">{sede.responsable || 'Sin asignar'}</strong></span>
                <span className="font-bold text-red-600 group-hover:underline">Ver ficha &rarr;</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
