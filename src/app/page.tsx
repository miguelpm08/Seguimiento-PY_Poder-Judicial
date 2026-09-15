'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SedeItem, EstadoProgramacion } from '@/types/sede';
import { INITIAL_SEDES } from '@/lib/mockData';
import LoginScreen from '@/components/LoginScreen';
import Sidebar from '@/components/Sidebar';
import SedesTable from '@/components/SedesTable';
import DashboardPage from '@/components/DashboardPage';
import EditSedeModal from '@/components/EditSedeModal';
import NewSedeModal from '@/components/NewSedeModal';
import ConfigTokenModal from '@/components/ConfigTokenModal';
import { CheckCircle2, AlertCircle, Sparkles, Building2 } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<string | null>(null);
  const [token, setToken] = useState<string>('');
  const [sedes, setSedes] = useState<SedeItem[]>(INITIAL_SEDES);
  const [activeTab, setActiveTab] = useState<'sedes' | 'dashboard'>('sedes');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLiveSharePoint, setIsLiveSharePoint] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Modals state
  const [editingSede, setEditingSede] = useState<SedeItem | null>(null);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [isNewOpen, setIsNewOpen] = useState<boolean>(false);
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);

  // Notificación flotante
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

  // Función para consultar SharePoint o Mock Data
  const loadData = useCallback(async (activeToken: string) => {
    setIsRefreshing(true);
    try {
      const query = activeToken ? `?token=${encodeURIComponent(activeToken)}` : '';
      const res = await fetch(`/api/sharepoint${query}`);
      const data = await res.json();

      if (data.success && data.sedes) {
        setSedes(data.sedes);
        setIsLiveSharePoint(data.source === 'sharepoint');
        if (data.source === 'sharepoint') {
          showNotification('Sedes sincronizadas en vivo con SharePoint List', 'success');
        }
      } else {
        setSedes(INITIAL_SEDES);
        setIsLiveSharePoint(false);
      }
    } catch (err) {
      console.error(err);
      setSedes(INITIAL_SEDES);
      setIsLiveSharePoint(false);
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

  // Guardar edición de sede
  const handleSaveSede = async (updatedSede: SedeItem) => {
    setSedes(prev => prev.map(s => s.id === updatedSede.id ? updatedSede : s));

    try {
      await fetch('/api/sharepoint', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          itemId: updatedSede.id,
          fields: updatedSede,
        }),
      });
      showNotification(`Sede "${updatedSede.title}" guardada correctamente en SharePoint.`, 'success');
    } catch (e) {
      console.error(e);
      showNotification('Error al sincronizar con SharePoint', 'error');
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
      estadoOperativo: newSedeData.estadoOperativo || 'Operativo',
      fechaProgramada: newSedeData.fechaProgramada,
      estadoProgramacion: newSedeData.estadoProgramacion || 'Pendiente',
      responsable: newSedeData.responsable,
      tipoVisita: newSedeData.tipoVisita || 'Inspección',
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

  // Cambio rápido de estado
  const handleQuickStatusChange = async (sedeId: string, newStatus: EstadoProgramacion) => {
    const sede = sedes.find(s => s.id === sedeId);
    if (!sede) return;

    const updated = { ...sede, estadoProgramacion: newStatus };
    handleSaveSede(updated);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-red-600">
        <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Pantalla de Inicio de Sesión (Miguel / Miguel1234)
  if (!user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans selection:bg-red-600 selection:text-white">
      
      {/* 1. Sidebar a la izquierda para selección de páginas (Estilo ON Empresas) */}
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

      {/* 2. Área de Contenido Principal (Usa TODO el ancho para Escritorio) */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        
        {/* Barra superior de estado y bienvenida para escritorio */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
              {activeTab === 'sedes' ? 'Gestión de Sedes Judiciales' : 'Centro de Analítica & Dashboards'}
            </h2>
            <span className="text-slate-300">|</span>
            <span className="text-xs text-slate-500 font-medium hidden md:inline">
              ON Empresas • Telecomunicaciones Poder Judicial
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsConfigOpen(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                isLiveSharePoint
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isLiveSharePoint ? 'bg-emerald-500 animate-pulse' : 'bg-red-600'}`}></span>
              <span>{isLiveSharePoint ? 'SharePoint En Vivo' : 'Conectar SharePoint Real'}</span>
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

        {/* Vista dinámica: Lista de Sedes (Página única de tabla) o Dashboards */}
        <main className="flex-1 w-full px-6 sm:px-8 py-6">
          {activeTab === 'sedes' ? (
            <SedesTable
              sedes={sedes}
              onEditSede={(sede) => {
                setEditingSede(sede);
                setIsEditOpen(true);
              }}
              onNewSede={() => setIsNewOpen(true)}
              onQuickStatusChange={handleQuickStatusChange}
            />
          ) : (
            <DashboardPage
              sedes={sedes}
              onSelectSede={(sede) => {
                setEditingSede(sede);
                setIsEditOpen(true);
              }}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-8 py-4 flex items-center justify-between text-xs text-slate-400 font-medium">
          <span>Poder Judicial del Perú • Proyecto de Conectividad Nacional ON Empresas</span>
          <span>Sincronización en tiempo real vía Microsoft Graph API</span>
        </footer>

      </div>

      {/* Modal Editar / Programar Sede */}
      <EditSedeModal
        sede={editingSede}
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditingSede(null);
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
