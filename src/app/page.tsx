'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SedeItem, EstadoSede } from '@/types/sede';
import { INITIAL_SEDES } from '@/lib/mockData';
import LoginScreen from '@/components/LoginScreen';
import Sidebar from '@/components/Sidebar';
import SedesTable from '@/components/SedesTable';
import DashboardPage from '@/components/DashboardPage';
import SedeDetailSubScreen from '@/components/SedeDetailSubScreen';
import NewSedeModal from '@/components/NewSedeModal';
import ConfigTokenModal from '@/components/ConfigTokenModal';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<string | null>(null);
  const [token, setToken] = useState<string>('');
  const [sedes, setSedes] = useState<SedeItem[]>(INITIAL_SEDES);
  const [activeTab, setActiveTab] = useState<'sedes' | 'dashboard'>('sedes');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLiveSharePoint, setIsLiveSharePoint] = useState<boolean>(true);
  const [cloudSource, setCloudSource] = useState<'supabase' | 'sharepoint' | 'sample'>('supabase');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Sub-pantalla de detalle de sede seleccionada
  const [selectedSedeForSubScreen, setSelectedSedeForSubScreen] = useState<SedeItem | null>(null);
  const [isSubScreenOpen, setIsSubScreenOpen] = useState<boolean>(false);

  // Modals auxiliares
  const [isNewOpen, setIsNewOpen] = useState<boolean>(false);
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);

  // Notificación flotante (Toast)
  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Cargar usuario y token de sesión
  useEffect(() => {
    const savedUser = localStorage.getItem('pj_user');
    const savedToken = localStorage.getItem('pj_sp_token');

    if (savedUser) setUser(savedUser);
    if (savedToken) setToken(savedToken);

    setIsLoading(false);
  }, []);

  // Consultar Supabase / SharePoint o Mock Data con soporte de persistencia local
  const loadData = useCallback(async (activeToken: string) => {
    setIsRefreshing(true);
    try {
      const query = activeToken ? `?token=${encodeURIComponent(activeToken)}` : '';
      const res = await fetch(`/api/sharepoint${query}`);
      const data = await res.json();

      let baseSedes = INITIAL_SEDES;
      let isLive = false;
      let sourceName: 'supabase' | 'sharepoint' | 'sample' = 'sample';

      if (data.success && data.sedes) {
        baseSedes = data.sedes;
        isLive = data.source === 'supabase' || data.source === 'sharepoint';
        sourceName = (data.source as any) || 'sample';
      }

      // Fusionar con ediciones locales persistidas para nunca perder cambios
      try {
        const rawEdits = typeof window !== 'undefined' ? localStorage.getItem('pj_local_edits') : null;
        if (rawEdits) {
          const editsMap: Record<string, SedeItem> = JSON.parse(rawEdits);
          baseSedes = baseSedes.map(s => editsMap[s.id] ? { ...s, ...editsMap[s.id] } : s);
        }
      } catch (e) {
        console.warn('Error al aplicar ediciones locales:', e);
      }

      setSedes(baseSedes);
      setIsLiveSharePoint(isLive);
      setCloudSource(sourceName);

      if (sourceName === 'supabase') {
        showNotification('Nube Supabase conectada: 745 sedes activas para todo el equipo', 'success');
      } else if (sourceName === 'sharepoint') {
        showNotification('Sedes sincronizadas en vivo con SharePoint List', 'success');
      }
    } catch (err) {
      console.error(err);
      let fallbackSedes = INITIAL_SEDES;
      try {
        const rawEdits = typeof window !== 'undefined' ? localStorage.getItem('pj_local_edits') : null;
        if (rawEdits) {
          const editsMap: Record<string, SedeItem> = JSON.parse(rawEdits);
          fallbackSedes = fallbackSedes.map(s => editsMap[s.id] ? { ...s, ...editsMap[s.id] } : s);
        }
      } catch (e) {}
      setSedes(fallbackSedes);
      setIsLiveSharePoint(false);
      setCloudSource('sample');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadData(token);
    }
  }, [user, token, loadData]);

  // Manejo de Login y Logout
  const handleLoginSuccess = (username: string) => {
    setUser(username);
    localStorage.setItem('pj_user', username);
    showNotification(`Bienvenido, ${username}. Plataforma ON Empresas iniciada.`, 'info');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('pj_user');
  };

  // Guardar token
  const handleSaveToken = (newToken: string) => {
    setToken(newToken);
    if (newToken) {
      localStorage.setItem('pj_sp_token', newToken);
    } else {
      localStorage.removeItem('pj_sp_token');
    }
    loadData(newToken);
  };

  // Probar conexión en modal
  const handleTestConnection = async (tokenToTest: string) => {
    try {
      const res = await fetch(`/api/sharepoint?token=${encodeURIComponent(tokenToTest)}`);
      const data = await res.json();
      if (data.source === 'sharepoint') {
        return { success: true, message: `¡Conexión Exitosa! Se encontraron ${data.sedes?.length || 0} sedes en BD_Poder_Judicial.` };
      } else {
        return { success: false, message: data.error || 'No se pudo conectar a la lista con ese token.' };
      }
    } catch (e: any) {
      return { success: false, message: e.message || 'Error de red.' };
    }
  };

  // Abrir sub-pantalla al hacer clic en cualquier sede
  const handleOpenSedeSubScreen = (sede: SedeItem) => {
    setSelectedSedeForSubScreen(sede);
    setIsSubScreenOpen(true);
  };

  // Guardar edición de sede desde la sub-pantalla
  const handleSaveSede = async (updatedSede: SedeItem) => {
    // 1. Actualización optimista inmediata en memoria
    setSedes(prev => prev.map(s => s.id === updatedSede.id ? updatedSede : s));
    setSelectedSedeForSubScreen(updatedSede);

    // 2. Guardar en almacenamiento persistente local para no perder cambios nunca
    try {
      if (typeof window !== 'undefined') {
        const rawEdits = localStorage.getItem('pj_local_edits');
        const editsMap: Record<string, SedeItem> = rawEdits ? JSON.parse(rawEdits) : {};
        editsMap[updatedSede.id] = updatedSede;
        localStorage.setItem('pj_local_edits', JSON.stringify(editsMap));
      }
    } catch (err) {
      console.warn('Error guardando en localStorage:', err);
    }

    // 3. Sincronizar en SharePoint Online vía Microsoft Graph
    try {
      await fetch('/api/sharepoint', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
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
            ipRouter: updatedSede.ipRouter,
            anchoBanda: updatedSede.anchoBanda,
            estado: updatedSede.estado,
            fechaProgramada: updatedSede.fechaProgramada,
            responsable: updatedSede.responsable,
            tipoVisita: updatedSede.tipoVisita,
            observaciones: updatedSede.observaciones,
          },
        }),
      });
      showNotification(`Sede "${updatedSede.title}" guardada correctamente.`, 'success');
    } catch (e) {
      console.error(e);
      showNotification('Guardado localmente. Pendiente de sincronizar con SharePoint.', 'info');
    }
  };

  // Crear nueva sede
  const handleAddSede = async (newSedeData: Partial<SedeItem>) => {
    const tempId = String(Date.now());
    const optimisticSede: SedeItem = {
      id: tempId,
      title: newSedeData.title || 'Nueva Sede Judicial',
      codigoSede: newSedeData.codigoSede,
      corte: newSedeData.corte,
      distritoJudicial: newSedeData.distritoJudicial || newSedeData.corte,
      circuito: newSedeData.circuito,
      departamento: newSedeData.departamento || 'Lima',
      provincia: newSedeData.provincia,
      direccion: newSedeData.direccion,
      coordenadas: newSedeData.coordenadas,
      estado: newSedeData.estado || 'Pendiente',
      fechaProgramada: newSedeData.fechaProgramada,
      responsable: newSedeData.responsable,
      tipoVisita: newSedeData.tipoVisita || 'Migración',
      observaciones: newSedeData.observaciones,
    };

    setSedes(prev => [optimisticSede, ...prev]);

    try {
      const res = await fetch('/api/sharepoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          fields: optimisticSede,
        }),
      });
      const data = await res.json();
      if (data.id) {
        setSedes(prev => prev.map(s => s.id === tempId ? { ...s, id: data.id } : s));
      }
      showNotification(`Sede "${optimisticSede.title}" creada y guardada en SharePoint.`, 'success');
    } catch (e) {
      console.error(e);
      showNotification('Error al crear sede en SharePoint', 'error');
    }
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
        username={user}
        onLogout={handleLogout}
        onOpenConfig={() => setIsConfigOpen(true)}
        onRefreshData={() => loadData(token)}
        isRefreshing={isRefreshing}
        isLiveSharePoint={isLiveSharePoint}
      />

      {/* 2. Área de Contenido Principal (Usa TODO el ancho disponible) */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        
        {/* Barra superior */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
              {activeTab === 'sedes' ? 'Gestión de Sedes Judiciales' : 'Centro de Analítica & Dashboards'}
            </h2>
            <span className="text-slate-300">|</span>
            <span className="text-xs text-slate-500 font-medium hidden md:inline">
              ON Empresas • Telecomunicaciones Poder Judicial del Perú
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsConfigOpen(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                cloudSource === 'supabase'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : isLiveSharePoint
                  ? 'bg-blue-50 text-blue-700 border-blue-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${cloudSource === 'supabase' ? 'bg-emerald-500 animate-pulse' : isLiveSharePoint ? 'bg-blue-500' : 'bg-slate-400'}`}></span>
              <span>
                {cloudSource === 'supabase'
                  ? 'Nube Supabase En Vivo (745 Sedes)'
                  : isLiveSharePoint
                  ? 'SharePoint En Vivo'
                  : 'Modo Local'}
              </span>
            </button>
          </div>
        </header>

        {/* Notificación flotante (Toast) */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50 animate-bounce">
            <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold ${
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
          {activeTab === 'sedes' ? (
            <SedesTable
              sedes={sedes}
              onSelectSede={handleOpenSedeSubScreen}
              onNewSede={() => setIsNewOpen(true)}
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
          <span>Sincronización en tiempo real vía Microsoft Graph API</span>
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
      />

      {/* Modal Crear Nueva Sede */}
      <NewSedeModal
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        onAdd={handleAddSede}
      />

      {/* Modal Configuración de Token */}
      <ConfigTokenModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        token={token}
        onSaveToken={handleSaveToken}
        onTestConnection={handleTestConnection}
      />

    </div>
  );
}
