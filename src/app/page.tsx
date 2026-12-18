'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { SedeItem } from '@/types/sede';
import { ProyectoItem } from '@/types/proyecto';
import { AtencionItem, EstadoAtencion } from '@/types/atencion';
import { EstadoTarea, PrioridadTarea, TareaItem, UsuarioAsignable } from '@/types/tarea';
import { EstadoTst, ProgramacionTstItem } from '@/types/programacionTst';
import { UsuarioSesion, puedeCrear, puedeEditar } from '@/types/auth';
import LoginScreen from '@/components/LoginScreen';
import Sidebar, { ActiveTab } from '@/components/Sidebar';
import SedesTable from '@/components/SedesTable';
import DashboardPage from '@/components/DashboardPage';
import AtencionesPage from '@/components/AtencionesPage';
import TableroPage from '@/components/TableroPage';
import ProgramacionTstPage from '@/components/ProgramacionTstPage';
import ConfiguracionPage from '@/components/ConfiguracionPage';
import SedeDetailSubScreen from '@/components/SedeDetailSubScreen';
import NewSedeModal from '@/components/NewSedeModal';
import { RecursoRealtime, useRealtimeSync } from '@/lib/realtime-client';
import { CheckCircle2, AlertCircle, CloudOff, RefreshCw } from 'lucide-react';

const STORAGE_PROYECTO_KEY = 'on_selected_proyecto_id';

