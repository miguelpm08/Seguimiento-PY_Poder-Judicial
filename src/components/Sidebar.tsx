'use client';

import React from 'react';
import {
  Building2,
  BarChart3,
  RefreshCw,
  LogOut,
  ChevronRight,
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
    <aside className="w-64 bg-gradient-to-b from-[#9b1c28] via-[#85141f] to-[#6d0d17] text-white border-r border-[#630b14] h-screen sticky top-0 flex flex-col justify-between select-none shadow-xl z-30">
      
      {/* Cabecera / Identidad ON Empresas Oficial & PJ */}
      <div>
        <div className="p-3.5 border-b border-white/15">
          {/* Tarjeta Ejecutiva Blanca con el Logo de ON Empresas y Título */}
          <div className="bg-white rounded-xl p-4 shadow-lg shadow-black/15 border border-white/40 flex flex-col items-center justify-center">
            <img
              src="/logo-on-empresas.png"
              alt="ON Empresas"
              className="h-14 w-auto max-w-full object-contain"
            />
            <div className="w-full mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-center">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-800 text-center">
                PROYECTO PODER JUDICIAL
              </span>
            </div>
          </div>
        </div>

        {/* Navegación Principal */}
        <nav className="p-3 space-y-1.5 mt-2">
          <div className="flex items-center justify-between px-3 pt-2 pb-1.5">
            <p className="text-[10px] font-bold text-red-100/70 uppercase tracking-widest">
              Navegación
            </p>
            <button
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-1 rounded text-red-200/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-white' : ''}`} />
            </button>
          </div>

          {/* Opción 1: Dashboards & Métricas (Primero) */}
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white text-[#85141f] font-black shadow-lg shadow-black/20'
                : 'text-red-100/90 hover:bg-white/12 hover:text-white font-semibold'
            }`}
          >
            <div className="flex items-center gap-3">
              <BarChart3 className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-[#85141f]' : 'text-red-200/80'}`} />
              <span>Dashboards & KPIs</span>
            </div>
            {activeTab === 'dashboard' && <ChevronRight className="w-4 h-4 text-[#85141f]" />}
          </button>

          {/* Opción 2: Lista de Sedes (Segundo) */}
          <button
            onClick={() => onSelectTab('sedes')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs transition-all cursor-pointer ${
              activeTab === 'sedes'
                ? 'bg-white text-[#85141f] font-black shadow-lg shadow-black/20'
                : 'text-red-100/90 hover:bg-white/12 hover:text-white font-semibold'
            }`}
          >
            <div className="flex items-center gap-3">
              <Building2 className={`w-4 h-4 ${activeTab === 'sedes' ? 'text-[#85141f]' : 'text-red-200/80'}`} />
              <span>Lista de Sedes</span>
            </div>
            {activeTab === 'sedes' && <ChevronRight className="w-4 h-4 text-[#85141f]" />}
          </button>
        </nav>
      </div>

      {/* Pie del Sidebar: Usuario & Cerrar Sesión */}
      <div className="p-3 border-t border-white/15 bg-black/20 backdrop-blur-xs">
        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-black/25 border border-white/10 shadow-inner">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white text-[#85141f] flex items-center justify-center font-black text-xs shadow-sm">
              {username.substring(0, 1).toUpperCase()}
            </div>
            <div className="text-left">
              <p className="font-bold text-xs text-white leading-tight">{username}</p>
              <p className="text-[10px] font-semibold text-red-200/90">ON Empresas</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg text-red-200/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

    </aside>
  );
}
