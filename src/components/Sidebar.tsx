'use client';

import React from 'react';
import {
  Building2,
  BarChart3,
  RefreshCw,
  LogOut,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

interface SidebarProps {
  activeTab: 'sedes' | 'dashboard';
  onSelectTab: (tab: 'sedes' | 'dashboard') => void;
  username: string;
  onLogout: () => void;
  onOpenConfig?: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  isLiveSharePoint?: boolean;
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  username,
  onLogout,
  onRefreshData,
  isRefreshing,
}: SidebarProps) {
  return (
    <aside className="w-64 bg-gradient-to-b from-[#68111b] via-[#560d15] to-[#42080e] text-white border-r border-[#3a060c] h-screen sticky top-0 flex flex-col justify-between select-none shadow-xl z-30">
      
      {/* Cabecera / Identidad ON Empresas Oficial & PJ */}
      <div>
        <div className="p-4 border-b border-white/10">
          {/* Tarjeta Blanca con el Logo Original de ON Empresas */}
          <div className="bg-white rounded-2xl p-3.5 shadow-lg shadow-black/20 flex items-center justify-center">
            <img
              src="/logo-on-empresas.png"
              alt="ON Empresas"
              className="h-11 w-auto object-contain"
            />
          </div>

          <div className="mt-3 text-center">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-200/90 block">
              Proyecto Poder Judicial
            </span>
            <span className="text-[9px] font-semibold text-rose-300/60 uppercase tracking-wider block mt-0.5">
              Telecomunicaciones & Conectividad
            </span>
          </div>
        </div>

        {/* Navegación Principal */}
        <nav className="p-3 space-y-1.5 mt-2">
          <div className="flex items-center justify-between px-3 pt-2 pb-1.5">
            <p className="text-[10px] font-bold text-rose-200/60 uppercase tracking-widest">
              Navegación
            </p>
            <button
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-1 rounded text-rose-300/70 hover:text-white hover:bg-white/10 transition-colors"
              title="Actualizar datos"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-rose-200' : ''}`} />
            </button>
          </div>

          {/* Opción 1: Dashboards & Métricas (Primero) */}
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white text-[#560d15] font-black shadow-lg shadow-black/25'
                : 'text-rose-100/80 hover:bg-white/10 hover:text-white font-semibold'
            }`}
          >
            <div className="flex items-center gap-3">
              <BarChart3 className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-[#560d15]' : 'text-rose-200/70'}`} />
              <span>Dashboards & KPIs</span>
            </div>
            {activeTab === 'dashboard' && <ChevronRight className="w-4 h-4 text-[#560d15]" />}
          </button>

          {/* Opción 2: Lista de Sedes (Segundo) */}
          <button
            onClick={() => onSelectTab('sedes')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs transition-all cursor-pointer ${
              activeTab === 'sedes'
                ? 'bg-white text-[#560d15] font-black shadow-lg shadow-black/25'
                : 'text-rose-100/80 hover:bg-white/10 hover:text-white font-semibold'
            }`}
          >
            <div className="flex items-center gap-3">
              <Building2 className={`w-4 h-4 ${activeTab === 'sedes' ? 'text-[#560d15]' : 'text-rose-200/70'}`} />
              <span>Lista de Sedes</span>
            </div>
            {activeTab === 'sedes' && <ChevronRight className="w-4 h-4 text-[#560d15]" />}
          </button>
        </nav>
      </div>

      {/* Pie del Sidebar: Usuario & Cerrar Sesión */}
      <div className="p-3 border-t border-white/10 bg-black/20 backdrop-blur-xs">
        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-black/30 border border-white/10 shadow-inner">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white text-[#560d15] flex items-center justify-center font-black text-xs shadow-sm">
              {username.substring(0, 1).toUpperCase()}
            </div>
            <div className="text-left">
              <p className="font-bold text-xs text-white leading-tight">{username}</p>
              <p className="text-[10px] font-semibold text-rose-300">ON Empresas</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg text-rose-300/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

    </aside>
  );
}
