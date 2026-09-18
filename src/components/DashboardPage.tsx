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
  ChevronRight,
  Coins,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  DollarSign
} from 'lucide-react';
import { formatMRC, getMRCForSede } from '../lib/mrcData';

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

  // Cálculos Financieros de MRC (Cargo Mensual Recurrente en Soles)
  const totalMRC = sedes.reduce((sum, s) => sum + (s.mrc ?? getMRCForSede(s.codigoSede)), 0);
  const validadoMRC = sedes
    .filter(s => s.estado === 'Validado' || s.estado === 'Migrado')
    .reduce((sum, s) => sum + (s.mrc ?? getMRCForSede(s.codigoSede)), 0);
  const pendienteMRC = Math.max(0, totalMRC - validadoMRC);
  const pctValidadoMRC = totalMRC > 0 ? Math.round((validadoMRC / totalMRC) * 100) : 0;
  const pctPendienteMRC = 100 - pctValidadoMRC;

  // MRC agrupado por Sector (CENTRO, SUR, NORTE, SELVA)
  const mrcPorSector: Record<string, { total: number; count: number; validado: number; coordinador: string }> = {
    CENTRO: { total: 0, count: 0, validado: 0, coordinador: 'Rodrigo Romero' },
    SUR: { total: 0, count: 0, validado: 0, coordinador: 'Angel Cruz' },
    NORTE: { total: 0, count: 0, validado: 0, coordinador: 'Noemi Rivera' },
    SELVA: { total: 0, count: 0, validado: 0, coordinador: 'Miguel Pando' },
  };

  sedes.forEach(s => {
    const sec = (s.sector || 'CENTRO').toUpperCase();
    const targetSec = mrcPorSector[sec] ? sec : 'CENTRO';
    const amount = s.mrc ?? getMRCForSede(s.codigoSede);
    mrcPorSector[targetSec].total += amount;
    mrcPorSector[targetSec].count += 1;
    if (s.estado === 'Validado' || s.estado === 'Migrado') {
      mrcPorSector[targetSec].validado += amount;
    }
  });

  // MRC agrupado por Corte Superior (Top Cortes por facturación)
  const mrcPorCorte: Record<string, number> = {};
  sedes.forEach(s => {
    const corte = (s.corte || s.distritoJudicial || 'Otras Cortes').trim();
    const amount = s.mrc ?? getMRCForSede(s.codigoSede);
    mrcPorCorte[corte] = (mrcPorCorte[corte] || 0) + amount;
  });
  const topCortesMRC = Object.entries(mrcPorCorte)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxCorteMRC = topCortesMRC.length > 0 ? topCortesMRC[0][1] : 1;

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

      {/* SECCIÓN FINANCIERA & MRC (CARGO MENSUAL RECURRENTE) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
        
        {/* Cabecera del Módulo Financiero MRC */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                <Coins className="w-4 h-4 text-emerald-700" />
              </span>
              <h3 className="font-extrabold text-slate-900 text-base">
                Análisis Financiero de Facturación MRC (Cargo Mensual Recurrente)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Control de facturación mensual contratada en Soles (S/) para los enlaces del Poder Judicial
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
              Presupuesto Mensual: {formatMRC(totalMRC)}
            </span>
          </div>
        </div>

        {/* 3 Tarjetas de Resumen Financiero MRC */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Card 1: Total Contratado */}
          <div className="p-5 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Total Facturación Mensual
              </span>
              <div className="p-2 rounded-lg bg-white/10 text-emerald-400">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {formatMRC(totalMRC)}
              </span>
              <span className="text-[11px] text-slate-300 block mt-1">
                Monto mensual total contratado (745 Sedes)
              </span>
            </div>
          </div>

          {/* Card 2: MRC Validado / En Operación */}
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>MRC Validado (En Operación)</span>
              </span>
              <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                {pctValidadoMRC}%
              </span>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-black text-emerald-950">
                {formatMRC(validadoMRC)}
              </span>
              <div className="w-full bg-emerald-200/80 h-2 rounded-full mt-2.5 overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${pctValidadoMRC}%` }}
                ></div>
              </div>
              <span className="text-[11px] text-emerald-700 font-medium block mt-1.5">
                {validadas + migradas} sedes activas y validadas
              </span>
            </div>
          </div>

          {/* Card 3: MRC Pendiente */}
          <div className="p-5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>MRC Pendiente por Migrar</span>
              </span>
              <span className="text-xs font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                {pctPendienteMRC}%
              </span>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-black text-amber-950">
                {formatMRC(pendienteMRC)}
              </span>
              <div className="w-full bg-amber-200 h-2 rounded-full mt-2.5 overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${pctPendienteMRC}%` }}
                ></div>
              </div>
              <span className="text-[11px] text-amber-700 font-medium block mt-1.5">
                {pendientes + programadas + observadas} sedes por activar en red
              </span>
            </div>
          </div>

        </div>

        {/* Gráficos de MRC: Por Sector y Por Corte */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          
          {/* Gráfico 1: MRC por Sector y Coordinador */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Facturación MRC por Sector & Coordinador
                </h4>
                <p className="text-[11px] text-slate-400">
                  Distribución presupuestal y porcentaje de avance
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>

            <div className="space-y-3 pt-1">
              {Object.entries(mrcPorSector).map(([sector, data]) => {
                const pctSector = totalMRC > 0 ? ((data.total / totalMRC) * 100).toFixed(1) : '0';
                const pctAvance = data.total > 0 ? Math.round((data.validado / data.total) * 100) : 0;
                return (
                  <div key={sector} className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-black text-xs text-slate-900">Sector {sector}</span>
                        <span className="text-[11px] text-slate-500 ml-2 font-medium">({data.coordinador})</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-xs text-slate-900">{formatMRC(data.total)}</span>
                        <span className="text-[10px] text-slate-400 block">{pctSector}% del total</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                        <span>{data.count} sedes • {pctAvance}% activado ({formatMRC(data.validado)})</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${pctAvance}%` }}
                          title={`Validado: ${pctAvance}%`}
                        ></div>
                        <div
                          className="h-full bg-slate-200"
                          style={{ width: `${100 - pctAvance}%` }}
                          title={`Pendiente: ${100 - pctAvance}%`}
                        ></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gráfico 2: Top Cortes Superiores con Mayor Volumen MRC */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Top 6 Cortes Superiores por Facturación MRC
                </h4>
                <p className="text-[11px] text-slate-400">
                  Cortes con mayor inversión mensual en telecomunicaciones
                </p>
              </div>
              <Coins className="w-4 h-4 text-slate-600" />
            </div>

            <div className="space-y-3 pt-1">
              {topCortesMRC.map(([corte, amount], index) => {
                const pctBar = maxCorteMRC > 0 ? Math.round((amount / maxCorteMRC) * 100) : 0;
                return (
                  <div key={corte} className="space-y-1.5 p-2.5 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-lg bg-red-600 text-white font-black text-[10px] flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="font-bold text-slate-800 truncate max-w-[200px]" title={corte}>
                          {corte}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-emerald-800">
                        {formatMRC(amount)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-red-600 to-emerald-600 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(pctBar, 6)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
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
              Sedes agendadas en el cronograma técnico nacional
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
