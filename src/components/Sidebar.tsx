'use client';

import React from 'react';
import {
  Building2,
  BarChart3,
  ListFilter,
  Key,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Radio,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface SidebarProps {
  activeTab: 'sedes' | 'dashboard';
  onSelectTab: (tab: 'sedes' | 'dashboard') => void;
  username: string;
  onLogout: () => void;
  onOpenConfig: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  isLiveSharePoint: boolean;
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  username,
  onLogout,
  onOpenConfig,
  onRefreshData,
  isRefreshing,
  isLiveSharePoint,
}: SidebarProps) {
  return (
    <aside className="w-64 bg-white border-r border-slate-200 h-screen sticky top-0 flex flex-col justify-between select-none shadow-sm z-30">
      
      {/* Cabecera / Identidad ON Empresas & PJ */}
      <div>
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          {/* Logo estilo ON Empresas (Rojo y Negro sobre Blanco) */}
          <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-red-600 text-white font-extrabold text-xl shadow-md shadow-red-600/20 tracking-tighter">
            ON
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 tracking-tight text-sm uppercase">
                EMPRESAS
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
            </div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Poder Judicial
            </p>
          </div>
        </div>

        {/* Estado del Servicio / Conectividad */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isLiveSharePoint ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
            <span className="text-[11px] font-medium text-slate-700">
              {isLiveSharePoint ? 'SharePoint En Vivo' : 'Modo Demo'}
            </span>
          </div>
          <button
            onClick={onRefreshData}
            disabled={isRefreshing}
            className="p-1 rounded text-slate-400 hover:text-slate-800 transition-colors"
            title="Sincronizar ahora"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-red-600' : ''}`} />
          </button>
        </div>

        {/* Navegación Principal */}
        <nav className="p-3 space-y-1.5">
          <p className="px-3 pt-3 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Navegación
          </p>

          {/* Opción 1: Lista de Sedes (Página única de sedes) */}
          <button
            onClick={() => onSelectTab('sedes')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'sedes'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Building2 className={`w-4 h-4 ${activeTab === 'sedes' ? 'text-white' : 'text-slate-400'}`} />
              <span>Lista de Sedes</span>
            </div>
            {activeTab === 'sedes' && <ChevronRight className="w-4 h-4 text-white/80" />}
          </button>

          {/* Opción 2: Dashboards & Métricas */}
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <BarChart3 className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-white' : 'text-slate-400'}`} />
              <span>Dashboards & KPIs</span>
            </div>
            {activeTab === 'dashboard' && <ChevronRight className="w-4 h-4 text-white/80" />}
          </button>
        </nav>

        {/* Acceso a Configuración de Conexión SharePoint */}
        <div className="px-3 mt-4">
          <p className="px-3 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Integración
          </p>
          <button
            onClick={onOpenConfig}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200 transition-colors cursor-pointer"
          >
            <Key className="w-4 h-4 text-red-600" />
            <div className="text-left leading-tight">
              <span className="block font-semibold text-slate-800">Conexión SharePoint</span>
              <span className="text-[10px] text-slate-500 font-mono">BD_Poder_Judicial</span>
            </div>
          </button>
        </div>
      </div>

      {/* Pie del Sidebar: Usuario Miguel & Cerrar Sesión */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-bold text-xs">
              {username.substring(0, 1).toUpperCase()}
            </div>
            <div className="text-left">
              <p className="font-bold text-xs text-slate-900 leading-tight">{username}</p>
              <p className="text-[10px] font-medium text-red-600">ON Empresas PJ</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

    </aside>
  );
}
