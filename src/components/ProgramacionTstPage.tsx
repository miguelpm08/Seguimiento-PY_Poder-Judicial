'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  ProgramacionTstItem,
  EstadoTst,
  ESTADOS_TST,
  esFueraDeHorarioTst,
} from '@/types/programacionTst';
import { SedeItem } from '@/types/sede';
import { ProyectoItem } from '@/types/proyecto';
import {
  CalendarClock,
  CalendarDays,
  List,
  Plus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Sun,
  User,
  StickyNote,
  X,
  Save,
  Trash2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

interface ProgramacionTstPageProps {
  items: ProgramacionTstItem[];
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
    sedeId?: string;
    circuito?: string;
    sedeNombre?: string;
    titulo: string;
    especialista?: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    estado: EstadoTst;
    notas?: string;
  }) => Promise<void>;
  onUpdate: (
    id: string,
    fields: Partial<{
      proyectoId: string;
      sedeId: string;
      circuito: string;
      sedeNombre: string;
      titulo: string;
      especialista: string;
      fecha: string;
      horaInicio: string;
      horaFin: string;
      estado: EstadoTst;
      notas: string;
    }>
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const ESTADO_STYLE: Record<EstadoTst, { badge: string; border: string; dot: string }> = {
  Programada: {
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    border: 'border-l-blue-500',
    dot: 'bg-blue-500',
  },
  'En curso': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    border: 'border-l-amber-500',
    dot: 'bg-amber-500',
  },
  Completada: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    border: 'border-l-emerald-500',
    dot: 'bg-emerald-500',
  },
  Reprogramada: {
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    border: 'border-l-purple-500',
    dot: 'bg-purple-500',
  },
  Cancelada: {
    badge: 'bg-slate-100 text-slate-600 border-slate-300',
    border: 'border-l-slate-400',
    dot: 'bg-slate-400',
  },
};

const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MESES_CORTOS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function toISODateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISODateLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getMondayOfWeek(base: Date): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const day = d.getDay(); // 0=Dom, 1=Lun, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function formatFechaCorta(iso: string): string {
  if (!iso) return '—';
  const d = parseISODateLocal(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dia = String(d.getDate()).padStart(2, '0');
  return `${dia} ${MESES_CORTOS[d.getMonth()]} ${d.getFullYear()}`;
}

