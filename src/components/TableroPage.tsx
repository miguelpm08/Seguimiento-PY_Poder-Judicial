'use client';

import React, { useState, useMemo, useDeferredValue, useEffect } from 'react';
import {
  ESTADOS_TAREA,
  EstadoTarea,
  NotaTarea,
  PRIORIDADES_TAREA,
  PrioridadTarea,
  SubtareaItem,
  TareaItem,
  UsuarioAsignable,
  notasToPlainText,
  parseNotasTarea,
  parseSubtareasTarea,
  parseTareaData,
  serializeTareaData,
} from '@/types/tarea';
import { SedeItem } from '@/types/sede';
import { ProyectoItem } from '@/types/proyecto';
import {
  Kanban,
  List,
  GanttChart,
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  Save,
  Trash2,
  X,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Send,
  MessageSquare,
  Pencil,
  Check,
  CheckSquare,
  Square,
  ListChecks,
} from 'lucide-react';

type ViewMode = 'tablero' | 'lista' | 'cronograma';
type GanttRange = 'semana' | 'quincena' | 'mes' | 'trimestre';

const GANTT_RANGE_DAYS: Record<GanttRange, { label: string; days: number }> = {
  semana: { label: 'Semana', days: 7 },
  quincena: { label: '15 días', days: 15 },
  mes: { label: 'Mes', days: 30 },
  trimestre: { label: 'Trimestre', days: 90 },
};

interface TableroPageProps {
  tareas: TareaItem[];
  isLoading: boolean;
  error: string | null;
  sedes: SedeItem[];
  proyectos: ProyectoItem[];
  activeProyecto: ProyectoItem | null;
  usuarios: UsuarioAsignable[];
  currentUsername: string;
  currentUserNombre: string;
  canEdit: boolean;
  canDelete: boolean;
  onRetry: () => void;
  onCreate: (fields: {
    proyectoId: string;
    sedeId?: string;
    circuito?: string;
    sedeNombre?: string;
    titulo: string;
    descripcion?: string;
    estado: EstadoTarea;
    prioridad: PrioridadTarea;
    porcentajeAvance: number;
    responsableUsuario?: string;
    responsableNombre?: string;
    fechaInicio?: string;
    fechaFin?: string;
    area?: string;
  }) => Promise<void>;
  onUpdate: (
    id: string,
    fields: Partial<{
      sedeId: string;
      circuito: string;
      sedeNombre: string;
      titulo: string;
      descripcion: string;
      estado: EstadoTarea;
      prioridad: PrioridadTarea;
      porcentajeAvance: number;
      responsableUsuario: string;
      responsableNombre: string;
      fechaInicio: string;
      fechaFin: string;
      area: string;
    }>
  ) => Promise<void>;
  onNotaAccion: (
    id: string,
    notaAccion:
      | { tipo: 'add'; texto: string }
      | { tipo: 'edit'; notaId: string; texto: string }
      | { tipo: 'delete'; notaId: string }
  ) => Promise<TareaItem>;
  onSubtareaAccion: (
    id: string,
    subtareaAccion:
      | { tipo: 'add'; texto: string }
      | { tipo: 'toggle'; subtareaId: string }
      | { tipo: 'edit'; subtareaId: string; texto: string }
      | { tipo: 'delete'; subtareaId: string }
  ) => Promise<TareaItem>;
  onDelete: (id: string) => Promise<void>;
}

const COL_META: Record<
  EstadoTarea,
  { label: string; headerBg: string; dotColor: string; barBg: string; fillBg: string }
> = {
  Backlog: {
    label: 'Backlog',
    headerBg: 'bg-slate-100 border-slate-200 text-slate-700',
    dotColor: 'bg-slate-400',
    barBg: 'bg-slate-200 border-slate-300 text-slate-800',
    fillBg: 'bg-slate-500',
  },
  'En Progreso': {
    label: 'En Progreso',
    headerBg: 'bg-blue-50 border-blue-200 text-blue-800',
    dotColor: 'bg-blue-500',
    barBg: 'bg-blue-100 border-blue-300 text-blue-900',
    fillBg: 'bg-blue-600',
  },
  Bloqueado: {
    label: 'Bloqueado / Espera',
    headerBg: 'bg-amber-50 border-amber-200 text-amber-800',
    dotColor: 'bg-amber-500',
    barBg: 'bg-amber-100 border-amber-300 text-amber-900',
    fillBg: 'bg-amber-500',
  },
  Completado: {
    label: 'Completado',
    headerBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    dotColor: 'bg-emerald-500',
    barBg: 'bg-emerald-100 border-emerald-300 text-emerald-900',
    fillBg: 'bg-emerald-600',
  },
};

