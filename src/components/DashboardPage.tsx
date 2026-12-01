'use client';

import React, { useMemo } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import { ProyectoItem } from '../types/proyecto';
import {
  Building2,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Activity,
  MapPin,
  Calendar,
  AlertOctagon,
  ChevronRight,
  Coins,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatMRC } from '../lib/format';

interface DashboardPageProps {
  sedes: SedeItem[];
  proyectos: ProyectoItem[];
  activeProyecto: ProyectoItem | null; // null cuando se ven todos los proyectos
  onSelectSede: (sede: SedeItem) => void;
}

export default function DashboardPage({
  sedes,
  proyectos,
  activeProyecto,
  onSelectSede,
}: DashboardPageProps) {
  const proyectoById = useMemo(
    () => new Map(proyectos.map((p) => [p.id, p])),
    [proyectos]
  );

  const {
    total,
    pendientes,
    programadas,
    validadas,
    migradas,
    observadas,
    totalMRC,
    validadoMRC,
    mrcPorGrupoPrincipal,
    etiquetaGrupoPrincipal,
    topRankingMRC,
    etiquetaRankingMRC,
    sortedRegions,
    sedesConIncidente,
    proximasVisitas,
  } = useMemo(() => {
    const conteo: Record<EstadoSede, number> = {
      Pendiente: 0,
      Programado: 0,
      Validado: 0,
      Migrado: 0,
      Observado: 0,
    };
    let totalMRC = 0;
    let validadoMRC = 0;

    // Si estamos viendo "Todos los proyectos", agrupamos por Proyecto; si es un proyecto puntual, por Gestor de Proyecto
    const vistaConsolidada = !activeProyecto;
    const tieneCorte = Boolean(
      activeProyecto?.camposPersonalizados.some((c) => c.key === 'corte')
    );

    const mrcPorGrupo: Record<string, { total: number; count: number; validado: number }> = {};
    const mrcPorRanking: Record<string, number> = {};
    const sedesPorRegion: Record<string, number> = {};
    const sedesConIncidente: SedeItem[] = [];
    const conFecha: SedeItem[] = [];

    for (const s of sedes) {
      const amount = s.mrc ?? 0;
      const validada = s.estado === 'Validado' || s.estado === 'Migrado';
      if (s.estado in conteo) conteo[s.estado] += 1;

      totalMRC += amount;
      if (validada) validadoMRC += amount;

      const claveGrupo = vistaConsolidada
        ? proyectoById.get(s.proyectoId)?.nombre || 'Sin proyecto'
        : (s.gestorProyecto || 'Sin gestor asignado').trim();
      if (!mrcPorGrupo[claveGrupo]) {
        mrcPorGrupo[claveGrupo] = { total: 0, count: 0, validado: 0 };
      }
      mrcPorGrupo[claveGrupo].total += amount;
      mrcPorGrupo[claveGrupo].count += 1;
      if (validada) mrcPorGrupo[claveGrupo].validado += amount;

      const claveRanking = vistaConsolidada
        ? (s.servicio || s.departamento || 'Otros').trim()
        : tieneCorte
        ? (s.datosProyecto?.corte || 'Sin Corte').trim()
        : (s.servicio || s.departamento || 'Otros').trim();
      mrcPorRanking[claveRanking] = (mrcPorRanking[claveRanking] || 0) + amount;

      const reg = s.departamento || 'Otros';
      sedesPorRegion[reg] = (sedesPorRegion[reg] || 0) + 1;

      if (s.estado === 'Observado') sedesConIncidente.push(s);
      if (s.datosProyecto?.fecha_programada) conFecha.push(s);
    }

    return {
      total: sedes.length,
      pendientes: conteo.Pendiente,
      programadas: conteo.Programado,
      validadas: conteo.Validado,
      migradas: conteo.Migrado,
      observadas: conteo.Observado,
      totalMRC,
      validadoMRC,
      mrcPorGrupoPrincipal: Object.entries(mrcPorGrupo)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 6),
      etiquetaGrupoPrincipal: vistaConsolidada
        ? 'Facturación MRC por Proyecto'
        : 'Facturación MRC por Gestor de Proyecto',
      topRankingMRC: Object.entries(mrcPorRanking)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6),
      etiquetaRankingMRC:
        !vistaConsolidada && tieneCorte
          ? 'Top 6 Cortes Superiores por Facturación MRC'
          : 'Top 6 Servicios / Regiones por Facturación MRC',
      sortedRegions: Object.entries(sedesPorRegion).sort((a, b) => b[1] - a[1]),
      sedesConIncidente,
      proximasVisitas: conFecha
        .sort((a, b) =>
          (a.datosProyecto?.fecha_programada || '') > (b.datosProyecto?.fecha_programada || '') ? 1 : -1
        )
        .slice(0, 6),
    };
  }, [sedes, activeProyecto, proyectoById]);

  const pendienteMRC = Math.max(0, totalMRC - validadoMRC);
  const pctValidadoMRC = totalMRC > 0 ? Math.round((validadoMRC / totalMRC) * 100) : 0;
  const pctPendienteMRC = 100 - pctValidadoMRC;
  const maxRankingMRC = topRankingMRC.length > 0 ? topRankingMRC[0][1] : 1;

  const tituloProyecto = activeProyecto ? activeProyecto.nombre : 'Todos los Proyectos';

  return (
    <div className="w-full space-y-6">
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
            Centro de Control & Analítica Operativa
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
            Dashboard Ejecutivo — {tituloProyecto}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Flujo operativo: Pendiente ➔ Programado ➔ Validado ➔ Migrado / Observado
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
          <Activity className="w-3.5 h-3.5 text-emerald-600" />
          <span>Métricas ON Empresas en Vivo</span>
        </div>
      </div>

      {/* Fila 1: Tarjetas KPI por cada ESTADO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Circuitos
            </span>
            <div className="p-2 rounded-md bg-slate-100 text-slate-900">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-bold text-slate-900 tabular-nums">{total}</span>
            <span className="text-[11px] text-slate-400 block mt-1">
              {activeProyecto ? activeProyecto.cliente || 'Proyecto activo' : `${proyectos.filter((p) => p.activo).length} proyectos activos`}
            </span>
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pendientes
            </span>
            <div className="p-2 rounded-md bg-slate-100 text-slate-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-700 tabular-nums">{pendientes}</span>
              <span className="text-[11px] font-bold tabular-nums text-slate-500">
                {total > 0 ? Math.round((pendientes / total) * 100) : 0}%
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1">Sin coordinación aún</span>
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              En Proceso
            </span>
            <div className="p-2 rounded-md bg-blue-50 text-blue-600">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-blue-700 tabular-nums">
                {programadas + validadas}
              </span>
              <span className="text-[11px] font-bold tabular-nums text-blue-600">
                {programadas} Prog / {validadas} Val
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1">Con fecha o en pruebas</span>
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              Migrados
            </span>
            <div className="p-2 rounded-md bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-emerald-700 tabular-nums">{migradas}</span>
              <span className="text-[11px] font-bold tabular-nums text-emerald-600">
                {total > 0 ? Math.round((migradas / total) * 100) : 0}% avance
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1">En producción activa</span>
          </div>
        </div>

        <div className="p-5 bg-white border border-red-200 rounded-md flex flex-col justify-between bg-red-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-700 uppercase tracking-wider">
              Observados
            </span>
            <div className="p-2 rounded-md bg-red-100 text-red-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-red-600 tabular-nums">{observadas}</span>
              <span className="text-[11px] font-bold text-red-600">Con Incidente</span>
            </div>
            <span className="text-[11px] text-red-500 block mt-1">Requieren atención técnica</span>
          </div>
        </div>
      </div>

      {/* SECCIÓN FINANCIERA & MRC */}
      <div className="bg-white border border-slate-200 rounded-md p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-md bg-emerald-100 text-emerald-800">
                <Coins className="w-4 h-4 text-emerald-700" />
              </span>
              <h3 className="font-bold text-slate-900 text-base">
                Análisis Financiero de Facturación MRC (Cargo Mensual Recurrente)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Control de facturación mensual contratada en Soles (S/) — {tituloProyecto}
            </p>
          </div>

          <span className="px-2.5 py-1 rounded-sm text-xs font-semibold tabular-nums bg-emerald-50 text-emerald-700 border border-emerald-200 self-start">
            Presupuesto Mensual: {formatMRC(totalMRC)}
          </span>
        </div>

        {/* 3 Tarjetas de Resumen Financiero */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-md bg-slate-900 border border-slate-800 text-white flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Total Facturación Mensual
              </span>
              <div className="p-2 rounded-md bg-white/10 text-emerald-400">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums">
                {formatMRC(totalMRC)}
              </span>
              <span className="text-[11px] text-slate-300 block mt-1">
                Monto mensual total contratado ({total} circuitos)
              </span>
            </div>
          </div>

          <div className="p-5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>MRC Validado (En Operación)</span>
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-sm tabular-nums">
                {pctValidadoMRC}%
              </span>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-950 tabular-nums">
                {formatMRC(validadoMRC)}
              </span>
              <div className="w-full bg-emerald-200/80 h-2 rounded-sm mt-2.5 overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-sm transition-all duration-500"
                  style={{ width: `${pctValidadoMRC}%` }}
                ></div>
              </div>
              <span className="text-[11px] text-emerald-700 font-medium block mt-1.5">
                {validadas + migradas} circuitos activos y validados
              </span>
            </div>
          </div>

          <div className="p-5 rounded-md bg-amber-50/70 border border-amber-200 text-amber-900 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>MRC Pendiente por Activar</span>
              </span>
              <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-sm tabular-nums">
                {pctPendienteMRC}%
              </span>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-bold text-amber-950 tabular-nums">
                {formatMRC(pendienteMRC)}
              </span>
              <div className="w-full bg-amber-200 h-2 rounded-sm mt-2.5 overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-sm transition-all duration-500"
                  style={{ width: `${pctPendienteMRC}%` }}
                ></div>
              </div>
              <span className="text-[11px] text-amber-700 font-medium block mt-1.5">
                {pendientes + programadas + observadas} circuitos por activar en red
              </span>
            </div>
          </div>
        </div>

        {/* Gráficos Dinámicos de MRC */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          <div className="p-5 rounded-md bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  {etiquetaGrupoPrincipal}
                </h4>
                <p className="text-[11px] text-slate-400">
                  Distribución presupuestal y porcentaje de avance
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>

            <div className="space-y-3 pt-1">
              {mrcPorGrupoPrincipal.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">Sin datos disponibles</p>
              ) : (
                mrcPorGrupoPrincipal.map(([grupo, data]) => {
                  const pctGrupo = totalMRC > 0 ? ((data.total / totalMRC) * 100).toFixed(1) : '0';
                  const pctAvance = data.total > 0 ? Math.round((data.validado / data.total) * 100) : 0;
                  return (
                    <div key={grupo} className="p-3 bg-white rounded-md border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900 truncate">{grupo}</span>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-xs text-slate-900 tabular-nums">
                            {formatMRC(data.total)}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{pctGrupo}% del total</span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                          <span>
                            {data.count} circuitos • {pctAvance}% activado ({formatMRC(data.validado)})
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden flex">
                          <div
                            className="h-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${pctAvance}%` }}
                          ></div>
                          <div
                            className="h-full bg-slate-200"
                            style={{ width: `${100 - pctAvance}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-5 rounded-md bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  {etiquetaRankingMRC}
                </h4>
                <p className="text-[11px] text-slate-400">
                  Mayor concentración mensual en telecomunicaciones
                </p>
              </div>
              <Coins className="w-4 h-4 text-slate-600" />
            </div>

            <div className="space-y-3 pt-1">
              {topRankingMRC.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">Sin datos disponibles</p>
              ) : (
                topRankingMRC.map(([label, amount], index) => {
                  const pctBar = maxRankingMRC > 0 ? Math.round((amount / maxRankingMRC) * 100) : 0;
                  return (
                    <div key={label} className="space-y-1.5 p-2.5 bg-white rounded-md border border-slate-200/70">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 shrink-0 rounded-sm bg-slate-700 text-white font-semibold text-[10px] flex items-center justify-center">
                            {index + 1}
                          </span>
                          <span className="font-bold text-slate-800 truncate" title={label}>
                            {label}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-emerald-800 tabular-nums shrink-0">
                          {formatMRC(amount)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-sm transition-all duration-500"
                          style={{ width: `${Math.max(pctBar, 6)}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fila 2: Distribución por Departamento y Alertas de Incidencias */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Distribución de Circuitos por Departamento
              </h3>
              <p className="text-xs text-slate-400">
                Presencia de circuitos de telecomunicaciones ON Empresas
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500">
              {sortedRegions.length} Departamentos
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {sortedRegions.map(([region, count]) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={region} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-800 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {region}
                    </span>
                    <span className="text-slate-500">
                      {count} circuitos ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-slate-600 rounded-sm transition-all duration-500"
                      style={{ width: `${Math.max(pct, 5)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-md space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-red-600" />
                <span>Circuitos Observados</span>
              </h3>
              <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-red-100 text-red-700">
                {observadas} alertas
              </span>
            </div>

            <div className="space-y-2.5 pt-3">
              {sedesConIncidente.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 text-xs">Sin incidencias registradas</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Todos los circuitos operan en flujo normal.
                  </p>
                </div>
              ) : (
                sedesConIncidente.slice(0, 6).map((sede) => (
                  <div
                    key={sede.id}
                    onClick={() => onSelectSede(sede)}
                    className="p-3 rounded-md bg-red-50/60 border border-red-200 hover:border-red-400 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[10px] text-red-700">
                        {sede.circuito || sede.id}
                      </span>
                      <span className="text-[10px] text-slate-400">{sede.departamento}</span>
                    </div>
                    <p className="font-bold text-slate-900 text-xs mt-1 truncate">{sede.title}</p>
                    <p className="text-[11px] text-red-700 mt-1 line-clamp-2">
                      {sede.datosProyecto?.observaciones || sede.subEstado || 'Incidente no detallado'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Haz clic en cualquier circuito observado para revisar su ficha.
          </div>
        </div>
      </div>

      {/* Fila 3: Próximas Visitas (solo cuando el proyecto maneja fechas programadas) */}
      {proximasVisitas.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-md p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Cronograma de Próximas Fechas Programadas</span>
              </h3>
              <p className="text-xs text-slate-400">
                Circuitos con fecha agendada en el proyecto actual
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {proximasVisitas.length} en agenda
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {proximasVisitas.map((sede) => (
              <div
                key={sede.id}
                onClick={() => onSelectSede(sede)}
                className="p-4 rounded-md bg-slate-50 hover:bg-red-50/40 border border-slate-200 hover:border-red-300 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {sede.datosProyecto?.fecha_programada}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-sm font-bold bg-white text-slate-700 border border-slate-200">
                    {sede.estado}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 text-xs mt-2 group-hover:text-red-600 transition-colors truncate">
                  {sede.title}
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {sede.datosProyecto?.corte || sede.departamento} • {sede.circuito}
                </p>

                <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="truncate">
                    Gestor:{' '}
                    <strong className="text-slate-800">{sede.gestorProyecto || 'Sin asignar'}</strong>
                  </span>
                  <span className="font-bold text-red-600 group-hover:underline inline-flex items-center shrink-0">
                    <span>Abrir ficha</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