export default function ProgramacionTstPage({
  items,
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
}: ProgramacionTstPageProps) {
  const [viewMode, setViewMode] = useState<'semana' | 'lista'>('semana');
  const [weekStart, setWeekStart] = useState<Date>(() => getMondayOfWeek(new Date()));

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<string>('ALL');
  const [horarioFilter, setHorarioFilter] = useState<'ALL' | 'LABORAL' | 'FUERA'>('ALL');
  const [especialistaFilter, setEspecialistaFilter] = useState<string>('ALL');

  // Estado del modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProgramacionTstItem | null>(null);
  const [proyectoId, setProyectoId] = useState('');
  const [titulo, setTitulo] = useState('');
  const [especialista, setEspecialista] = useState('');
  const [fecha, setFecha] = useState(() => toISODateLocal(new Date()));
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFin, setHoraFin] = useState('10:00');
  const [estado, setEstado] = useState<EstadoTst>('Programada');
  const [sedeId, setSedeId] = useState('');
  const [sedeSearch, setSedeSearch] = useState('');
  const [notas, setNotas] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState('');

  const todayIso = useMemo(() => toISODateLocal(new Date()), []);

  // Bloquear scroll del body mientras el modal esté abierto
  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen]);

  const proyectosActivos = useMemo(() => proyectos.filter((p) => p.activo), [proyectos]);
  const proyectoMap = useMemo(() => new Map(proyectos.map((p) => [p.id, p])), [proyectos]);

  const especialistasUnicos = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      if (it.especialista?.trim()) set.add(it.especialista.trim());
    });
    return Array.from(set).sort(new Intl.Collator('es').compare);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (estadoFilter !== 'ALL' && item.estado !== estadoFilter) return false;
      const fuera = esFueraDeHorarioTst(item.horaInicio, item.horaFin);
      if (horarioFilter === 'LABORAL' && fuera) return false;
      if (horarioFilter === 'FUERA' && !fuera) return false;
      if (
        especialistaFilter !== 'ALL' &&
        (item.especialista?.trim() || '') !== especialistaFilter
      ) {
        return false;
      }
      if (q) {
        const hay = [
          item.titulo,
          item.especialista || '',
          item.circuito || '',
          item.sedeNombre || '',
          item.notas || '',
          proyectoMap.get(item.proyectoId)?.nombre || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, estadoFilter, horarioFilter, especialistaFilter, searchTerm, proyectoMap]);

  // Días de la semana actual (Lunes a Domingo)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i);
      const iso = toISODateLocal(date);
      return {
        index: i,
        date,
        iso,
        labelDia: DIAS_SEMANA[i],
        numero: date.getDate(),
        mes: MESES_CORTOS[date.getMonth()],
        isToday: iso === todayIso,
        isWeekend: i >= 5,
      };
    });
  }, [weekStart, todayIso]);

  const weekLabel = useMemo(() => {
    const first = weekDays[0];
    const last = weekDays[6];
    const sameMonth = first.date.getMonth() === last.date.getMonth();
    const sameYear = first.date.getFullYear() === last.date.getFullYear();
    if (sameMonth) {
      return `${first.numero} – ${last.numero} ${last.mes} ${last.date.getFullYear()}`;
    }
    if (sameYear) {
      return `${first.numero} ${first.mes} – ${last.numero} ${last.mes} ${last.date.getFullYear()}`;
    }
    return `${first.numero} ${first.mes} ${first.date.getFullYear()} – ${last.numero} ${last.mes} ${last.date.getFullYear()}`;
  }, [weekDays]);

  const itemsByDay = useMemo(() => {
    const map = new Map<string, ProgramacionTstItem[]>();
    weekDays.forEach((d) => map.set(d.iso, []));
    filteredItems.forEach((item) => {
      const bucket = map.get(item.fecha);
      if (bucket) bucket.push(item);
    });
    map.forEach((list) => {
      list.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
    });
    return map;
  }, [filteredItems, weekDays]);

  const totalFueraHorario = useMemo(
    () => filteredItems.filter((i) => esFueraDeHorarioTst(i.horaInicio, i.horaFin)).length,
    [filteredItems]
  );

  // Circuitos disponibles para vincular en el modal
  const sedesParaModal = useMemo(() => {
    const targetProyecto = proyectoId || activeProyecto?.id || '';
    const base = targetProyecto ? sedes.filter((s) => s.proyectoId === targetProyecto) : sedes;
    const q = sedeSearch.trim().toLowerCase();
    if (!q) return base.slice(0, 150);
    return base
      .filter((s) => `${s.circuito || ''} ${s.title || ''}`.toLowerCase().includes(q))
      .slice(0, 150);
  }, [sedes, proyectoId, activeProyecto, sedeSearch]);

  const openCreateModal = (defaultDate?: string) => {
    const defaultProj = activeProyecto?.id || proyectosActivos[0]?.id || '';
    setEditingItem(null);
    setProyectoId(defaultProj);
    setTitulo('');
    setEspecialista(especialistasUnicos[0] || '');
    setFecha(defaultDate || todayIso);
    setHoraInicio('09:00');
    setHoraFin('10:00');
    setEstado('Programada');
    setSedeId('');
    setSedeSearch('');
    setNotas('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item: ProgramacionTstItem) => {
    setEditingItem(item);
    setProyectoId(item.proyectoId);
    setTitulo(item.titulo);
    setEspecialista(item.especialista || '');
    setFecha(item.fecha);
    setHoraInicio(item.horaInicio);
    setHoraFin(item.horaFin);
    setEstado(item.estado);
    setSedeId(item.sedeId || '');
    setSedeSearch('');
    setNotas(item.notas || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setFormError('');

    const targetProyecto = proyectoId || activeProyecto?.id || '';
    if (!targetProyecto) {
      setFormError('Selecciona un proyecto para la actividad.');
      return;
    }
    if (!titulo.trim()) {
      setFormError('El título de la actividad es obligatorio.');
      return;
    }
    if (!fecha) {
      setFormError('La fecha es obligatoria.');
      return;
    }
    if (!horaInicio || !horaFin) {
      setFormError('Indica hora de inicio y hora de fin.');
      return;
    }

    const linkedSede = sedes.find((s) => s.id === sedeId);

    setIsSaving(true);
    try {
      const payload = {
        proyectoId: targetProyecto,
        sedeId: linkedSede?.id || '',
        circuito: linkedSede?.circuito || '',
        sedeNombre: linkedSede?.title || '',
        titulo: titulo.trim(),
        especialista: especialista.trim(),
        fecha,
        horaInicio,
        horaFin,
        estado,
        notas,
      };

      if (editingItem) {
        await onUpdate(editingItem.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar la programación.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem || !canDelete) return;
    if (!window.confirm(`¿Eliminar la actividad "${editingItem.titulo}"?`)) return;
    setIsDeleting(true);
    try {
      await onDelete(editingItem.id);
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo eliminar la programación.');
    } finally {
      setIsDeleting(false);
    }
  };

  const modalFueraDeHorario = esFueraDeHorarioTst(horaInicio, horaFin);

  return (
    <div className="space-y-3">
      {/* Cabecera compacta */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-red-600 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900">Programación TST</h3>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-600">
            <Sun className="w-3 h-3 text-amber-500" />
            Horario base: 09:00 – 18:00
          </span>
          {totalFueraHorario > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
              <Moon className="w-3 h-3 text-amber-600" />
              {totalFueraHorario} fuera de horario
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Selector de vista */}
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('semana')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'semana'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Agenda Semanal</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('lista')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'lista'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Lista</span>
            </button>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Programar actividad</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra de filtros compacta */}
      <div className="bg-white border border-slate-200 rounded-md p-2.5 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar actividad, circuito, notas..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-red-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />

          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-slate-700 font-medium focus:border-red-500 outline-none cursor-pointer"
          >
            <option value="ALL">Estado: Todos</option>
            {ESTADOS_TST.map((est) => (
              <option key={est} value={est}>
                {est}
              </option>
            ))}
          </select>

          <select
            value={horarioFilter}
            onChange={(e) => setHorarioFilter(e.target.value as 'ALL' | 'LABORAL' | 'FUERA')}
            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-slate-700 font-medium focus:border-red-500 outline-none cursor-pointer"
          >
            <option value="ALL">Horario: Todos</option>
            <option value="LABORAL">Laboral (09:00–18:00)</option>
            <option value="FUERA">Fuera de horario</option>
          </select>

          {especialistasUnicos.length > 0 && (
            <select
              value={especialistaFilter}
              onChange={(e) => setEspecialistaFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-slate-700 font-medium focus:border-red-500 outline-none cursor-pointer"
            >
              <option value="ALL">Especialista: Todos</option>
              {especialistasUnicos.map((esp) => (
                <option key={esp} value={esp}>
                  {esp}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="ml-auto text-[11px] font-semibold text-slate-500">
          {filteredItems.length} {filteredItems.length === 1 ? 'actividad' : 'actividades'}
        </div>
      </div>

      {/* Estado de error */}
      {error ? (
        <div className="bg-white border border-amber-200 rounded-md p-5 text-center space-y-2.5">
          <AlertTriangle className="w-7 h-7 text-amber-500 mx-auto" />
          <h4 className="text-sm font-bold text-slate-900">
            No se pudo cargar la Programación TST
          </h4>
          <p className="text-xs text-slate-600 max-w-md mx-auto">{error}</p>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">
            Si aún no ejecutaste el script SQL{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-800 font-mono">
              supabase/011_programacion_tst.sql
            </code>{' '}
            en Supabase, ejecútalo y luego pulsa Reintentar.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : isLoading && items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 flex items-center justify-center gap-2.5 text-xs text-slate-500">
          <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
          <span>Cargando programación del especialista TST...</span>
        </div>
      ) : viewMode === 'semana' ? (
        /* VISTA AGENDA SEMANAL */
        <div className="space-y-2.5">
          {/* Controles de semana */}
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-md px-3 py-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWeekStart((d) => addDays(d, -7))}
                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                title="Semana anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
                className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => setWeekStart((d) => addDays(d, 7))}
                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                title="Semana siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="ml-2 text-xs font-bold text-slate-800 capitalize">{weekLabel}</span>
            </div>

            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Haz clic en una actividad para ver o editar las notas del especialista
            </span>
          </div>

          {/* Grilla de 7 días */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {weekDays.map((day) => {
              const dayItems = itemsByDay.get(day.iso) || [];
              return (
                <div
                  key={day.iso}
                  className={`flex flex-col rounded-md border min-h-[340px] overflow-hidden ${
                    day.isToday
                      ? 'bg-slate-100/90 border-red-300 ring-1 ring-red-200/70'
                      : day.isWeekend
                      ? 'bg-slate-100/70 border-slate-200'
                      : 'bg-slate-100/80 border-slate-200'
                  }`}
                >
                  {/* Encabezado del día */}
                  <div
                    className={`px-2.5 py-2 border-b flex items-center justify-between ${
                      day.isToday
                        ? 'bg-red-50/90 border-red-200'
                        : 'bg-slate-200/75 border-slate-300/70'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wide ${
                          day.isToday ? 'text-red-700' : 'text-slate-700'
                        }`}
                      >
                        {day.labelDia}
                      </span>
                      <span
                        className={`text-xs font-extrabold px-1.5 py-0.5 rounded-sm ${
                          day.isToday
                            ? 'bg-red-600 text-white'
                            : 'text-slate-800'
                        }`}
                      >
                        {day.numero}
                      </span>
                      {dayItems.length > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
                          {dayItems.length}
                        </span>
                      )}
                    </div>

                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openCreateModal(day.iso)}
                        className="p-1 rounded-sm text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-colors cursor-pointer"
                        title={`Programar el ${formatFechaCorta(day.iso)}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Lista de tarjetas del día */}
                  <div className="p-2 space-y-2 flex-1">
                    {dayItems.length === 0 ? (
                      <div className="h-full flex items-center justify-center py-8 text-[11px] text-slate-400">
                        Sin actividades
                      </div>
                    ) : (
                      dayItems.map((item) => {
                        const fuera = esFueraDeHorarioTst(item.horaInicio, item.horaFin);
                        const style = ESTADO_STYLE[item.estado] || ESTADO_STYLE.Programada;
                        const projNombre = proyectoMap.get(item.proyectoId)?.nombre;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openEditModal(item)}
                            className={`w-full text-left bg-white hover:bg-slate-50/80 border border-slate-200 border-l-3 ${style.border} rounded-md p-2.5 shadow-2xs transition-colors space-y-1.5 cursor-pointer`}
                          >
                            {/* Horario + indicador fuera de horario */}
                            <div className="flex items-center justify-between gap-1 flex-wrap">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold font-mono text-slate-800">
                                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                {item.horaInicio}–{item.horaFin}
                              </span>
                              {fuera && (
                                <span
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-bold uppercase tracking-tight"
                                  title="Fuera del horario laboral (09:00 – 18:00)"
                                >
                                  <Moon className="w-2.5 h-2.5" />
                                  Extra
                                </span>
                              )}
                            </div>

                            {/* Título */}
                            <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                              {item.titulo}
                            </p>

                            {/* Estado + Proyecto (si está en Todos) */}
                            <div className="flex items-center gap-1 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border text-[10px] font-semibold ${style.badge}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                                {item.estado}
                              </span>
                              {!activeProyecto && projNombre && (
                                <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-medium truncate max-w-full">
                                  {projNombre}
                                </span>
                              )}
                            </div>

                            {/* Circuito y Especialista */}
                            {(item.circuito || item.especialista) && (
                              <div className="text-[10px] text-slate-500 space-y-0.5 pt-0.5">
                                {item.circuito && (
                                  <p className="font-mono font-semibold text-slate-700 truncate">
                                    {item.circuito}
                                  </p>
                                )}
                                {item.especialista && (
                                  <p className="flex items-center gap-1 truncate">
                                    <User className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                                    <span className="truncate">{item.especialista}</span>
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Vista previa de notas */}
                            {item.notas?.trim() && (
                              <div className="pt-1 border-t border-slate-100 flex items-start gap-1 text-[10px] text-slate-600">
                                <StickyNote className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                                <p className="line-clamp-2 whitespace-pre-line leading-tight">
                                  {item.notas}
                                </p>
                              </div>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* VISTA LISTA */
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          {filteredItems.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">
                No hay actividades TST que coincidan con los filtros.
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Programar primera actividad</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Fecha</th>
                    <th className="py-2.5 px-3">Horario</th>
                    <th className="py-2.5 px-3">Actividad</th>
                    <th className="py-2.5 px-3">Especialista</th>
                    <th className="py-2.5 px-3">Circuito / Proyecto</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3">Notas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => {
                    const fuera = esFueraDeHorarioTst(item.horaInicio, item.horaFin);
                    const style = ESTADO_STYLE[item.estado] || ESTADO_STYLE.Programada;
                    const projNombre = proyectoMap.get(item.proyectoId)?.nombre || '—';
                    return (
                      <tr
                        key={item.id}
                        onClick={() => openEditModal(item)}
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                          {formatFechaCorta(item.fecha)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-semibold text-slate-800">
                              {item.horaInicio} – {item.horaFin}
                            </span>
                            {fuera && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
                                <Moon className="w-2.5 h-2.5" />
                                Fuera de horario
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 max-w-xs">
                          <p className="truncate">{item.titulo}</p>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {item.especialista || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {item.circuito ? (
                            <div>
                              <span className="font-mono font-semibold text-slate-800">
                                {item.circuito}
                              </span>
                              {!activeProyecto && (
                                <span className="block text-[10px] text-slate-400">
                                  {projNombre}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-500">{projNombre}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10px] font-semibold ${style.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                            {item.estado}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 max-w-sm">
                          <p className="line-clamp-2 whitespace-pre-line">
                            {item.notas?.trim() || '—'}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL DE CREACIÓN / EDICIÓN (40% datos a la izquierda / 60% notas simples a la derecha) */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 cursor-pointer overscroll-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-md w-full max-w-5xl max-h-[90vh] flex flex-col shadow-lg overflow-hidden text-xs cursor-default [contain:layout_paint]"
          >
            {/* Header fijo */}
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <CalendarClock className="w-4 h-4 text-red-600 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {editingItem ? 'Detalle de Programación TST' : 'Nueva Programación TST'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Horario base 09:00–18:00 • Admite ventanas antes o después del horario laboral
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cuerpo dividido 40% / 60% */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              {formError && (
                <div className="mx-5 mt-3 p-2.5 rounded-md bg-red-50 border border-red-200 text-red-700 font-medium shrink-0">
                  {formError}
                </div>
              )}

              <div className="flex-1 min-h-0 flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
                {/* Columna izquierda (40%): Datos de programación */}
                <div className="w-full lg:w-[40%] p-5 space-y-3.5 overflow-y-auto overscroll-contain">
                  {!activeProyecto && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Proyecto *</label>
                      <select
                        value={proyectoId}
                        onChange={(e) => {
                          setProyectoId(e.target.value);
                          setSedeId('');
                        }}
                        disabled={!canEdit}
                        required
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-50"
                      >
                        <option value="">Seleccionar proyecto...</option>
                        {proyectosActivos.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Actividad / Configuración *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!canEdit}
                      value={titulo}
                      onChange={(e) => setTitulo(e.target.value)}
                      placeholder="Ej. Configuración de BGP y pruebas de failover"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Especialista TST</label>
                    <input
                      type="text"
                      list="tst-especialistas-list"
                      disabled={!canEdit}
                      value={especialista}
                      onChange={(e) => setEspecialista(e.target.value)}
                      placeholder="Nombre del especialista en configuraciones"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-50"
                    />
                    <datalist id="tst-especialistas-list">
                      {especialistasUnicos.map((esp) => (
                        <option key={esp} value={esp} />
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fecha *</label>
                      <input
                        type="date"
                        required
                        disabled={!canEdit}
                        value={fecha}
                        onChange={(e) => setFecha(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Estado</label>
                      <select
                        value={estado}
                        disabled={!canEdit}
                        onChange={(e) => setEstado(e.target.value as EstadoTst)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-50"
                      >
                        {ESTADOS_TST.map((est) => (
                          <option key={est} value={est}>
                            {est}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Horas + indicador de horario laboral vs fuera de horario */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Hora inicio *</label>
                        <input
                          type="time"
                          required
                          disabled={!canEdit}
                          value={horaInicio}
                          onChange={(e) => setHoraInicio(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-mono focus:border-red-600 outline-none disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Hora fin *</label>
                        <input
                          type="time"
                          required
                          disabled={!canEdit}
                          value={horaFin}
                          onChange={(e) => setHoraFin(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-mono focus:border-red-600 outline-none disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    {modalFueraDeHorario ? (
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                        <Moon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Fuera de horario laboral (antes de 09:00 o después de 18:00)</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                        <Sun className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Dentro del horario laboral (09:00 – 18:00)</span>
                      </div>
                    )}
                  </div>

                  {/* Circuito vinculado (opcional) */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-700">
                      Circuito vinculado (opcional)
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={sedeSearch}
                      onChange={(e) => setSedeSearch(e.target.value)}
                      placeholder="Filtrar circuito o sede..."
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:bg-white focus:border-red-600 outline-none disabled:bg-slate-50"
                    />
                    <select
                      value={sedeId}
                      disabled={!canEdit}
                      onChange={(e) => setSedeId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-50"
                    >
                      <option value="">Actividad general (sin circuito específico)</option>
                      {sedesParaModal.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.circuito ? `${s.circuito} — ${s.title}` : s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Columna derecha (60%): Notas simples en texto libre */}
                <div className="w-full lg:w-[60%] p-5 flex flex-col min-h-[260px] bg-slate-50/40">
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="tst-notas-textarea"
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-700"
                    >
                      Notas / Instrucciones para el especialista
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Qué configurar, IPs, VLANs, accesos, contactos...
                    </span>
                  </div>
                  <textarea
                    id="tst-notas-textarea"
                    disabled={!canEdit}
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="Escribe libremente las indicaciones para el especialista TST..."
                    className="flex-1 w-full min-h-[240px] p-3.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 leading-relaxed resize-none focus:border-red-600 outline-none overscroll-contain disabled:bg-slate-50"
                  />
                </div>
              </div>

              {/* Footer fijo */}
              <div className="px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
                <div>
                  {editingItem && canDelete && (
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting || isSaving}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-red-600 hover:bg-red-50 font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isDeleting ? 'Eliminando...' : 'Eliminar'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    disabled={isSaving || isDeleting}
                    className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cerrar
                  </button>
                  {canEdit && (
                    <button
                      type="submit"
                      disabled={isSaving || isDeleting}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {isSaving
                          ? 'Guardando...'
                          : editingItem
                          ? 'Guardar Cambios'
                          : 'Programar'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