const PRIORIDAD_BADGE: Record<PrioridadTarea, string> = {
  Alta: 'bg-red-50 text-red-700 border-red-200',
  Media: 'bg-amber-50 text-amber-700 border-amber-200',
  Baja: 'bg-slate-100 text-slate-600 border-slate-200',
};

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function diffDays(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function addDays(d: Date, days: number): Date {
  const copy = new Date(d.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
}

export default function TableroPage({
  tareas,
  isLoading,
  error,
  sedes,
  proyectos,
  activeProyecto,
  usuarios,
  currentUsername,
  currentUserNombre,
  canEdit,
  canDelete,
  onRetry,
  onCreate,
  onUpdate,
  onNotaAccion,
  onSubtareaAccion,
  onDelete,
}: TableroPageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('tablero');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterResponsable, setFilterResponsable] = useState('Todos');
  const [filterPrioridad, setFilterPrioridad] = useState('Todas');
  const [filterEstado, setFilterEstado] = useState('Todos');
  const [onlyMine, setOnlyMine] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<EstadoTarea | null>(null);
  const [ganttRange, setGanttRange] = useState<GanttRange>('quincena');
  const [ganttOffsetDays, setGanttOffsetDays] = useState<number>(0);

  // Modal de tarea
  const [modalOpen, setModalOpen] = useState(false);
  const [modalRightTab, setModalRightTab] = useState<'notas' | 'subtareas'>('notas');
  const [editingTarea, setEditingTarea] = useState<TareaItem | null>(null);
  const [proyectoId, setProyectoId] = useState('');
  const [titulo, setTitulo] = useState('');
  const [notas, setNotas] = useState<NotaTarea[]>([]);
  const [nuevaNota, setNuevaNota] = useState('');
  const [isAddingNota, setIsAddingNota] = useState(false);
  const [editingNotaId, setEditingNotaId] = useState<string | null>(null);
  const [editingNotaText, setEditingNotaText] = useState('');
  const [subtareas, setSubtareas] = useState<SubtareaItem[]>([]);
  const [nuevaSubtarea, setNuevaSubtarea] = useState('');
  const [isAddingSubtarea, setIsAddingSubtarea] = useState(false);
  const [editingSubtareaId, setEditingSubtareaId] = useState<string | null>(null);
  const [editingSubtareaText, setEditingSubtareaText] = useState('');
  const [estado, setEstado] = useState<EstadoTarea>('Backlog');
  const [prioridad, setPrioridad] = useState<PrioridadTarea>('Media');
  const [porcentajeAvance, setPorcentajeAvance] = useState<number>(0);
  const [responsableUsuario, setResponsableUsuario] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [area, setArea] = useState('');
  const [sedeId, setSedeId] = useState('');
  const [sedeSearch, setSedeSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Seguimiento de comentarios leídos por usuario (localStorage) para contador de no leídos en tarjetas
  const seenStorageKey = `on_tareas_notas_seen_v1_${currentUsername || 'anon'}`;
  const baseStorageKey = `on_tareas_notas_base_v1_${currentUsername || 'anon'}`;

  const [seenBaseline] = useState<string>(() => {
    if (typeof window === 'undefined') return new Date().toISOString();
    const existing = localStorage.getItem(baseStorageKey);
    if (existing) return existing;
    const now = new Date().toISOString();
    localStorage.setItem(baseStorageKey, now);
    return now;
  });

  const [seenMap, setSeenMap] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(seenStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignorar si el almacenamiento estuviera corrupto
    }
    return {};
  });

  const markTareaSeen = (tareaId: string) => {
    const now = new Date().toISOString();
    setSeenMap((prev) => {
      const next = { ...prev, [tareaId]: now };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(seenStorageKey, JSON.stringify(next));
        } catch {
          // Ignorar cuota de almacenamiento
        }
      }
      return next;
    });
  };

  const getUnreadNotasCount = (t: TareaItem): number => {
    const taskNotas = parseNotasTarea(t.descripcion, 'Usuario', t.updatedAt || t.createdAt);
    if (taskNotas.length === 0) return 0;
    const cutoff = seenMap[t.id] || seenBaseline;
    return taskNotas.filter((n) => {
      if (n.usuario && n.usuario === currentUsername) return false;
      return Boolean(n.fecha && n.fecha > cutoff);
    }).length;
  };

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [modalOpen]);

  const deferredSearch = useDeferredValue(searchTerm);
  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const proyectoById = useMemo(
    () => new Map(proyectos.map((p) => [p.id, p])),
    [proyectos]
  );

  const filtered = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    return tareas.filter((t) => {
      const matchSearch =
        !term ||
        [
          t.titulo,
          notasToPlainText(t.descripcion),
          t.circuito,
          t.sedeNombre,
          t.responsableNombre,
          t.responsableUsuario,
          t.area,
          proyectoById.get(t.proyectoId)?.nombre,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term);

      const matchMine = !onlyMine || t.responsableUsuario === currentUsername;
      const matchResp =
        filterResponsable === 'Todos'
          ? true
          : filterResponsable === '__sin__'
          ? !t.responsableUsuario
          : t.responsableUsuario === filterResponsable;
      const matchPrio = filterPrioridad === 'Todas' || t.prioridad === filterPrioridad;
      const matchEst = filterEstado === 'Todos' || t.estado === filterEstado;

      return matchSearch && matchMine && matchResp && matchPrio && matchEst;
    });
  }, [
    tareas,
    deferredSearch,
    onlyMine,
    currentUsername,
    filterResponsable,
    filterPrioridad,
    filterEstado,
    proyectoById,
  ]);

  const sedesParaModal = useMemo(() => {
    const byProy = proyectoId ? sedes.filter((s) => s.proyectoId === proyectoId) : sedes;
    const term = sedeSearch.trim().toLowerCase();
    const list = term
      ? byProy.filter((s) =>
          [s.circuito, s.title, s.departamento].filter(Boolean).join(' ').toLowerCase().includes(term)
        )
      : byProy;
    return list.slice(0, 100);
  }, [sedes, proyectoId, sedeSearch]);

  const openNewModal = (defaultEstado: EstadoTarea = 'Backlog') => {
    const activos = proyectos.filter((p) => p.activo);
    setEditingTarea(null);
    setModalRightTab('notas');
    setProyectoId(activeProyecto?.id || activos[0]?.id || '');
    setTitulo('');
    setNotas([]);
    setNuevaNota('');
    setEditingNotaId(null);
    setEditingNotaText('');
    setSubtareas([]);
    setNuevaSubtarea('');
    setEditingSubtareaId(null);
    setEditingSubtareaText('');
    setEstado(defaultEstado);
    setPrioridad('Media');
    setPorcentajeAvance(defaultEstado === 'Completado' ? 100 : 0);
    setResponsableUsuario('');
    setFechaInicio(todayISO);
    setFechaFin('');
    setArea('');
    setSedeId('');
    setSedeSearch('');
    setModalOpen(true);
  };

  const openEditModal = (t: TareaItem) => {
    const autorFallback =
      usuarios.find((u) => u.usuario === (t.updatedBy || t.creadoPor))?.nombre ||
      t.updatedBy ||
      t.creadoPor ||
      'Usuario';
    const parsedData = parseTareaData(t.descripcion, autorFallback, t.updatedAt || t.createdAt);
    markTareaSeen(t.id);
    setEditingTarea(t);
    setModalRightTab('notas');
    setProyectoId(t.proyectoId);
    setTitulo(t.titulo);
    setNotas(parsedData.notas);
    setNuevaNota('');
    setEditingNotaId(null);
    setEditingNotaText('');
    setSubtareas(parsedData.subtareas);
    setNuevaSubtarea('');
    setEditingSubtareaId(null);
    setEditingSubtareaText('');
    setEstado(t.estado);
    setPrioridad(t.prioridad);
    setPorcentajeAvance(t.porcentajeAvance);
    setResponsableUsuario(t.responsableUsuario || '');
    setFechaInicio(t.fechaInicio || '');
    setFechaFin(t.fechaFin || '');
    setArea(t.area || '');
    setSedeId(t.sedeId || '');
    setSedeSearch('');
    setModalOpen(true);
  };

  const buildNota = (texto: string): NotaTarea => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    autor: currentUserNombre || currentUsername,
    usuario: currentUsername,
    fecha: new Date().toISOString(),
    texto: texto.trim(),
  });

  const buildSubtarea = (texto: string): SubtareaItem => ({
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    texto: texto.trim(),
    completada: false,
    creadoPor: currentUsername,
    fecha: new Date().toISOString(),
  });

  // Notas y subtareas en vivo: si la tarea ya existe, refleja siempre la versión más reciente (Realtime)
  // Las notas se muestran siempre de más nueva a más antigua.
  const { notasVisibles, subtareasVisibles } = useMemo(() => {
    const sortNewestFirst = (list: NotaTarea[]) =>
      [...list].sort((a, b) => {
        const ta = new Date(a.fecha).getTime();
        const tb = new Date(b.fecha).getTime();
        if (!Number.isNaN(ta) && !Number.isNaN(tb) && tb !== ta) return tb - ta;
        return (b.fecha || '').localeCompare(a.fecha || '');
      });
    if (!editingTarea) {
      return { notasVisibles: sortNewestFirst(notas), subtareasVisibles: subtareas };
    }
    const latest = tareas.find((t) => t.id === editingTarea.id) || editingTarea;
    const autorFallback =
      usuarios.find((u) => u.usuario === (latest.updatedBy || latest.creadoPor))?.nombre ||
      latest.updatedBy ||
      latest.creadoPor ||
      'Usuario';
    const parsed = parseTareaData(
      latest.descripcion,
      autorFallback,
      latest.updatedAt || latest.createdAt
    );
    return { notasVisibles: sortNewestFirst(parsed.notas), subtareasVisibles: parsed.subtareas };
  }, [editingTarea, tareas, notas, subtareas, usuarios]);

  const subtareasCompletadas = useMemo(
    () => subtareasVisibles.filter((s) => s.completada).length,
    [subtareasVisibles]
  );

  const subtareasPct =
    subtareasVisibles.length > 0
      ? Math.round((subtareasCompletadas / subtareasVisibles.length) * 100)
      : 0;

  const handleAddSubtarea = async () => {
    const texto = nuevaSubtarea.trim();
    if (!texto || !canEdit) return;
    setNuevaSubtarea('');

    if (editingTarea) {
      setIsAddingSubtarea(true);
      try {
        await onSubtareaAccion(editingTarea.id, { tipo: 'add', texto });
      } catch {
        setNuevaSubtarea(texto);
      } finally {
        setIsAddingSubtarea(false);
      }
      return;
    }

    setSubtareas((prev) => [...prev, buildSubtarea(texto)]);
  };

  const handleToggleSubtarea = async (subtareaId: string) => {
    if (!canEdit) return;
    if (editingTarea) {
      await onSubtareaAccion(editingTarea.id, { tipo: 'toggle', subtareaId }).catch(() => null);
      return;
    }
    setSubtareas((prev) =>
      prev.map((s) => (s.id === subtareaId ? { ...s, completada: !s.completada } : s))
    );
  };

  const handleSaveEditedSubtarea = async (subtareaId: string) => {
    const texto = editingSubtareaText.trim();
    if (!texto || !canEdit) return;
    setEditingSubtareaId(null);
    setEditingSubtareaText('');

    if (editingTarea) {
      await onSubtareaAccion(editingTarea.id, { tipo: 'edit', subtareaId, texto }).catch(() => null);
      return;
    }
    setSubtareas((prev) => prev.map((s) => (s.id === subtareaId ? { ...s, texto } : s)));
  };

  const handleDeleteSubtarea = async (subtareaId: string) => {
    if (!canEdit) return;
    if (editingSubtareaId === subtareaId) {
      setEditingSubtareaId(null);
      setEditingSubtareaText('');
    }
    if (editingTarea) {
      await onSubtareaAccion(editingTarea.id, { tipo: 'delete', subtareaId }).catch(() => null);
      return;
    }
    setSubtareas((prev) => prev.filter((s) => s.id !== subtareaId));
  };

  const handleAddNota = async () => {
    const texto = nuevaNota.trim();
    if (!texto || !canEdit) return;
    setNuevaNota('');

    // Si la tarea ya existe, el servidor combina la nota sobre la versión más reciente
    if (editingTarea) {
      setIsAddingNota(true);
      try {
        await onNotaAccion(editingTarea.id, { tipo: 'add', texto });
      } catch {
        setNuevaNota(texto);
      } finally {
        setIsAddingNota(false);
      }
      return;
    }

    setNotas((prev) => [...prev, buildNota(texto)]);
  };

  const handleDeleteNota = async (notaId: string) => {
    if (editingNotaId === notaId) {
      setEditingNotaId(null);
      setEditingNotaText('');
    }
    if (editingTarea) {
      await onNotaAccion(editingTarea.id, { tipo: 'delete', notaId }).catch(() => null);
      return;
    }
    setNotas((prev) => prev.filter((n) => n.id !== notaId));
  };

  const handleSaveEditedNota = async (notaId: string) => {
    const texto = editingNotaText.trim();
    if (!texto) return;
    setEditingNotaId(null);
    setEditingNotaText('');

    if (editingTarea) {
      await onNotaAccion(editingTarea.id, { tipo: 'edit', notaId, texto }).catch(() => null);
      return;
    }
    setNotas((prev) => prev.map((n) => (n.id === notaId ? { ...n, texto } : n)));
  };

  const formatNotaFecha = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;
    if (!editingTarea && !proyectoId) return;

    const userObj = usuarios.find((u) => u.usuario === responsableUsuario);
    const sedeObj = sedeId ? sedes.find((s) => s.id === sedeId) : undefined;

    setIsSaving(true);
    try {
      if (editingTarea) {
        // Guardamos campos sin sobrescribir descripcion (las notas se combinan aparte en servidor)
        await onUpdate(editingTarea.id, {
          titulo: titulo.trim(),
          estado,
          prioridad,
          porcentajeAvance,
          responsableUsuario: responsableUsuario || '',
          responsableNombre: userObj?.nombre || (responsableUsuario || ''),
          fechaInicio: fechaInicio || '',
          fechaFin: fechaFin || '',
          area: area.trim(),
          sedeId: sedeId || '',
          circuito: sedeObj?.circuito || '',
          sedeNombre: sedeObj?.title || '',
        });
        if (nuevaNota.trim()) {
          await onNotaAccion(editingTarea.id, { tipo: 'add', texto: nuevaNota.trim() });
          setNuevaNota('');
        }
        if (nuevaSubtarea.trim()) {
          await onSubtareaAccion(editingTarea.id, { tipo: 'add', texto: nuevaSubtarea.trim() });
          setNuevaSubtarea('');
        }
        markTareaSeen(editingTarea.id);
      } else {
        const finalNotas = nuevaNota.trim() ? [...notas, buildNota(nuevaNota)] : notas;
        const finalSubtareas = nuevaSubtarea.trim()
          ? [...subtareas, buildSubtarea(nuevaSubtarea)]
          : subtareas;
        const serializedDescripcion = serializeTareaData(finalNotas, finalSubtareas);
        await onCreate({
          proyectoId,
          titulo: titulo.trim(),
          descripcion: serializedDescripcion || undefined,
          estado,
          prioridad,
          porcentajeAvance,
          responsableUsuario: responsableUsuario || undefined,
          responsableNombre: userObj?.nombre || undefined,
          fechaInicio: fechaInicio || undefined,
          fechaFin: fechaFin || undefined,
          area: area.trim() || undefined,
          sedeId: sedeId || undefined,
          circuito: sedeObj?.circuito || undefined,
          sedeNombre: sedeObj?.title || undefined,
        });
      }
      setModalOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDropOnColumn = async (targetEstado: EstadoTarea) => {
    setDragOverCol(null);
    if (!draggedId || !canEdit) return;
    const item = tareas.find((t) => t.id === draggedId);
    setDraggedId(null);
    if (!item || item.estado === targetEstado) return;

    const patch: Partial<{ estado: EstadoTarea; porcentajeAvance: number }> = {
      estado: targetEstado,
    };
    if (targetEstado === 'Completado' && item.porcentajeAvance < 100) {
      patch.porcentajeAvance = 100;
    }
    await onUpdate(item.id, patch);
  };

  // Cálculo de la ventana de fechas para la vista Cronograma (100% ancho)
  const ganttData = useMemo(() => {
    const conFechas = filtered
      .filter((t) => t.fechaInicio || t.fechaFin)
      .sort((a, b) => {
        const fa = a.fechaInicio || a.fechaFin || '';
        const fb = b.fechaInicio || b.fechaFin || '';
        return fa.localeCompare(fb);
      });
    const sinFechas = filtered.filter((t) => !t.fechaInicio && !t.fechaFin);

    const today = parseISODate(todayISO);
    const totalDays = GANTT_RANGE_DAYS[ganttRange].days;
    const leadDays = ganttRange === 'semana' ? 1 : ganttRange === 'quincena' ? 2 : ganttRange === 'mes' ? 3 : 5;
    const minDate = addDays(today, ganttOffsetDays - leadDays);
    const maxDate = addDays(minDate, totalDays - 1);

    const days: Date[] = [];
    for (let i = 0; i < totalDays; i++) {
      days.push(addDays(minDate, i));
    }

    // En Trimestre agrupamos las etiquetas por semanas (~13 columnas) para legibilidad perfecta a ancho completo
    const headerColumns: { label: string; sublabel?: string; spanDays: number; isToday?: boolean; isWeekend?: boolean; title: string }[] = [];
    if (ganttRange === 'trimestre') {
      for (let i = 0; i < totalDays; i += 7) {
        const chunkEndIdx = Math.min(i + 6, totalDays - 1);
        const startD = days[i];
        const endD = days[chunkEndIdx];
        const containsToday = today >= startD && today <= endD;
        headerColumns.push({
          label: formatShortDate(startD),
          sublabel: formatShortDate(endD),
          spanDays: chunkEndIdx - i + 1,
          isToday: containsToday,
          title: `${formatShortDate(startD)} – ${formatShortDate(endD)}`,
        });
      }
    } else {
      for (let i = 0; i < totalDays; i++) {
        const d = days[i];
        const isToday = diffDays(today, d) === 0;
        const isWeekend = d.getDay() === 0 || d.getDay() === 6;
        const showLabel =
          ganttRange === 'semana' ||
          ganttRange === 'quincena' ||
          i % 2 === 0 ||
          isToday;
        headerColumns.push({
          label: showLabel
            ? ganttRange === 'semana'
              ? d.toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: 'short' })
              : formatShortDate(d)
            : '',
          spanDays: 1,
          isToday,
          isWeekend,
          title: d.toLocaleDateString('es-PE', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
          }),
        });
      }
    }

    const todayOffset = diffDays(minDate, today);

    return { conFechas, sinFechas, minDate, maxDate, totalDays, headerColumns, todayOffset };
  }, [filtered, todayISO, ganttRange, ganttOffsetDays]);

  const isOverdue = (t: TareaItem) =>
    Boolean(t.fechaFin && t.estado !== 'Completado' && t.fechaFin < todayISO);

  // Semáforo de días calendario restantes según la línea de tiempo planificada (fechaInicio -> fechaFin)
  const getCardTimelineBadge = (t: TareaItem) => {
    if (t.estado === 'Completado') {
      return {
        label: 'Completada',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        cardAccent: 'border-l-3 border-l-emerald-500 border-slate-200',
      };
    }
    if (!t.fechaFin) return null;

    const today = parseISODate(todayISO);
    const end = parseISODate(t.fechaFin);
    const diasRestantes = diffDays(today, end);

    let label: string;
    if (diasRestantes < 0) label = `Vencida (${Math.abs(diasRestantes)}d)`;
    else if (diasRestantes === 0) label = 'Hoy (0d)';
    else if (diasRestantes === 1) label = '1 día';
    else label = `${diasRestantes} días`;

    // Determinar color: verde (sobra tiempo), ámbar (mitad de lo planificado), rojo (próximo a acabar o vencida)
    let level: 'green' | 'amber' | 'red';
    if (diasRestantes <= 0) {
      level = 'red';
    } else if (t.fechaInicio) {
      const start = parseISODate(t.fechaInicio);
      const totalDias = Math.max(1, diffDays(start, end));
      const pctRestante = diasRestantes / totalDias;
      if (pctRestante <= 0.25 || diasRestantes <= 1) level = 'red';
      else if (pctRestante <= 0.55) level = 'amber';
      else level = 'green';
    } else {
      if (diasRestantes <= 2) level = 'red';
      else if (diasRestantes <= 6) level = 'amber';
      else level = 'green';
    }

    if (level === 'red') {
      return {
        label,
        badgeClass: 'bg-red-50 text-red-700 border-red-300',
        cardAccent: 'border-l-3 border-l-red-500 border-red-200',
      };
    }
    if (level === 'amber') {
      return {
        label,
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
        cardAccent: 'border-l-3 border-l-amber-500 border-amber-200',
      };
    }
    return {
      label,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      cardAccent: 'border-l-3 border-l-emerald-500 border-emerald-200/80',
    };
  };

  return (
    <div className="w-full space-y-3">
      {/* Cabecera compacta */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">
            Backlog & Cronograma — {activeProyecto ? activeProyecto.nombre : 'Todos los Proyectos'}
          </h1>
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
            Gestión Ágil de Pendientes
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Selector de Vista */}
          <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('tablero')}
              className={`px-3 py-1 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'tablero'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Tablero</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('lista')}
              className={`px-3 py-1 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'lista'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Lista</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cronograma')}
              className={`px-3 py-1 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'cronograma'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GanttChart className="w-3.5 h-3.5" />
              <span>Cronograma</span>
            </button>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => openNewModal('Backlog')}
              className="px-3.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Tarea</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra única compacta: Buscador + Filtros a la derecha */}
      <div className="bg-white border border-slate-200 rounded-md p-2.5 flex flex-wrap items-center gap-2 text-xs">
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar tarea, circuito..."
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 placeholder-slate-400 focus:border-slate-500 outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyMine((v) => !v)}
          className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            onlyMine
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Mis tareas</span>
        </button>

        <div className="hidden xl:flex items-center gap-1 text-slate-400 pl-1">
          <Filter className="w-3.5 h-3.5" />
        </div>

        <select
          value={filterResponsable}
          onChange={(e) => setFilterResponsable(e.target.value)}
          className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-700 outline-none focus:border-slate-500"
        >
          <option value="Todos">Responsable: Todos</option>
          <option value="__sin__">Sin asignar</option>
          {usuarios.map((u) => (
            <option key={u.usuario} value={u.usuario}>
              {u.nombre}
            </option>
          ))}
        </select>

        <select
          value={filterPrioridad}
          onChange={(e) => setFilterPrioridad(e.target.value)}
          className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-700 outline-none focus:border-slate-500"
        >
          <option value="Todas">Prioridad: Todas</option>
          {PRIORIDADES_TAREA.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={filterEstado}
          onChange={(e) => setFilterEstado(e.target.value)}
          className="py-1.5 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-700 outline-none focus:border-slate-500"
        >
          <option value="Todos">Estado: Todos</option>
          {ESTADOS_TAREA.map((est) => (
            <option key={est} value={est}>
              {COL_META[est].label}
            </option>
          ))}
        </select>

        {(searchTerm ||
          onlyMine ||
          filterResponsable !== 'Todos' ||
          filterPrioridad !== 'Todas' ||
          filterEstado !== 'Todos') && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setOnlyMine(false);
              setFilterResponsable('Todos');
              setFilterPrioridad('Todas');
              setFilterEstado('Todos');
            }}
            className="text-red-600 font-semibold hover:underline ml-1 cursor-pointer"
          >
            Restablecer
          </button>
        )}

        <div className="ml-auto text-slate-500 font-semibold text-xs">
          <span className="text-slate-900 font-bold">{filtered.length}</span> tareas
        </div>
      </div>

      {/* Estados de error / carga */}
      {error ? (
        <div className="bg-white border border-red-200 rounded-md p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">No se pudo cargar el tablero</p>
          <p className="text-xs text-slate-500">{error}</p>
          <p className="text-[11px] text-slate-400">
            Si aún no ejecutaste <code className="font-mono">008_tablero_tareas.sql</code> en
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
          <span>Cargando tablero y cronograma...</span>
        </div>
      ) : viewMode === 'tablero' ? (
        /* ==================== VISTA 1: TABLERO KANBAN ==================== */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {ESTADOS_TAREA.map((col) => {
            const colTasks = filtered.filter((t) => t.estado === col);
            const meta = COL_META[col];
            const isOver = dragOverCol === col;
            return (
              <div
                key={col}
                onDragOver={(e) => {
                  if (!canEdit) return;
                  e.preventDefault();
                  setDragOverCol(col);
                }}
                onDragLeave={() => setDragOverCol((prev) => (prev === col ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnColumn(col);
                }}
                className={`rounded-md border flex flex-col min-h-[420px] transition-colors shadow-xs ${
                  isOver
                    ? 'border-red-500 ring-2 ring-red-200 bg-red-50/40'
                    : 'border-slate-300 bg-slate-200/75'
                }`}
              >
                {/* Cabecera neutra unificada para las 4 columnas */}
                <div className="px-3.5 py-2.5 border-b border-slate-700 bg-[#1e222d] text-white rounded-t-md flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${meta.dotColor}`}></span>
                    <span className="text-xs font-bold uppercase tracking-wider">{meta.label}</span>
                    <span className="px-1.5 py-0.5 rounded-sm bg-slate-700/90 text-slate-100 text-[10px] font-bold">
                      {colTasks.length}
                    </span>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openNewModal(col)}
                      className="p-1 rounded-sm text-slate-300 hover:text-white hover:bg-slate-700/80 cursor-pointer"
                      title={`Agregar tarea en ${meta.label}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Tarjetas */}
                <div className="p-2.5 space-y-2.5 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="py-10 text-center text-[11px] text-slate-500 font-medium">
                      Sin tareas en esta columna
                    </div>
                  ) : (
                    colTasks.map((t) => {
                      const vencida = isOverdue(t);
                      const proy = proyectoById.get(t.proyectoId);
                      const timeline = getCardTimelineBadge(t);
                      const unreadCount = getUnreadNotasCount(t);
                      const cardSubtareas = parseSubtareasTarea(t.descripcion);
                      const cardSubDone = cardSubtareas.filter((s) => s.completada).length;
                      return (
                        <div
                          key={t.id}
                          draggable={canEdit}
                          onDragStart={() => setDraggedId(t.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          onClick={() => openEditModal(t)}
                          className={`relative p-3 rounded-md bg-white border shadow-sm hover:border-slate-400 transition-colors cursor-pointer space-y-2 ${
                            timeline ? timeline.cardAccent : 'border-slate-300/80'
                          } ${draggedId === t.id ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span
                                className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold border ${PRIORIDAD_BADGE[t.prioridad]}`}
                              >
                                {t.prioridad}
                              </span>
                              {!activeProyecto && proy && (
                                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 truncate max-w-[110px]">
                                  {proy.nombre}
                                </span>
                              )}
                              {t.area && (
                                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-slate-50 text-slate-500 border border-slate-200 truncate max-w-[90px]">
                                  {t.area}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {unreadCount > 0 && (
                                <span
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold shadow-xs tabular-nums"
                                  title={`${unreadCount} ${
                                    unreadCount === 1
                                      ? 'comentario nuevo sin leer'
                                      : 'comentarios nuevos sin leer'
                                  }`}
                                >
                                  <MessageSquare className="w-2.5 h-2.5" />
                                  {unreadCount}
                                </span>
                              )}
                              {timeline && (
                                <span
                                  className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold border whitespace-nowrap shrink-0 tabular-nums ${timeline.badgeClass}`}
                                  title="Días calendario pendientes según lo planificado"
                                >
                                  {timeline.label}
                                </span>
                              )}
                            </div>
                          </div>

                          <p className="text-xs font-bold text-slate-900 leading-snug">{t.titulo}</p>

                          {t.circuito && (
                            <p className="text-[10px] font-mono text-slate-500 truncate">
                              Circuito: {t.circuito}
                              {t.sedeNombre ? ` • ${t.sedeNombre}` : ''}
                            </p>
                          )}

                          {/* Barra de % de avance */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                              <span className="inline-flex items-center gap-2">
                                <span>Avance</span>
                                {cardSubtareas.length > 0 && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-sm border text-[9px] font-bold tabular-nums ${
                                      cardSubDone === cardSubtareas.length
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                    }`}
                                    title="Subtareas completadas"
                                  >
                                    <CheckSquare className="w-2.5 h-2.5" />
                                    {cardSubDone}/{cardSubtareas.length}
                                  </span>
                                )}
                              </span>
                              <span className="tabular-nums text-slate-700">
                                {t.porcentajeAvance}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden">
                              <div
                                className={`h-full ${meta.fillBg} transition-all`}
                                style={{ width: `${t.porcentajeAvance}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Pie de tarjeta: Responsable y fechas */}
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px]">
                            <span className="inline-flex items-center gap-1 text-slate-600 font-medium truncate">
                              <span className="w-4 h-4 rounded-sm bg-slate-800 text-white text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                                {(t.responsableNombre || '?').substring(0, 1).toUpperCase()}
                              </span>
                              <span className="truncate">
                                {t.responsableNombre || 'Sin asignar'}
                              </span>
                            </span>

                            {(t.fechaInicio || t.fechaFin) && (
                              <span
                                className={`inline-flex items-center gap-1 font-mono shrink-0 ${
                                  vencida ? 'text-red-600 font-bold' : 'text-slate-400'
                                }`}
                              >
                                {vencida && <AlertCircle className="w-3 h-3" />}
                                {t.fechaFin || t.fechaInicio}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'lista' ? (
        /* ==================== VISTA 2: LISTA BACKLOG ==================== */
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-3 min-w-[240px]">Tarea</th>
                  <th className="py-2.5 px-3 w-36">Estado</th>
                  <th className="py-2.5 px-3 w-24">Prioridad</th>
                  <th className="py-2.5 px-3 w-40">Responsable</th>
                  <th className="py-2.5 px-3 w-28">Inicio</th>
                  <th className="py-2.5 px-3 w-28">Fin</th>
                  <th className="py-2.5 px-3 w-36">Avance</th>
                  <th className="py-2.5 px-3 w-36">Circuito</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No hay tareas registradas con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  filtered.map((t) => {
                    const vencida = isOverdue(t);
                    const meta = COL_META[t.estado];
                    const unreadCount = getUnreadNotasCount(t);
                    const rowSubtareas = parseSubtareasTarea(t.descripcion);
                    const rowSubDone = rowSubtareas.filter((s) => s.completada).length;
                    return (
                      <tr
                        key={t.id}
                        onClick={() => openEditModal(t)}
                        className="hover:bg-red-50/40 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-slate-900">{t.titulo}</p>
                            {unreadCount > 0 && (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold tabular-nums"
                                title={`${unreadCount} comentarios nuevos sin leer`}
                              >
                                <MessageSquare className="w-2.5 h-2.5" />
                                {unreadCount}
                              </span>
                            )}
                            {rowSubtareas.length > 0 && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-semibold tabular-nums">
                                <CheckSquare className="w-2.5 h-2.5" />
                                {rowSubDone}/{rowSubtareas.length}
                              </span>
                            )}
                          </div>
                          {(t.area || notasToPlainText(t.descripcion)) && (
                            <p className="text-[11px] text-slate-500 truncate max-w-[320px]">
                              {[t.area, notasToPlainText(t.descripcion)].filter(Boolean).join(' • ')}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold border ${meta.headerBg}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`}></span>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[10px] font-bold border ${PRIORIDAD_BADGE[t.prioridad]}`}
                          >
                            {t.prioridad}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-medium truncate max-w-[160px]">
                          {t.responsableNombre || <span className="text-slate-400">Sin asignar</span>}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {t.fechaInicio || '—'}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono text-[11px] whitespace-nowrap ${
                            vencida ? 'text-red-600 font-bold' : 'text-slate-600'
                          }`}
                        >
                          {t.fechaFin || '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-slate-100 rounded-sm overflow-hidden">
                              <div
                                className={`h-full ${meta.fillBg}`}
                                style={{ width: `${t.porcentajeAvance}%` }}
                              ></div>
                            </div>
                            <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                              {t.porcentajeAvance}%
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {t.circuito || <span className="text-slate-400">General</span>}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ==================== VISTA 3: CRONOGRAMA (GANTT 100% ANCHO) ==================== */
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-700 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-red-600" />
                  <span>
                    Cronograma ({formatShortDate(ganttData.minDate)} –{' '}
                    {formatShortDate(ganttData.maxDate)})
                  </span>
                </span>
                <div className="inline-flex items-center rounded-sm border border-slate-300 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setGanttOffsetDays((d) => d - GANTT_RANGE_DAYS[ganttRange].days)
                    }
                    className="p-1 hover:bg-slate-100 text-slate-600 cursor-pointer"
                    title="Periodo anterior"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setGanttOffsetDays(0)}
                    className="px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 border-x border-slate-200 cursor-pointer"
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGanttOffsetDays((d) => d + GANTT_RANGE_DAYS[ganttRange].days)
                    }
                    className="p-1 hover:bg-slate-100 text-slate-600 cursor-pointer"
                    title="Siguiente periodo"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="inline-flex rounded-sm border border-slate-300 bg-white p-0.5 text-[11px]">
                {(Object.keys(GANTT_RANGE_DAYS) as GanttRange[]).map((rangeKey) => (
                  <button
                    key={rangeKey}
                    type="button"
                    onClick={() => {
                      setGanttRange(rangeKey);
                      setGanttOffsetDays(0);
                    }}
                    className={`px-2.5 py-0.5 rounded-sm font-semibold cursor-pointer transition-colors ${
                      ganttRange === rangeKey
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {GANTT_RANGE_DAYS[rangeKey].label}
                  </button>
                ))}
              </div>
            </div>

            {ganttData.conFechas.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                Ninguna tarea tiene fecha de inicio o fin asignada todavía. Agrega fechas a tus tareas para visualizarlas en el cronograma.
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <div className="w-full min-w-[780px]">
                  {/* Cabecera de fechas a 100% del ancho */}
                  <div className="flex border-b border-slate-200 bg-slate-100 text-[10px] font-semibold text-slate-600">
                    <div className="w-[260px] shrink-0 px-3 py-2 border-r border-slate-200 uppercase tracking-wider">
                      Tarea / Responsable
                    </div>
                    <div className="flex-1 flex">
                      {ganttData.headerColumns.map((col, idx) => (
                        <div
                          key={idx}
                          style={{ width: `${(col.spanDays / ganttData.totalDays) * 100}%` }}
                          className={`py-2 px-0.5 text-center border-r border-slate-200/70 last:border-r-0 truncate ${
                            col.isToday
                              ? 'bg-red-600 text-white font-bold'
                              : col.isWeekend
                              ? 'bg-slate-200/60 text-slate-500'
                              : ''
                          }`}
                          title={col.title}
                        >
                          <span className="block truncate">{col.label}</span>
                          {col.sublabel && (
                            <span className="block text-[9px] opacity-75 truncate">
                              {col.sublabel}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Filas de tareas a 100% del ancho */}
                  <div className="divide-y divide-slate-100">
                    {ganttData.conFechas.map((t) => {
                      const start = parseISODate(t.fechaInicio || t.fechaFin!);
                      const end = parseISODate(t.fechaFin || t.fechaInicio!);
                      const rawStartIdx = diffDays(ganttData.minDate, start);
                      const rawEndIdx = diffDays(ganttData.minDate, end);
                      const visible = rawEndIdx >= 0 && rawStartIdx < ganttData.totalDays;
                      const clampedStart = Math.max(0, rawStartIdx);
                      const clampedEnd = Math.min(ganttData.totalDays - 1, rawEndIdx);
                      const leftPct = (clampedStart / ganttData.totalDays) * 100;
                      const widthPct =
                        ((clampedEnd - clampedStart + 1) / ganttData.totalDays) * 100;
                      const meta = COL_META[t.estado];
                      const vencida = isOverdue(t);

                      return (
                        <div
                          key={t.id}
                          onClick={() => openEditModal(t)}
                          className="flex items-center hover:bg-slate-50 cursor-pointer group"
                        >
                          <div className="w-[260px] shrink-0 px-3 py-2.5 border-r border-slate-200">
                            <p
                              className="text-xs font-semibold text-slate-900 truncate"
                              title={t.titulo}
                            >
                              {t.titulo}
                            </p>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                              <span className="truncate">
                                {t.responsableNombre || 'Sin asignar'}
                              </span>
                              <span className="font-mono font-bold text-slate-600 ml-2">
                                {t.porcentajeAvance}%
                              </span>
                            </div>
                          </div>

                          <div className="relative h-11 flex-1">
                            {/* Líneas guía verticales alineadas con la cabecera */}
                            <div className="absolute inset-0 flex pointer-events-none">
                              {ganttData.headerColumns.map((col, idx) => (
                                <div
                                  key={idx}
                                  style={{
                                    width: `${(col.spanDays / ganttData.totalDays) * 100}%`,
                                  }}
                                  className={`h-full border-r border-slate-100 last:border-r-0 ${
                                    col.isWeekend ? 'bg-slate-50/80' : ''
                                  }`}
                                />
                              ))}
                            </div>

                            {/* Línea vertical de HOY */}
                            {ganttData.todayOffset >= 0 &&
                              ganttData.todayOffset < ganttData.totalDays && (
                                <div
                                  className="absolute top-0 bottom-0 w-0.5 bg-red-500/75 z-10 pointer-events-none"
                                  style={{
                                    left: `${((ganttData.todayOffset + 0.5) / ganttData.totalDays) * 100}%`,
                                  }}
                                />
                              )}

                            {/* Barra de la tarea */}
                            {visible ? (
                              <div
                                style={{
                                  left: `calc(${leftPct}% + 2px)`,
                                  width: `calc(${widthPct}% - 4px)`,
                                  minWidth: '22px',
                                }}
                                className={`absolute top-2 h-7 rounded-sm border overflow-hidden flex items-center z-10 ${meta.barBg} ${
                                  vencida ? 'ring-1 ring-red-500' : ''
                                }`}
                                title={`${t.titulo} (${t.fechaInicio || t.fechaFin} → ${t.fechaFin || t.fechaInicio}) • ${t.porcentajeAvance}%`}
                              >
                                <div
                                  className={`absolute inset-y-0 left-0 ${meta.fillBg} opacity-35`}
                                  style={{ width: `${t.porcentajeAvance}%` }}
                                />
                                <span className="relative z-10 px-2 text-[10px] font-bold truncate">
                                  {t.porcentajeAvance}% • {t.titulo}
                                </span>
                              </div>
                            ) : (
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 italic">
                                Fuera del periodo ({t.fechaInicio || t.fechaFin})
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Tareas sin fechas */}
          {ganttData.sinFechas.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">
                Sin fechas programadas ({ganttData.sinFechas.length}) — haz clic en una tarea para agregarle fechas al cronograma:
              </p>
              <div className="flex flex-wrap gap-2">
                {ganttData.sinFechas.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openEditModal(t)}
                    className="px-2.5 py-1.5 rounded-md bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-300 text-xs text-slate-700 font-medium cursor-pointer"
                  >
                    {t.titulo} ({t.porcentajeAvance}%)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Crear / Editar Tarea (2 columnas: 40% datos / 60% notas y descripción) */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 cursor-pointer overscroll-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl w-[min(92vw,1180px)] h-[min(86vh,780px)] max-md:w-[96vw] max-md:h-[92vh] flex flex-col shadow-lg overflow-hidden text-xs cursor-default [contain:layout_paint]"
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingTarea ? 'Detalle de Tarea' : 'Nueva Tarea en Backlog'}
                </h3>
                <p className="text-xs text-slate-500">
                  Se sincroniza automáticamente con Tablero, Lista y Cronograma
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

            <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
                {/* COLUMNA IZQUIERDA (40%): Datos y selectores */}
                <div className="w-full lg:w-[40%] lg:shrink-0 lg:border-r border-slate-200 overflow-y-auto overscroll-contain p-5 space-y-3.5 bg-slate-50/40">
                  {!editingTarea && !activeProyecto && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Proyecto *</label>
                      <select
                        required
                        value={proyectoId}
                        onChange={(e) => {
                          setProyectoId(e.target.value);
                          setSedeId('');
                        }}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none"
                      >
                        {proyectos
                          .filter((p) => p.activo)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nombre}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Título de la tarea *</label>
                    <input
                      type="text"
                      required
                      readOnly={!canEdit}
                      value={titulo}
                      onChange={(e) => setTitulo(e.target.value)}
                      placeholder="Ej. Gestionar permiso de acceso a sede principal"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Estado</label>
                      <select
                        disabled={!canEdit}
                        value={estado}
                        onChange={(e) => {
                          const next = e.target.value as EstadoTarea;
                          setEstado(next);
                          if (next === 'Completado' && porcentajeAvance < 100) {
                            setPorcentajeAvance(100);
                          }
                        }}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
                      >
                        {ESTADOS_TAREA.map((est) => (
                          <option key={est} value={est}>
                            {COL_META[est].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Prioridad</label>
                      <select
                        disabled={!canEdit}
                        value={prioridad}
                        onChange={(e) => setPrioridad(e.target.value as PrioridadTarea)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
                      >
                        {PRIORIDADES_TAREA.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Responsable</label>
                    <select
                      disabled={!canEdit}
                      value={responsableUsuario}
                      onChange={(e) => setResponsableUsuario(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
                    >
                      <option value="">Sin asignar</option>
                      {usuarios.map((u) => (
                        <option key={u.usuario} value={u.usuario}>
                          {u.nombre} ({u.usuario})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Porcentaje de avance */}
                  <div className="p-3 rounded-md bg-white border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700">Porcentaje de avance</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={!canEdit}
                          value={porcentajeAvance}
                          onChange={(e) =>
                            setPorcentajeAvance(
                              Math.max(0, Math.min(100, Number(e.target.value) || 0))
                            )
                          }
                          className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-md font-mono font-bold text-right text-slate-900 outline-none focus:border-red-600"
                        />
                        <span className="font-bold text-slate-600">%</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      disabled={!canEdit}
                      value={porcentajeAvance}
                      onChange={(e) => setPorcentajeAvance(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </div>

                  {/* Fechas para el Cronograma */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fecha de inicio</label>
                      <input
                        type="date"
                        readOnly={!canEdit}
                        value={fechaInicio}
                        onChange={(e) => setFechaInicio(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fecha fin</label>
                      <input
                        type="date"
                        readOnly={!canEdit}
                        min={fechaInicio || undefined}
                        value={fechaFin}
                        onChange={(e) => setFechaFin(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Área / Etiqueta</label>
                    <input
                      type="text"
                      readOnly={!canEdit}
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Ej. Operaciones, Cliente..."
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none read-only:bg-slate-100"
                    />
                  </div>

                  {/* Circuito vinculado (opcional) */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-700">
                      Circuito vinculado (opcional)
                    </label>
                    {canEdit && sedes.length > 0 && (
                      <input
                        type="text"
                        value={sedeSearch}
                        onChange={(e) => setSedeSearch(e.target.value)}
                        placeholder="Filtrar circuito o sede..."
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                      />
                    )}
                    <select
                      disabled={!canEdit}
                      value={sedeId}
                      onChange={(e) => setSedeId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
                    >
                      <option value="">Tarea general del proyecto (sin circuito)</option>
                      {sedesParaModal.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.circuito || s.id} — {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* COLUMNA DERECHA (60%): Dividida en 2 pestañas (Notas y Seguimiento | Subtareas) */}
                <div className="w-full lg:w-[60%] flex-1 min-h-0 flex flex-col bg-white">
                  <div className="px-5 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 flex-wrap">
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-100/90 p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setModalRightTab('notas');
                          if (editingTarea) markTareaSeen(editingTarea.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                          modalRightTab === 'notas'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <MessageSquare
                          className={`w-3.5 h-3.5 ${
                            modalRightTab === 'notas' ? 'text-red-600' : 'text-slate-400'
                          }`}
                        />
                        <span>Notas y Seguimiento</span>
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600 tabular-nums">
                          {notasVisibles.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalRightTab('subtareas')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                          modalRightTab === 'subtareas'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <ListChecks
                          className={`w-3.5 h-3.5 ${
                            modalRightTab === 'subtareas' ? 'text-red-600' : 'text-slate-400'
                          }`}
                        />
                        <span>Subtareas</span>
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600 tabular-nums">
                          {subtareasCompletadas}/{subtareasVisibles.length}
                        </span>
                      </button>
                    </div>

                    <span className="text-[11px] text-slate-400">
                      {modalRightTab === 'notas'
                        ? 'Autor, fecha y hora automáticos'
                        : subtareasVisibles.length > 0
                        ? `${subtareasPct}% completado`
                        : 'Lista de verificación'}
                    </span>
                  </div>

                  {modalRightTab === 'notas' ? (
                    <>
                      {/* Lista de recuadros de notas */}
                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3 bg-slate-50/40">
                    {notasVisibles.length === 0 ? (
                      <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-slate-400">
                        <MessageSquare className="w-7 h-7 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-500">
                          Aún no hay notas registradas
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Agrega un comentario abajo y quedará guardado con tu nombre, fecha y hora.
                        </p>
                      </div>
                    ) : (
                      notasVisibles.map((nota) => {
                        const puedeGestionarNota =
                          canDelete || (canEdit && (!nota.usuario || nota.usuario === currentUsername));
                        const isEditingThis = editingNotaId === nota.id;
                        return (
                          <div
                            key={nota.id}
                            className="bg-white border border-slate-200 rounded-md shadow-2xs overflow-hidden"
                          >
                            {/* Cabecera delgada de la nota */}
                            <div className="px-3 py-1.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-5 h-5 rounded-sm bg-slate-800 text-white text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                                  {nota.autor.substring(0, 1).toUpperCase()}
                                </span>
                                <span className="font-bold text-slate-900 text-[11px] truncate">
                                  {nota.autor}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-sans text-[11px] font-semibold text-slate-600 tabular-nums">
                                  {formatNotaFecha(nota.fecha)}
                                </span>
                                {puedeGestionarNota && !isEditingThis && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNotaId(nota.id);
                                        setEditingNotaText(nota.texto);
                                      }}
                                      className="p-0.5 rounded-sm text-slate-400 hover:text-slate-800 hover:bg-slate-200/70 cursor-pointer"
                                      title="Editar nota"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteNota(nota.id)}
                                      className="p-0.5 rounded-sm text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                      title="Eliminar nota"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Contenido o editor inline de la nota */}
                            <div className="px-3 py-2.5">
                              {isEditingThis ? (
                                <div className="space-y-2">
                                  <textarea
                                    rows={3}
                                    value={editingNotaText}
                                    onChange={(e) => setEditingNotaText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSaveEditedNota(nota.id);
                                      } else if (e.key === 'Escape') {
                                        setEditingNotaId(null);
                                        setEditingNotaText('');
                                      }
                                    }}
                                    className="w-full p-2.5 bg-slate-50 focus:bg-white border border-slate-300 rounded-md text-xs sm:text-[13px] text-slate-900 focus:border-red-600 outline-none resize-none"
                                    autoFocus
                                  />
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNotaId(null);
                                        setEditingNotaText('');
                                      }}
                                      className="px-2.5 py-1 rounded-sm bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveEditedNota(nota.id)}
                                      disabled={!editingNotaText.trim()}
                                      className="px-2.5 py-1 rounded-sm bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Guardar</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs sm:text-[13px] text-slate-800 whitespace-pre-wrap leading-relaxed">
                                  {nota.texto}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Caja para agregar nueva nota */}
                  {canEdit && (
                    <div className="p-4 border-t border-slate-200 bg-white shrink-0 space-y-2">
                      <textarea
                        rows={2}
                        value={nuevaNota}
                        onChange={(e) => setNuevaNota(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            handleAddNota();
                          }
                        }}
                        placeholder="Escribe una nueva nota o actualización... (Ctrl + Enter para agregar)"
                        className="w-full p-3 bg-slate-50 focus:bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-900 focus:border-red-600 outline-none resize-none"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          Publicando como <strong className="text-slate-600">{currentUserNombre}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={handleAddNota}
                          disabled={isAddingNota || !nuevaNota.trim()}
                          className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isAddingNota ? 'Guardando...' : 'Agregar nota'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                    </>
                  ) : (
                    /* PESTAÑA: SUBTAREAS (Checklist) */
                    <div className="flex-1 min-h-0 flex flex-col">
                      {/* Barra de progreso de subtareas */}
                      {subtareasVisibles.length > 0 && (
                        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                              <span>
                                {subtareasCompletadas} de {subtareasVisibles.length} completadas
                              </span>
                              <span className="font-mono font-bold text-slate-800 tabular-nums">
                                {subtareasPct}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-200 rounded-sm overflow-hidden">
                              <div
                                className="h-full bg-emerald-600 transition-all"
                                style={{ width: `${subtareasPct}%` }}
                              />
                            </div>
                          </div>

                          {canEdit && subtareasPct !== porcentajeAvance && (
                            <button
                              type="button"
                              onClick={() => setPorcentajeAvance(subtareasPct)}
                              className="px-2.5 py-1 rounded-sm bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-300 text-[11px] font-semibold text-slate-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                              title="Copiar el porcentaje de subtareas al avance general de la tarea"
                            >
                              Aplicar {subtareasPct}% al avance
                            </button>
                          )}
                        </div>
                      )}

                      {/* Lista de subtareas */}
                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-2 bg-slate-50/40">
                        {subtareasVisibles.length === 0 ? (
                          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-slate-400">
                            <ListChecks className="w-7 h-7 text-slate-300 mb-2" />
                            <p className="text-xs font-semibold text-slate-500">
                              Esta tarea aún no tiene subtareas
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Divide el trabajo en pasos concretos abajo y márcalos conforme se completen.
                            </p>
                          </div>
                        ) : (
                          subtareasVisibles.map((sub) => {
                            const isEditingSub = editingSubtareaId === sub.id;
                            return (
                              <div
                                key={sub.id}
                                className={`flex items-start gap-2.5 p-2.5 rounded-md border transition-colors ${
                                  sub.completada
                                    ? 'bg-emerald-50/40 border-emerald-200/80'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => handleToggleSubtarea(sub.id)}
                                  className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 disabled:opacity-60 cursor-pointer"
                                  title={
                                    sub.completada ? 'Marcar como pendiente' : 'Marcar como completada'
                                  }
                                >
                                  {sub.completada ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>

                                <div className="flex-1 min-w-0">
                                  {isEditingSub ? (
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={editingSubtareaText}
                                        onChange={(e) => setEditingSubtareaText(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleSaveEditedSubtarea(sub.id);
                                          } else if (e.key === 'Escape') {
                                            setEditingSubtareaId(null);
                                            setEditingSubtareaText('');
                                          }
                                        }}
                                        className="flex-1 px-2 py-1 bg-white border border-slate-300 rounded-sm text-xs text-slate-900 focus:border-red-600 outline-none"
                                        autoFocus
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditedSubtarea(sub.id)}
                                        disabled={!editingSubtareaText.trim()}
                                        className="px-2 py-1 rounded-sm bg-slate-900 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingSubtareaId(null);
                                          setEditingSubtareaText('');
                                        }}
                                        className="px-2 py-1 rounded-sm bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <p
                                      className={`text-xs sm:text-[13px] leading-snug ${
                                        sub.completada
                                          ? 'line-through text-slate-400'
                                          : 'text-slate-800 font-medium'
                                      }`}
                                    >
                                      {sub.texto}
                                    </p>
                                  )}
                                </div>

                                {canEdit && !isEditingSub && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSubtareaId(sub.id);
                                        setEditingSubtareaText(sub.texto);
                                      }}
                                      className="p-1 rounded-sm text-slate-400 hover:text-slate-800 hover:bg-slate-200/70 cursor-pointer"
                                      title="Editar subtarea"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSubtarea(sub.id)}
                                      className="p-1 rounded-sm text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                      title="Eliminar subtarea"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Caja para agregar nueva subtarea */}
                      {canEdit && (
                        <div className="p-4 border-t border-slate-200 bg-white shrink-0">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={nuevaSubtarea}
                              onChange={(e) => setNuevaSubtarea(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddSubtarea();
                                }
                              }}
                              placeholder="Escribe una nueva subtarea y presiona Enter..."
                              className="flex-1 px-3 py-2 bg-slate-50 focus:bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-900 focus:border-red-600 outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleAddSubtarea}
                              disabled={isAddingSubtarea || !nuevaSubtarea.trim()}
                              className="px-3.5 py-2 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{isAddingSubtarea ? 'Agregando...' : 'Agregar'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Barra inferior fija */}
              <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
                {editingTarea && canDelete ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`¿Eliminar la tarea "${editingTarea.titulo}"?`)) {
                        await onDelete(editingTarea.id);
                        setModalOpen(false);
                      }
                    }}
                    className="px-3 py-2 rounded-md text-red-600 hover:bg-red-50 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    disabled={isSaving}
                    className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cerrar
                  </button>
                  {canEdit && (
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>
                        {isSaving
                          ? 'Guardando...'
                          : editingTarea
                          ? 'Guardar Cambios'
                          : 'Crear Tarea'}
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