export default function Home() {
  const [user, setUser] = useState<UsuarioSesion | null>(null);
  const [proyectos, setProyectos] = useState<ProyectoItem[]>([]);
  const [selectedProyectoId, setSelectedProyectoId] = useState<string>('');
  const [sedes, setSedes] = useState<SedeItem[]>([]);
  const [atenciones, setAtenciones] = useState<AtencionItem[]>([]);
  const [atencionesLoading, setAtencionesLoading] = useState<boolean>(false);
  const [atencionesError, setAtencionesError] = useState<string | null>(null);
  const [tareas, setTareas] = useState<TareaItem[]>([]);
  const [tareasLoading, setTareasLoading] = useState<boolean>(false);
  const [tareasError, setTareasError] = useState<string | null>(null);
  const [programacionTst, setProgramacionTst] = useState<ProgramacionTstItem[]>([]);
  const [tstLoading, setTstLoading] = useState<boolean>(false);
  const [tstError, setTstError] = useState<string | null>(null);
  const [usuariosAsignables, setUsuariosAsignables] = useState<UsuarioAsignable[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  const [selectedSedeForSubScreen, setSelectedSedeForSubScreen] = useState<SedeItem | null>(null);
  const [isSubScreenOpen, setIsSubScreenOpen] = useState<boolean>(false);
  const [isNewOpen, setIsNewOpen] = useState<boolean>(false);

  const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showNotification = useCallback(
    (message: string, type: 'success' | 'info' | 'error' = 'success') => {
      if (notificationTimer.current) clearTimeout(notificationTimer.current);
      setNotification({ message, type });
      notificationTimer.current = setTimeout(() => setNotification(null), 4000);
    },
    []
  );

  useEffect(
    () => () => {
      if (notificationTimer.current) clearTimeout(notificationTimer.current);
    },
    []
  );

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setProyectos([]);
    setSelectedProyectoId('');
    setSedes([]);
    setAtenciones([]);
    setAtencionesError(null);
    setTareas([]);
    setTareasError(null);
    setProgramacionTst([]);
    setTstError(null);
    setUsuariosAsignables([]);
    setHasLoaded(false);
    setLoadError(null);
  }, []);

  // Cargar tareas (Backlog & Cronograma) filtradas por proyectoId
  const loadTareas = useCallback(
    async (proyectoId: string) => {
      if (!proyectoId) {
        setTareas([]);
        return;
      }
      setTareasLoading(true);
      try {
        const res = await fetch(`/api/tareas?proyectoId=${encodeURIComponent(proyectoId)}`, {
          cache: 'no-store',
        });
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success || !Array.isArray(data.tareas)) {
          throw new Error(data?.error || 'No se pudo cargar el tablero de tareas.');
        }
        setTareas(data.tareas);
        setTareasError(null);
      } catch (err) {
        console.error(err);
        setTareas([]);
        setTareasError(
          (err instanceof Error && err.message) || 'No se pudo cargar el tablero de tareas.'
        );
      } finally {
        setTareasLoading(false);
      }
    },
    [handleSessionExpired]
  );

  // Cargar resumen de usuarios registrados para asignación de responsables en el Tablero
  const loadUsuariosAsignables = useCallback(async () => {
    try {
      const res = await fetch('/api/usuarios?resumen=1', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.usuarios)) {
        setUsuariosAsignables(data.usuarios);
      }
    } catch {
      // No bloquea la plataforma si falla
    }
  }, []);

  // Cargar programación TST filtrada por proyectoId
  const loadProgramacionTst = useCallback(
    async (proyectoId: string) => {
      if (!proyectoId) {
        setProgramacionTst([]);
        return;
      }
      setTstLoading(true);
      try {
        const res = await fetch(
          `/api/programacion-tst?proyectoId=${encodeURIComponent(proyectoId)}`,
          { cache: 'no-store' }
        );
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success || !Array.isArray(data.items)) {
          throw new Error(data?.error || 'No se pudo cargar la programación TST.');
        }
        setProgramacionTst(data.items);
        setTstError(null);
      } catch (err) {
        console.error(err);
        setProgramacionTst([]);
        setTstError(
          (err instanceof Error && err.message) || 'No se pudo cargar la programación TST.'
        );
      } finally {
        setTstLoading(false);
      }
    },
    [handleSessionExpired]
  );

  // Cargar histórico de atenciones filtrado por proyectoId (independiente de sedes)
  const loadAtenciones = useCallback(
    async (proyectoId: string) => {
      if (!proyectoId) {
        setAtenciones([]);
        return;
      }
      setAtencionesLoading(true);
      try {
        const res = await fetch(`/api/atenciones?proyectoId=${encodeURIComponent(proyectoId)}`, {
          cache: 'no-store',
        });
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success || !Array.isArray(data.atenciones)) {
          throw new Error(data?.error || 'No se pudo cargar el histórico de atenciones.');
        }
        setAtenciones(data.atenciones);
        setAtencionesError(null);
      } catch (err) {
        console.error(err);
        setAtenciones([]);
        setAtencionesError(
          (err instanceof Error && err.message) || 'No se pudo cargar el histórico de atenciones.'
        );
      } finally {
        setAtencionesLoading(false);
      }
    },
    [handleSessionExpired]
  );

  // Cargar circuitos filtrados por proyectoId ('all' o UUID)
  const loadSedes = useCallback(
    async (proyectoId: string, silent = false) => {
      if (!proyectoId) {
        setSedes([]);
        setHasLoaded(true);
        return;
      }

      setIsRefreshing(true);
      try {
        const res = await fetch(`/api/sedes?proyectoId=${encodeURIComponent(proyectoId)}`, {
          cache: 'no-store',
        });
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success || !Array.isArray(data.sedes)) {
          throw new Error(data?.error || `Error ${res.status} al consultar la base de datos.`);
        }

        setSedes(data.sedes);
        setLoadError(null);
        if (!silent) {
          showNotification('Datos actualizados en tiempo real', 'success');
        }
      } catch (err) {
        console.error(err);
        setSedes([]);
        setLoadError(
          (err instanceof Error && err.message) ||
            'No se pudo conectar con la base de datos en la nube.'
        );
      } finally {
        setHasLoaded(true);
        setIsRefreshing(false);
      }
    },
    [handleSessionExpired, showNotification]
  );

  // Cargar catálogo de proyectos desde Supabase y seleccionar el proyecto inicial
  const loadProyectosAndSedes = useCallback(
    async (usuario: UsuarioSesion, preferredProyectoId?: string) => {
      setIsRefreshing(true);
      try {
        const query = puedeCrear(usuario.rol) ? '?incluirInactivos=1' : '';
        const res = await fetch(`/api/proyectos${query}`, { cache: 'no-store' });
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success || !Array.isArray(data.proyectos)) {
          throw new Error(data?.error || 'No se pudo cargar la lista de proyectos.');
        }

        const lista: ProyectoItem[] = data.proyectos;
        setProyectos(lista);

        const activos = lista.filter((p) => p.activo);
        const saved =
          preferredProyectoId ||
          (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_PROYECTO_KEY) || '' : '');

        let nextId = '';
        if (saved === 'all' && activos.length > 1) {
          nextId = 'all';
        } else if (saved && activos.some((p) => p.id === saved)) {
          nextId = saved;
        } else if (activos.length > 0) {
          nextId = activos[0].id;
        }

        setSelectedProyectoId(nextId);
        if (nextId && typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_PROYECTO_KEY, nextId);
        }

        await Promise.all([
          loadSedes(nextId, true),
          loadAtenciones(nextId),
          loadTareas(nextId),
          loadProgramacionTst(nextId),
          loadUsuariosAsignables(),
        ]);
      } catch (err) {
        console.error(err);
        setLoadError(
          (err instanceof Error && err.message) ||
            'No se pudo cargar la configuración de proyectos desde Supabase.'
        );
        setHasLoaded(true);
        setIsRefreshing(false);
      }
    },
    [
      handleSessionExpired,
      loadSedes,
      loadAtenciones,
      loadTareas,
      loadProgramacionTst,
      loadUsuariosAsignables,
    ]
  );

  // Recuperar sesión al iniciar
  useEffect(() => {
    localStorage.removeItem('pj_user');
    localStorage.removeItem('pj_sp_token');
    localStorage.removeItem('pj_local_edits');

    fetch('/api/auth/session', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.usuario) {
          setUser(data.usuario);
          loadProyectosAndSedes(data.usuario);
        }
      })
      .catch(() => null)
      .finally(() => setIsLoading(false));
  }, [loadProyectosAndSedes]);

  const activeProyecto = useMemo(
    () =>
      selectedProyectoId && selectedProyectoId !== 'all'
        ? proyectos.find((p) => p.id === selectedProyectoId) || null
        : null,
    [proyectos, selectedProyectoId]
  );

  const departamentos = useMemo(
    () =>
      Array.from(new Set(sedes.map((s) => s.departamento).filter(Boolean))).sort(
        new Intl.Collator('es').compare
      ),
    [sedes]
  );

  const handleSelectProyecto = useCallback(
    (proyectoId: string) => {
      setSelectedProyectoId(proyectoId);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_PROYECTO_KEY, proyectoId);
      }
      setIsSubScreenOpen(false);
      setSelectedSedeForSubScreen(null);
      loadSedes(proyectoId, false);
      loadAtenciones(proyectoId);
      loadTareas(proyectoId);
      loadProgramacionTst(proyectoId);
    },
    [loadSedes, loadAtenciones, loadTareas, loadProgramacionTst]
  );

  const handleLoginSuccess = (usuario: UsuarioSesion) => {
    setUser(usuario);
    showNotification(`Bienvenido, ${usuario.nombre}. Plataforma ON Empresas iniciada.`, 'info');
    loadProyectosAndSedes(usuario);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    handleSessionExpired();
  };

  const failRequest = (
    res: Response | null,
    data: { error?: string } | null,
    fallback: string
  ): never => {
    const message = data?.error || fallback;
    showNotification(message, 'error');
    if (res?.status === 401) handleSessionExpired();
    throw new Error(message);
  };

  const handleOpenSedeSubScreen = (sede: SedeItem) => {
    setSelectedSedeForSubScreen(sede);
    setIsSubScreenOpen(true);
  };

  // Guardar edición de circuito
  const handleSaveSede = async (updatedSede: SedeItem) => {
    const res = await fetch('/api/sedes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: updatedSede.id,
        fields: {
          ...(puedeCrear(user?.rol) ? { proyectoId: updatedSede.proyectoId } : {}),
          circuito: updatedSede.circuito,
          title: updatedSede.title,
          direccion: updatedSede.direccion,
          servicio: updatedSede.servicio,
          distrito: updatedSede.distrito,
          provincia: updatedSede.provincia,
          departamento: updatedSede.departamento,
          coordenadas: updatedSede.coordenadas,
          estado: updatedSede.estado,
          subEstado: updatedSede.subEstado,
          jefeProyecto: updatedSede.jefeProyecto,
          gestorProyecto: updatedSede.gestorProyecto,
          codigoProyecto: updatedSede.codigoProyecto,
          codigoCrm: updatedSede.codigoCrm,
          fechaAlta: updatedSede.fechaAlta,
          proyeccionAlta: updatedSede.proyeccionAlta,
          mrc: updatedSede.mrc ?? null,
          datosProyecto: updatedSede.datosProyecto,
        },
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success) {
      failRequest(res, data, 'No se pudo guardar en la base de datos en la nube.');
    }

    const savedSede: SedeItem = data.sede || {
      ...updatedSede,
      updatedBy: user?.usuario,
      lastModified: new Date().toISOString(),
    };

    // Si cambió de proyecto y estamos viendo un proyecto puntual, se retira de la lista actual
    if (selectedProyectoId !== 'all' && savedSede.proyectoId !== selectedProyectoId) {
      setSedes((prev) => prev.filter((s) => s.id !== savedSede.id));
      setIsSubScreenOpen(false);
      setSelectedSedeForSubScreen(null);
      showNotification(`Circuito "${savedSede.title}" reasignado a otro proyecto.`, 'info');
      return;
    }

    setSedes((prev) => prev.map((s) => (s.id === savedSede.id ? savedSede : s)));
    setSelectedSedeForSubScreen(savedSede);
    showNotification(`Circuito "${savedSede.title}" guardado correctamente.`, 'success');
  };

  // Operación concurrente segura sobre comentarios/notas de un circuito (merge en servidor)
  const handleSedeNotaAccion = async (
    sedeId: string,
    notaAccion:
      | { tipo: 'add'; texto: string }
      | { tipo: 'edit'; notaId: string; texto: string }
      | { tipo: 'delete'; notaId: string }
  ): Promise<SedeItem> => {
    const res = await fetch('/api/sedes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: sedeId, notaAccion }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.sede) {
      failRequest(res, data, 'No se pudo guardar el cambio en la nota.');
    }

    const updated = data.sede as SedeItem;
    setSedes((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setSelectedSedeForSubScreen((prev) => (prev && prev.id === updated.id ? updated : prev));
    return updated;
  };

  // Crear nuevo circuito
  const handleAddSede = async (newSedeData: Partial<SedeItem> & { proyectoId: string }) => {
    const res = await fetch('/api/sedes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: newSedeData }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.sede) {
      failRequest(res, data, 'No se pudo registrar el circuito en la base de datos.');
    }

    const created = data.sede as SedeItem;
    if (selectedProyectoId === 'all' || created.proyectoId === selectedProyectoId) {
      setSedes((prev) => [created, ...prev]);
    }
    showNotification(`Circuito "${created.title}" registrado con éxito.`, 'success');
  };

  // Crear proyecto desde Configuración
  const handleCreateProyecto = async (
    fields: Omit<ProyectoItem, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'updatedBy'>
  ) => {
    const res = await fetch('/api/proyectos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.proyecto) {
      failRequest(res, data, 'No se pudo crear el proyecto.');
    }

    const created = data.proyecto as ProyectoItem;
    setProyectos((prev) => [...prev, created]);
    showNotification(`Proyecto "${created.nombre}" creado correctamente.`, 'success');
  };

  // Editar o activar/desactivar proyecto desde Configuración
  const handleUpdateProyecto = async (
    id: string,
    fields: Partial<Omit<ProyectoItem, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'updatedBy'>>
  ) => {
    const res = await fetch('/api/proyectos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.proyecto) {
      failRequest(res, data, 'No se pudo actualizar el proyecto.');
    }

    const updated = data.proyecto as ProyectoItem;
    setProyectos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showNotification(`Proyecto "${updated.nombre}" actualizado.`, 'success');
  };

  // Registrar atención en el histórico
  const handleCreateAtencion = async (fields: {
    proyectoId: string;
    sedeId: string;
    circuito?: string;
    sedeNombre?: string;
    area: string;
    motivoAtencion: string;
    fechaProgramacion: string;
    estado: EstadoAtencion;
    horaInicio?: string;
    horaFin?: string;
    comentarios?: string;
  }) => {
    const res = await fetch('/api/atenciones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.atencion) {
      failRequest(res, data, 'No se pudo registrar la atención.');
    }

    const created = data.atencion as AtencionItem;
    setAtenciones((prev) => [created, ...prev]);
    showNotification('Atención registrada en el histórico.', 'success');
  };

  // Actualizar atención
  const handleUpdateAtencion = async (
    id: string,
    fields: {
      area: string;
      motivoAtencion: string;
      fechaProgramacion: string;
      estado: EstadoAtencion;
      horaInicio?: string;
      horaFin?: string;
      comentarios?: string;
    }
  ) => {
    const res = await fetch('/api/atenciones', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.atencion) {
      failRequest(res, data, 'No se pudo actualizar la atención.');
    }

    const updated = data.atencion as AtencionItem;
    setAtenciones((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    showNotification('Atención actualizada correctamente.', 'success');
  };

  // Eliminar atención (solo admin)
  const handleDeleteAtencion = async (id: string) => {
    const res = await fetch(`/api/atenciones?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success) {
      failRequest(res, data, 'No se pudo eliminar la atención.');
    }

    setAtenciones((prev) => prev.filter((a) => a.id !== id));
    showNotification('Registro de atención eliminado.', 'info');
  };

  // Crear tarea en Backlog / Cronograma
  const handleCreateTarea = async (fields: {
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
  }) => {
    const res = await fetch('/api/tareas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.tarea) {
      failRequest(res, data, 'No se pudo crear la tarea.');
    }

    const created = data.tarea as TareaItem;
    setTareas((prev) => [created, ...prev]);
    showNotification(`Tarea "${created.titulo}" creada.`, 'success');
  };

  // Actualizar o mover tarea
  const handleUpdateTarea = async (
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
  ) => {
    const res = await fetch('/api/tareas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.tarea) {
      failRequest(res, data, 'No se pudo actualizar la tarea.');
    }

    const updated = data.tarea as TareaItem;
    setTareas((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    showNotification('Tarea actualizada.', 'success');
  };

  // Eliminar tarea (solo admin)
  const handleDeleteTarea = async (id: string) => {
    const res = await fetch(`/api/tareas?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success) {
      failRequest(res, data, 'No se pudo eliminar la tarea.');
    }

    setTareas((prev) => prev.filter((t) => t.id !== id));
    showNotification('Tarea eliminada.', 'info');
  };

  // Operación concurrente segura sobre notas de una tarea (merge en servidor)
  const handleNotaAccion = async (
    id: string,
    notaAccion:
      | { tipo: 'add'; texto: string }
      | { tipo: 'edit'; notaId: string; texto: string }
      | { tipo: 'delete'; notaId: string }
  ): Promise<TareaItem> => {
    const res = await fetch('/api/tareas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, notaAccion }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.tarea) {
      failRequest(res, data, 'No se pudo guardar el cambio en la nota.');
    }

    const updated = data.tarea as TareaItem;
    setTareas((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    return updated;
  };

  // Operación concurrente segura sobre subtareas de una tarea (merge en servidor)
  const handleSubtareaAccion = async (
    id: string,
    subtareaAccion:
      | { tipo: 'add'; texto: string }
      | { tipo: 'toggle'; subtareaId: string }
      | { tipo: 'edit'; subtareaId: string; texto: string }
      | { tipo: 'delete'; subtareaId: string }
  ): Promise<TareaItem> => {
    const res = await fetch('/api/tareas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, subtareaAccion }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.tarea) {
      failRequest(res, data, 'No se pudo actualizar la subtarea.');
    }

    const updated = data.tarea as TareaItem;
    setTareas((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    return updated;
  };

  // Crear programación TST
  const handleCreateTst = async (fields: {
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
  }) => {
    const res = await fetch('/api/programacion-tst', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.item) {
      failRequest(res, data, 'No se pudo crear la programación TST.');
    }

    const created = data.item as ProgramacionTstItem;
    setProgramacionTst((prev) => [created, ...prev]);
    showNotification(`Actividad "${created.titulo}" programada.`, 'success');
  };

  // Actualizar programación TST
  const handleUpdateTst = async (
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
  ) => {
    const res = await fetch('/api/programacion-tst', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fields }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.item) {
      failRequest(res, data, 'No se pudo actualizar la programación TST.');
    }

    const updated = data.item as ProgramacionTstItem;
    setProgramacionTst((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showNotification('Programación TST actualizada.', 'success');
  };

  // Eliminar programación TST (solo admin)
  const handleDeleteTst = async (id: string) => {
    const res = await fetch(`/api/programacion-tst?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success) {
      failRequest(res, data, 'No se pudo eliminar la programación TST.');
    }

    setProgramacionTst((prev) => prev.filter((p) => p.id !== id));
    showNotification('Programación TST eliminada.', 'info');
  };

  // Sincronización silenciosa en vivo cuando otro compañero guarda un cambio
  const handleRealtimeCambio = useCallback(
    async (recurso: RecursoRealtime) => {
      if (!user || !selectedProyectoId) return;
      try {
        if (recurso === 'tareas') {
          const res = await fetch(
            `/api/tareas?proyectoId=${encodeURIComponent(selectedProyectoId)}`,
            { cache: 'no-store' }
          );
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success && Array.isArray(data.tareas)) {
            setTareas(data.tareas);
          }
        } else if (recurso === 'atenciones') {
          const res = await fetch(
            `/api/atenciones?proyectoId=${encodeURIComponent(selectedProyectoId)}`,
            { cache: 'no-store' }
          );
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success && Array.isArray(data.atenciones)) {
            setAtenciones(data.atenciones);
          }
        } else if (recurso === 'sedes') {
          const res = await fetch(
            `/api/sedes?proyectoId=${encodeURIComponent(selectedProyectoId)}`,
            { cache: 'no-store' }
          );
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success && Array.isArray(data.sedes)) {
            setSedes(data.sedes);
            setSelectedSedeForSubScreen((prev) => {
              if (!prev) return prev;
              const fresh = (data.sedes as SedeItem[]).find((s) => s.id === prev.id);
              return fresh || prev;
            });
          }
        } else if (recurso === 'programacion_tst') {
          const res = await fetch(
            `/api/programacion-tst?proyectoId=${encodeURIComponent(selectedProyectoId)}`,
            { cache: 'no-store' }
          );
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success && Array.isArray(data.items)) {
            setProgramacionTst(data.items);
          }
        } else if (recurso === 'proyectos') {
          const query = puedeCrear(user.rol) ? '?incluirInactivos=1' : '';
          const res = await fetch(`/api/proyectos${query}`, { cache: 'no-store' });
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success && Array.isArray(data.proyectos)) {
            setProyectos(data.proyectos);
          }
        }
      } catch {
        // Silencioso: no interrumpe al usuario si falla una recarga en segundo plano
      }
    },
    [user, selectedProyectoId]
  );

  useRealtimeSync({
    enabled: Boolean(user && selectedProyectoId),
    selectedProyectoId,
    onCambio: handleRealtimeCambio,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-red-600">
        <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const tituloCabecera =
    activeTab === 'configuracion'
      ? 'CONFIGURACIÓN'
      : activeTab === 'atenciones'
      ? `HISTÓRICO DE ATENCIONES — ${activeProyecto ? activeProyecto.nombre.toUpperCase() : 'TODOS LOS PROYECTOS'}`
      : activeTab === 'tablero'
      ? `BACKLOG & CRONOGRAMA — ${activeProyecto ? activeProyecto.nombre.toUpperCase() : 'TODOS LOS PROYECTOS'}`
      : activeTab === 'programacion_tst'
      ? `PROGRAMACIÓN TST — ${activeProyecto ? activeProyecto.nombre.toUpperCase() : 'TODOS LOS PROYECTOS'}`
      : activeProyecto
      ? activeProyecto.nombre.toUpperCase()
      : 'TODOS LOS PROYECTOS';

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans selection:bg-red-600 selection:text-white">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        proyectos={proyectos}
        selectedProyectoId={selectedProyectoId}
        onSelectProyecto={handleSelectProyecto}
        username={user.nombre}
        userHandle={user.usuario}
        rol={user.rol}
        onLogout={handleLogout}
        onRefreshData={() => loadProyectosAndSedes(user, selectedProyectoId)}
        isRefreshing={isRefreshing}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Barra superior */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide truncate">
              {tituloCabecera}
            </h2>
            <span className="text-slate-300 hidden md:inline">|</span>
            <span className="text-xs text-slate-500 font-medium hidden md:inline truncate">
              ON Empresas • Plataforma Multi-Proyecto de Conectividad
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200">
              {activeTab === 'dashboard'
                ? 'Resumen general'
                : activeTab === 'atenciones'
                ? `Atenciones (${atenciones.length})`
                : activeTab === 'tablero'
                ? `Tareas (${tareas.length})`
                : activeTab === 'programacion_tst'
                ? `Programación TST (${programacionTst.length})`
                : activeTab === 'configuracion'
                ? `${proyectos.filter((p) => p.activo).length} Proyectos Activos`
                : `Circuitos (${sedes.length})`}
            </span>
          </div>
        </header>

        {/* Notificación flotante */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50">
            <div
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-md border text-xs font-semibold shadow-lg ${
                notification.type === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : notification.type === 'error'
                  ? 'bg-red-600 text-white border-red-700'
                  : 'bg-slate-900 text-white border-slate-800'
              }`}
            >
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
          </div>
        )}

        {/* Contenido principal */}
        <main className="flex-1 w-full px-6 sm:px-8 pt-3.5 pb-6">
          {loadError ? (
            <div className="max-w-lg mx-auto mt-16 bg-white border border-slate-200 rounded-md p-6 text-center">
              <CloudOff className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                No se pudo cargar la información desde la nube
              </h3>
              <p className="mt-1 text-xs text-slate-500">{loadError}</p>
              <button
                onClick={() => loadProyectosAndSedes(user, selectedProyectoId)}
                disabled={isRefreshing}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Conectando...' : 'Reintentar'}</span>
              </button>
            </div>
          ) : !hasLoaded ? (
            <div className="flex items-center justify-center gap-2.5 mt-16 text-xs text-slate-500">
              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
              <span>Cargando proyectos y circuitos desde Supabase...</span>
            </div>
          ) : activeTab === 'configuracion' && puedeCrear(user.rol) ? (
            <ConfiguracionPage
              proyectos={proyectos}
              selectedProyectoId={selectedProyectoId}
              currentUsername={user.usuario}
              onNotify={showNotification}
              onSelectProyecto={(id) => {
                handleSelectProyecto(id);
                setActiveTab('dashboard');
              }}
              onCreateProyecto={handleCreateProyecto}
              onUpdateProyecto={handleUpdateProyecto}
            />
          ) : activeTab === 'tablero' ? (
            <TableroPage
              tareas={tareas}
              isLoading={tareasLoading}
              error={tareasError}
              sedes={sedes}
              proyectos={proyectos}
              activeProyecto={activeProyecto}
              usuarios={usuariosAsignables}
              currentUsername={user.usuario}
              currentUserNombre={user.nombre}
              canEdit={puedeEditar(user.rol)}
              canDelete={puedeCrear(user.rol)}
              onRetry={() => loadTareas(selectedProyectoId)}
              onCreate={handleCreateTarea}
              onUpdate={handleUpdateTarea}
              onNotaAccion={handleNotaAccion}
              onSubtareaAccion={handleSubtareaAccion}
              onDelete={handleDeleteTarea}
            />
          ) : activeTab === 'atenciones' ? (
            <AtencionesPage
              atenciones={atenciones}
              isLoading={atencionesLoading}
              error={atencionesError}
              sedes={sedes}
              proyectos={proyectos}
              activeProyecto={activeProyecto}
              canEdit={puedeEditar(user.rol)}
              canDelete={puedeCrear(user.rol)}
              onRetry={() => loadAtenciones(selectedProyectoId)}
              onCreate={handleCreateAtencion}
              onUpdate={handleUpdateAtencion}
              onDelete={handleDeleteAtencion}
            />
          ) : activeTab === 'programacion_tst' ? (
            <ProgramacionTstPage
              items={programacionTst}
              isLoading={tstLoading}
              error={tstError}
              sedes={sedes}
              proyectos={proyectos}
              activeProyecto={activeProyecto}
              canEdit={puedeEditar(user.rol)}
              canDelete={puedeCrear(user.rol)}
              onRetry={() => loadProgramacionTst(selectedProyectoId)}
              onCreate={handleCreateTst}
              onUpdate={handleUpdateTst}
              onDelete={handleDeleteTst}
            />
          ) : activeTab === 'sedes' ? (
            <SedesTable
              key={selectedProyectoId || 'none'}
              sedes={sedes}
              proyectos={proyectos}
              activeProyecto={activeProyecto}
              departamentos={departamentos}
              onSelectSede={handleOpenSedeSubScreen}
              onNewSede={puedeCrear(user.rol) ? () => setIsNewOpen(true) : undefined}
            />
          ) : (
            <DashboardPage
              sedes={sedes}
              proyectos={proyectos}
              activeProyecto={activeProyecto}
              tareas={tareas}
              atenciones={atenciones}
              onSelectSede={handleOpenSedeSubScreen}
              onNavigateTab={setActiveTab}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-8 py-4 flex items-center justify-between text-xs text-slate-400 font-medium">
          <span>
            {activeProyecto ? `${activeProyecto.nombre} • ` : ''}Plataforma de Gestión de Proyectos ON Empresas
          </span>
          <span>Red Corporativa de Telecomunicaciones • ON Empresas</span>
        </footer>
      </div>

      {/* Sub-pantalla Lateral de Detalle */}
      <SedeDetailSubScreen
        key={selectedSedeForSubScreen?.id ?? 'sin-sede'}
        sede={selectedSedeForSubScreen}
        proyectos={proyectos}
        atenciones={
          selectedSedeForSubScreen
            ? atenciones.filter((a) => a.sedeId === selectedSedeForSubScreen.id)
            : []
        }
        onAddAtencion={puedeEditar(user.rol) ? handleCreateAtencion : undefined}
        onNotaAccion={puedeEditar(user.rol) ? handleSedeNotaAccion : undefined}
        currentUsername={user.usuario}
        currentUserNombre={user.nombre}
        canDeleteNotas={puedeCrear(user.rol)}
        isOpen={isSubScreenOpen}
        onClose={() => {
          setIsSubScreenOpen(false);
          setSelectedSedeForSubScreen(null);
        }}
        onSave={handleSaveSede}
        readOnly={!puedeEditar(user.rol)}
        canChangeProyecto={puedeCrear(user.rol)}
      />

      {/* Modal Crear Nuevo Circuito */}
      <NewSedeModal
        key={`${selectedProyectoId}-${isNewOpen ? 'open' : 'closed'}`}
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        onAdd={handleAddSede}
        proyectos={proyectos}
        defaultProyectoId={selectedProyectoId}
        departamentos={departamentos}
      />
    </div>
  );
}
