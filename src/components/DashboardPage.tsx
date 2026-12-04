'use client';

import React, { useMemo } from 'react';
import { SedeItem, EstadoSede } from '../types/sede';
import { ProyectoItem } from '../types/proyecto';
import { TareaItem } from '../types/tarea';
import { AtencionItem } from '../types/atencion';
import { ActiveTab } from './Sidebar';
import {
  Building2,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Calendar,
  AlertOctagon,
  ChevronRight,
  Coins,
  TrendingUp,
  Wallet,
  Kanban,
  History,
  FolderKanban,
  UserCheck,
  Hash,
} from 'lucide-react';
import { formatMRC } from '../lib/format';

interface DashboardPageProps {
  sedes: SedeItem[];
  proyectos: ProyectoItem[];
  activeProyecto: ProyectoItem | null; // null cuando se ven todos los proyectos
  tareas: TareaItem[];
  atenciones: AtencionItem[];
  onSelectSede: (sede: SedeItem) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function formatReadableDate(iso?: string): string {
  if (!iso) return 'Sin definir';
  return parseISO(iso).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function DashboardPage({
  sedes,
  proyectos,
  activeProyecto,
  tareas,
  atenciones,
  onSelectSede,
  onNavigateTab,
}: DashboardPageProps) {
  const proyectoById = useMemo(
    () => new Map(proyectos.map((p) => [p.id, p])),
    [proyectos]
  );

  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Indicador de plazo del proyecto activo
  const plazoProyecto = useMemo(() => {
    if (!activeProyecto?.fechaInicio && !activeProyecto?.fechaFin) {
      return null;
    }
    const today = parseISO(todayISO);
    const start = activeProyecto.fechaInicio ? parseISO(activeProyecto.fechaInicio) : null;
    const end = activeProyecto.fechaFin ? parseISO(activeProyecto.fechaFin) : null;

    let pctTranscurrido = 0;
    if (start && end) {
      const totalDias = Math.max(1, daysBetween(start, end));
      const transcurridos = daysBetween(start, today);
      pctTranscurrido = Math.max(0, Math.min(100, Math.round((transcurridos / totalDias) * 100)));
    }

    let etiqueta = 'En plazo';
    let badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (end) {
      const restantes = daysBetween(today, end);
      if (restantes < 0) {
        etiqueta = `Vencido hace ${Math.abs(restantes)} d`;
        badgeClass = 'bg-red-50 text-red-700 border-red-200';
      } else if (restantes === 0) {
        etiqueta = 'Vence hoy';
        badgeClass = 'bg-amber-50 text-amber-800 border-amber-300';
      } else if (restantes <= 15) {
        etiqueta = `Faltan ${restantes} días`;
        badgeClass = 'bg-amber-50 text-amber-800 border-amber-300';
      } else {
        etiqueta = `Faltan ${restantes} días`;
      }
    }

    return { pctTranscurrido, etiqueta, badgeClass, hasBoth: Boolean(start && end) };
  }, [activeProyecto, todayISO]);

  // Métricas de circuitos y MRC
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

    const vistaConsolidada = !activeProyecto;
    const mrcPorGrupo: Record<string, { total: number; count: number; validado: number }> = {};
    const mrcPorRanking: Record<string, number> = {};
    const sedesPorRegion: Record<string, number> = {};
    const sedesConIncidente: SedeItem[] = [];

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

      const claveRanking = (s.servicio || s.departamento || 'Otros').trim();
      mrcPorRanking[claveRanking] = (mrcPorRanking[claveRanking] || 0) + amount;

      const reg = s.departamento || 'Otros';
      sedesPorRegion[reg] = (sedesPorRegion[reg] || 0) + 1;

      if (s.estado === 'Observado') sedesConIncidente.push(s);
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
      etiquetaRankingMRC: 'Top 6 Servicios / Regiones por Facturación MRC',
      sortedRegions: Object.entries(sedesPorRegion).sort((a, b) => b[1] - a[1]),
      sedesConIncidente,
    };
  }, [sedes, activeProyecto, proyectoById]);

  // Métricas del Backlog & Tareas
  const backlogStats = useMemo(() => {
    const totalTareas = tareas.length;
    let backlog = 0;
    let enProgreso = 0;
    let bloqueadas = 0;
    let completadas = 0;
    let sumaAvance = 0;
    const tareasAlerta: TareaItem[] = [];

    for (const t of tareas) {
      sumaAvance += t.porcentajeAvance;
      if (t.estado === 'Backlog') backlog += 1;
      else if (t.estado === 'En Progreso') enProgreso += 1;
      else if (t.estado === 'Bloqueado') bloqueadas += 1;
      else if (t.estado === 'Completado') completadas += 1;

      const vencida = Boolean(t.fechaFin && t.estado !== 'Completado' && t.fechaFin < todayISO);
      if (t.estado === 'Bloqueado' || vencida) {
        tareasAlerta.push(t);
      }
    }

    const avancePromedio = totalTareas > 0 ? Math.round(sumaAvance / totalTareas) : 0;
    return { totalTareas, backlog, enProgreso, bloqueadas, completadas, avancePromedio, tareasAlerta };
  }, [tareas, todayISO]);

  // Próximas 5 atenciones programadas (desde hoy en adelante o en curso/programadas)
  const proximasAtenciones = useMemo(() => {
    return atenciones
      .filter(
        (a) =>
          a.estado !== 'Atendida' &&
          a.estado !== 'Cancelada' &&
          a.fechaProgramacion >= todayISO
      )
      .sort((a, b) => {
        const cmp = a.fechaProgramacion.localeCompare(b.fechaProgramacion);
        if (cmp !== 0) return cmp;
        return (a.horaInicio || '').localeCompare(b.horaInicio || '');
      })
      .slice(0, 5);
  }, [atenciones, todayISO]);

  const pendienteMRC = Math.max(0, totalMRC - validadoMRC);
  const pctValidadoMRC = totalMRC > 0 ? Math.round((validadoMRC / totalMRC) * 100) : 0;
  const pctPendienteMRC = 100 - pctValidadoMRC;
  const maxRankingMRC = topRankingMRC.length > 0 ? topRankingMRC[0][1] : 1;
  const tituloProyecto = activeProyecto ? activeProyecto.nombre : 'Todos los Proyectos';
  const totalAlertas = sedesConIncidente.length + backlogStats.tareasAlerta.length;

  return (
    <div className="w-full space-y-5">
      {/* ==================== FICHA EJECUTIVA DEL PROYECTO ==================== */}
      {activeProyecto ? (
        <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                  <FolderKanban className="w-3.5 h-3.5" />
                  <span>Resumen General del Proyecto</span>
                </span>
                {activeProyecto.codigoProyecto && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-slate-100 border border-slate-200 font-mono text-[11px] font-bold text-slate-700">
                    <Hash className="w-3 h-3 text-slate-400" />
                    {activeProyecto.codigoProyecto}
                  </span>
                )}
                {plazoProyecto && (
                  <span
                    className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold border ${plazoProyecto.badgeClass}`}
                  >
                    {plazoProyecto.etiqueta}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {activeProyecto.nombre}
              </h1>

              {activeProyecto.cliente && (
                <p className="text-xs font-medium text-slate-500">
                  Cliente / Entidad:{' '}
                  <strong className="text-slate-700">{activeProyecto.cliente}</strong>
                </p>
              )}

              {activeProyecto.descripcion && (
                <p className="text-xs text-slate-500 max-w-3xl pt-0.5">
                  {activeProyecto.descripcion}
                </p>
              )}
            </div>

            {/* Datos clave de fechas y responsables */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 lg:min-w-[460px]">
              <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Inicio
                </span>
                <p className="text-xs font-bold text-slate-900 mt-1">
                  {formatReadableDate(activeProyecto.fechaInicio)}
                </p>
              </div>

              <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <CalendarCheck className="w-3 h-3" />
                  Fin
                </span>
                <p className="text-xs font-bold text-slate-900 mt-1">
                  {formatReadableDate(activeProyecto.fechaFin)}
                </p>
              </div>

              <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Jefe Proy.
                </span>
                <p className="text-xs font-bold text-slate-900 mt-1 truncate">
                  {activeProyecto.jefeProyecto || 'Sin asignar'}
                </p>
              </div>

              <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Gestor Proy.
                </span>
                <p className="text-xs font-bold text-slate-900 mt-1 truncate">
                  {activeProyecto.gestorProyecto || 'Sin asignar'}
                </p>
              </div>
            </div>
          </div>

          {/* Barra de tiempo transcurrido si existen fecha de inicio y fin */}
          {plazoProyecto?.hasBoth && (
            <div className="pt-2 border-t border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Tiempo transcurrido del proyecto</span>
                <span className="font-mono font-bold text-slate-700 tabular-nums">
                  {plazoProyecto.pctTranscurrido}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-slate-800 rounded-sm transition-all duration-500"
                  style={{ width: `${plazoProyecto.pctTranscurrido}%` }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-md p-5 flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
              Vista Consolidada
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
              Resumen general — Todos los Proyectos
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Consolidado de {proyectos.filter((p) => p.activo).length} proyectos activos, {total}{' '}
              circuitos y {backlogStats.totalTareas} tareas registradas.
            </p>
          </div>
        </div>
      )}

      {/* ==================== FILA 1: AVANCE DE CIRCUITOS (5 KPIs) ==================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Circuitos
            </span>
            <div className="p-1.5 rounded-md bg-slate-100 text-slate-900">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-3xl font-bold text-slate-900 tabular-nums">{total}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              100% del proyecto
            </span>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pendientes
            </span>
            <div className="p-1.5 rounded-md bg-slate-100 text-slate-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-700 tabular-nums">{pendientes}</span>
              <span className="text-[11px] font-bold tabular-nums text-slate-500">
                {total > 0 ? Math.round((pendientes / total) * 100) : 0}%
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">Sin coordinación aún</span>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              En Proceso
            </span>
            <div className="p-1.5 rounded-md bg-blue-50 text-blue-600">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-blue-700 tabular-nums">
                {programadas + validadas}
              </span>
              <span className="text-[11px] font-bold tabular-nums text-blue-600">
                {programadas} Prog / {validadas} Val
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">Programados o validados</span>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              Migrados
            </span>
            <div className="p-1.5 rounded-md bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-emerald-700 tabular-nums">{migradas}</span>
              <span className="text-[11px] font-bold tabular-nums text-emerald-600">
                {total > 0 ? Math.round((migradas / total) * 100) : 0}% avance
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">En producción activa</span>
          </div>
        </div>

        <div className="p-4 bg-white border border-red-200 rounded-md flex flex-col justify-between bg-red-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-700 uppercase tracking-wider">
              Observados
            </span>
            <div className="p-1.5 rounded-md bg-red-100 text-red-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-red-600 tabular-nums">{observadas}</span>
              <span className="text-[11px] font-bold text-red-600">Con Incidente</span>
            </div>
            <span className="text-[11px] text-red-500 block mt-0.5">Requieren atención</span>
          </div>
        </div>
      </div>

      {/* ==================== FILA 2: PULSO BACKLOG + PRÓXIMAS ATENCIONES ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pulso del Backlog & Tareas */}
        <div className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Kanban className="w-4 h-4 text-[#FF3B00]" />
              <span>Pulso del Backlog & Tareas</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('tablero')}
              className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span>Abrir tablero</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {backlogStats.totalTareas === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              No hay tareas registradas en el backlog de este proyecto todavía.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Avance promedio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Avance promedio ({backlogStats.totalTareas} tareas)
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {backlogStats.avancePromedio}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#FF3B00] rounded-sm transition-all duration-500"
                    style={{ width: `${backlogStats.avancePromedio}%` }}
                  />
                </div>
              </div>

              {/* 4 mini contadores */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200">
                  <span className="text-xl font-bold text-slate-700 tabular-nums">
                    {backlogStats.backlog}
                  </span>
                  <span className="block text-[10px] font-semibold uppercase text-slate-500 mt-0.5">
                    Backlog
                  </span>
                </div>
                <div className="p-2.5 rounded-md bg-blue-50/70 border border-blue-200">
                  <span className="text-xl font-bold text-blue-700 tabular-nums">
                    {backlogStats.enProgreso}
                  </span>
                  <span className="block text-[10px] font-semibold uppercase text-blue-600 mt-0.5">
                    En Progreso
                  </span>
                </div>
                <div className="p-2.5 rounded-md bg-amber-50/80 border border-amber-200">
                  <span className="text-xl font-bold text-amber-700 tabular-nums">
                    {backlogStats.bloqueadas}
                  </span>
                  <span className="block text-[10px] font-semibold uppercase text-amber-700 mt-0.5">
                    Bloqueadas
                  </span>
                </div>
                <div className="p-2.5 rounded-md bg-emerald-50/80 border border-emerald-200">
                  <span className="text-xl font-bold text-emerald-700 tabular-nums">
                    {backlogStats.completadas}
                  </span>
                  <span className="block text-[10px] font-semibold uppercase text-emerald-700 mt-0.5">
                    Completadas
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Próximas Atenciones Programadas */}
        <div className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <History className="w-4 h-4 text-[#FF3B00]" />
              <span>Próximas Atenciones Programadas</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('atenciones')}
              className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span>Ver histórico</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {proximasAtenciones.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              No hay atenciones próximas agendadas para este proyecto.
            </div>
          ) : (
            <div className="space-y-2">
              {proximasAtenciones.map((at) => (
                <div
                  key={at.id}
                  onClick={() => onNavigateTab('atenciones')}
                  className="p-2.5 rounded-md bg-slate-50 hover:bg-red-50/40 border border-slate-200 cursor-pointer transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-mono font-bold text-slate-900">
                        {at.fechaProgramacion}
                      </span>
                      {(at.horaInicio || at.horaFin) && (
                        <span className="font-mono text-slate-500">
                          {at.horaInicio || '--:--'}–{at.horaFin || '--:--'}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded-sm bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">
                        {at.area}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                      {at.motivoAtencion}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {at.circuito || at.sedeId} • {at.sedeNombre || '—'}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                    {at.estado}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ==================== FILA 3: DISTRIBUCIÓN POR DEPARTAMENTO + REQUIERE ATENCIÓN ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-5 bg-white border border-slate-200 rounded-md space-y-4">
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

          {sortedRegions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Sin circuitos registrados.</p>
          ) : (
            <div className="space-y-3 pt-1">
              {sortedRegions.slice(0, 10).map(([region, count]) => {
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
                    <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-slate-600 rounded-sm transition-all duration-500"
                        style={{ width: `${Math.max(pct, 5)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Panel unificado: Requiere Atención (Circuitos Observados + Tareas Bloqueadas/Vencidas) */}
        <div className="p-5 bg-white border border-slate-200 rounded-md space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-red-600" />
                <span>Requiere Atención</span>
              </h3>
              <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-red-100 text-red-700">
                {totalAlertas} alertas
              </span>
            </div>

            <div className="space-y-2.5 pt-3">
              {totalAlertas === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 text-xs">Todo bajo control</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Sin circuitos observados ni tareas bloqueadas o vencidas.
                  </p>
                </div>
              ) : (
                <>
                  {backlogStats.tareasAlerta.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onNavigateTab('tablero')}
                      className="p-2.5 rounded-md bg-amber-50/70 border border-amber-200 hover:border-amber-400 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-amber-800 uppercase">
                          Tarea • {t.estado === 'Bloqueado' ? 'Bloqueada' : 'Vencida'}
                        </span>
                        <span className="font-mono text-slate-500">{t.fechaFin || ''}</span>
                      </div>
                      <p className="font-bold text-slate-900 text-xs mt-0.5 truncate">{t.titulo}</p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {t.responsableNombre || 'Sin asignar'} • {t.porcentajeAvance}% avance
                      </p>
                    </div>
                  ))}

                  {sedesConIncidente.slice(0, 4).map((sede) => (
                    <div
                      key={sede.id}
                      onClick={() => onSelectSede(sede)}
                      className="p-2.5 rounded-md bg-red-50/60 border border-red-200 hover:border-red-400 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-mono font-bold text-red-700">
                          Circuito • {sede.circuito || sede.id}
                        </span>
                        <span className="text-slate-400">{sede.departamento}</span>
                      </div>
                      <p className="font-bold text-slate-900 text-xs mt-0.5 truncate">
                        {sede.title}
                      </p>
                      <p className="text-[11px] text-red-700 truncate">
                        {sede.subEstado || 'Circuito observado'}
                      </p>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Haz clic en una alerta para ir directo a la ficha o al tablero.
          </div>
        </div>
      </div>

      {/* ==================== FILA 4: ANÁLISIS FINANCIERO MRC (solo si totalMRC > 0) ==================== */}
      {totalMRC > 0 && (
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
                  />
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
                  />
                </div>
                <span className="text-[11px] text-amber-700 font-medium block mt-1.5">
                  {pendientes + programadas + observadas} circuitos por activar en red
                </span>
              </div>
            </div>
          </div>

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
                {mrcPorGrupoPrincipal.map(([grupo, data]) => {
                  const pctGrupo = totalMRC > 0 ? ((data.total / totalMRC) * 100).toFixed(1) : '0';
                  const pctAvance = data.total > 0 ? Math.round((data.validado / data.total) * 100) : 0;
                  return (
                    <div
                      key={grupo}
                      className="p-3 bg-white rounded-md border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900 truncate">{grupo}</span>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-xs text-slate-900 tabular-nums">
                            {formatMRC(data.total)}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {pctGrupo}% del total
                          </span>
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
                          />
                          <div
                            className="h-full bg-slate-200"
                            style={{ width: `${100 - pctAvance}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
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
                {topRankingMRC.map(([label, amount], index) => {
                  const pctBar = maxRankingMRC > 0 ? Math.round((amount / maxRankingMRC) * 100) : 0;
                  return (
                    <div
                      key={label}
                      className="space-y-1.5 p-2.5 bg-white rounded-md border border-slate-200/70"
                    >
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
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
