'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SedeItem } from '@/types/sede';
import { UsuarioSesion, puedeCrear, puedeEditar } from '@/types/auth';
import LoginScreen from '@/components/LoginScreen';
import Sidebar from '@/components/Sidebar';
import SedesTable from '@/components/SedesTable';
import DashboardPage from '@/components/DashboardPage';
import SedeDetailSubScreen from '@/components/SedeDetailSubScreen';
import NewSedeModal from '@/components/NewSedeModal';
import { CheckCircle2, AlertCircle, CloudOff, RefreshCw } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<UsuarioSesion | null>(null);
  const [sedes, setSedes] = useState<SedeItem[]>([]);
  const [activeTab, setActiveTab] = useState<'sedes' | 'dashboard'>('dashboard');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  // Error de conexión con Supabase: la app no muestra datos locales de respaldo
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Sub-pantalla de detalle de sede seleccionada
  const [selectedSedeForSubScreen, setSelectedSedeForSubScreen] = useState<SedeItem | null>(null);
  const [isSubScreenOpen, setIsSubScreenOpen] = useState<boolean>(false);

  // Modal de nueva sede
  const [isNewOpen, setIsNewOpen] = useState<boolean>(false);

  // Notificación flotante (Toast)
  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Sesión expirada o revocada en el servidor: se vuelve a la pantalla de login
  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setSedes([]);
    setHasLoaded(false);
    setLoadError(null);
  }, []);

  // Recuperar la sesión desde la cookie segura del servidor
  useEffect(() => {
    // Limpieza de claves heredadas (login local, SharePoint y ediciones locales)
    localStorage.removeItem('pj_user');
    localStorage.removeItem('pj_sp_token');
    localStorage.removeItem('pj_local_edits');

    fetch('/api/auth/session', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.success && data.usuario) setUser(data.usuario);
      })
      .catch(() => null)
      .finally(() => setIsLoading(false));
  }, []);

  // Consultar las sedes en Supabase (única fuente de datos)
  const loadData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/sedes', { cache: 'no-store' });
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
      showNotification('Sedes judiciales actualizadas en tiempo real', 'success');
    } catch (err) {
      console.error(err);
      setSedes([]);
      setLoadError((err instanceof Error && err.message) || 'No se pudo conectar con la base de datos en la nube.');
    } finally {
      setHasLoaded(true);
      setIsRefreshing(false);
    }
  }, [handleSessionExpired]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  // Departamentos disponibles, obtenidos de las sedes cargadas desde Supabase
  const departamentos = useMemo(
    () => Array.from(new Set(sedes.map(s => s.departamento).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es')),
    [sedes]
  );

  // Manejo de Login y Logout
  const handleLoginSuccess = (usuario: UsuarioSesion) => {
    setUser(usuario);
    showNotification(`Bienvenido, ${usuario.nombre}. Plataforma ON Empresas iniciada.`, 'info');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    handleSessionExpired();
  };

  // Mensaje de error de guardado; si la sesión expiró, además se vuelve al login
  const failRequest = (res: Response | null, data: { error?: string } | null, fallback: string): never => {
    const message = data?.error || fallback;
    showNotification(message, 'error');
    if (res?.status === 401) handleSessionExpired();
    throw new Error(message);
  };

  // Abrir sub-pantalla al hacer clic en cualquier sede
  const handleOpenSedeSubScreen = (sede: SedeItem) => {
    setSelectedSedeForSubScreen(sede);
    setIsSubScreenOpen(true);
  };

  // Guardar edición de sede: solo se refleja en pantalla cuando Supabase confirma el guardado
  const handleSaveSede = async (updatedSede: SedeItem) => {
    const res = await fetch('/api/sedes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: updatedSede.id,
        fields: {
          title: updatedSede.title,
          codigoSede: updatedSede.codigoSede,
          corte: updatedSede.corte,
          distritoJudicial: updatedSede.distritoJudicial,
          circuito: updatedSede.circuito,
          departamento: updatedSede.departamento,
          provincia: updatedSede.provincia,
          direccion: updatedSede.direccion,
          coordenadas: updatedSede.coordenadas,
          anchoBanda: updatedSede.anchoBanda,
          estado: updatedSede.estado,
          fechaProgramada: updatedSede.fechaProgramada,
          responsable: updatedSede.responsable,
          tipoVisita: updatedSede.tipoVisita,
          observaciones: updatedSede.observaciones,
        },
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success) {
      failRequest(res, data, 'No se pudo guardar en la base de datos en la nube.');
    }

    const savedSede = { ...updatedSede, updatedBy: user?.usuario, lastModified: new Date().toISOString() };
    setSedes(prev => prev.map(s => s.id === updatedSede.id ? savedSede : s));
    setSelectedSedeForSubScreen(savedSede);
    showNotification(`Sede "${updatedSede.title}" guardada correctamente.`, 'success');
  };

  // Crear nueva sede: se agrega a la lista con los datos que devuelve Supabase
  const handleAddSede = async (newSedeData: Partial<SedeItem>) => {
    const res = await fetch('/api/sedes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          ...newSedeData,
          title: newSedeData.title || 'Nueva Sede Judicial',
          distritoJudicial: newSedeData.distritoJudicial || newSedeData.corte,
          departamento: newSedeData.departamento || 'Lima',
          estado: newSedeData.estado || 'Pendiente',
          tipoVisita: newSedeData.tipoVisita || 'Migración',
        },
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success || !data.sede) {
      failRequest(res, data, 'No se pudo registrar la sede en la base de datos en la nube.');
    }

    setSedes(prev => [data.sede as SedeItem, ...prev]);
    showNotification(`Sede "${data.sede.title}" registrada con éxito.`, 'success');
  };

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


  return (
    <div className="min-h-screen bg-slate-50 flex font-sans selection:bg-red-600 selection:text-white">
      
      {/* 1. Sidebar a la izquierda para navegación entre Sedes y Dashboards */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        username={user.nombre}
        rol={user.rol}
        onLogout={handleLogout}
        onRefreshData={loadData}
        isRefreshing={isRefreshing}
      />

      {/* 2. Área de Contenido Principal (Usa TODO el ancho disponible) */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        
        {/* Barra superior */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              PROYECTO PODER JUDICIAL
            </h2>
            <span className="text-slate-300">|</span>
            <span className="text-xs text-slate-500 font-medium hidden md:inline">
              ON Empresas • Conectividad & Monitoreo Nacional
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200">
              {activeTab === 'dashboard' ? 'Dashboards & KPIs' : `Gestión de Sedes (${sedes.length} Sedes)`}
            </span>
          </div>
        </header>

        {/* Notificación flotante (Toast) */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50 animate-bounce">
            <div className={`flex items-center gap-2.5 px-4 py-2.5 rounded-md border text-xs font-semibold ${
              notification.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-700'
                : notification.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-slate-900 text-white border-slate-800'
            }`}>
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
          </div>
        )}

        {/* Vista dinámica: Lista de Sedes en página única o Dashboards */}
        <main className="flex-1 w-full px-6 sm:px-8 py-6">
          {loadError ? (
            <div className="max-w-lg mx-auto mt-16 bg-white border border-slate-200 rounded-md p-6 text-center">
              <CloudOff className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                No se pudo cargar la información desde la nube
              </h3>
              <p className="mt-1 text-xs text-slate-500">{loadError}</p>
              <p className="mt-1 text-xs text-slate-400">
                Verifica tu conexión a Internet y vuelve a intentarlo.
              </p>
              <button
                onClick={loadData}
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
              <span>Cargando sedes desde la nube...</span>
            </div>
          ) : activeTab === 'sedes' ? (
            <SedesTable
              sedes={sedes}
              departamentos={departamentos}
              onSelectSede={handleOpenSedeSubScreen}
              onNewSede={puedeCrear(user.rol) ? () => setIsNewOpen(true) : undefined}
            />
          ) : (
            <DashboardPage
              sedes={sedes}
              onSelectSede={handleOpenSedeSubScreen}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-8 py-4 flex items-center justify-between text-xs text-slate-400 font-medium">
          <span>Poder Judicial del Perú • Proyecto de Conectividad Nacional ON Empresas</span>
          <span>Red Corporativa de Telecomunicaciones • ON Empresas</span>
        </footer>

      </div>

      {/* 3. Sub-pantalla Lateral de Detalle y Edición de Sede (Requerimiento 1) */}
      <SedeDetailSubScreen
        sede={selectedSedeForSubScreen}
        isOpen={isSubScreenOpen}
        onClose={() => {
          setIsSubScreenOpen(false);
          setSelectedSedeForSubScreen(null);
        }}
        onSave={handleSaveSede}
        readOnly={!puedeEditar(user.rol)}
      />

      {/* Modal Crear Nueva Sede */}
      <NewSedeModal
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        onAdd={handleAddSede}
        departamentos={departamentos}
      />

    </div>
  );
}
