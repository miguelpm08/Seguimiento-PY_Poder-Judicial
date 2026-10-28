'use client';

import React from 'react';
import {
  Building2,
  BarChart3,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import { Rol } from '@/types/auth';

const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  lector: 'Solo lectura',
};

interface SidebarProps {
  activeTab: 'sedes' | 'dashboard';
  onSelectTab: (tab: 'sedes' | 'dashboard') => void;
  username: string;
  rol: Rol;
  onLogout: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  username,
  rol,
  onLogout,
  onRefreshData,
  isRefreshing,
}: SidebarProps) {
  const navItemClass = (tab: 'sedes' | 'dashboard') =>
    `w-full flex items-center gap-3 px-3.5 py-2 rounded-none rounded-r-md border-l-3 text-xs transition-colors cursor-pointer ${
      activeTab === tab
        ? 'bg-slate-800/90 border-red-600 text-white font-semibold'
        : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 font-medium'
    }`;

  return (
    <aside className="w-64 bg-[#1e222d] text-white border-r border-slate-800 h-screen sticky top-0 flex flex-col justify-between select-none z-30">

      {/* Cabecera / Identidad ON Empresas Oficial & PJ */}
      <div>
        <div className="p-3.5 border-b border-slate-800">
          {/* Contenedor sobrio con el Logo de ON Empresas y Título */}
          <div className="bg-slate-950/40 rounded-md p-3 border border-slate-800 flex flex-col items-center justify-center">
            {/* Placa blanca plana: el logo oficial tiene trazos negros que no se leen sobre fondo oscuro */}
            <div className="w-full bg-white rounded-md border border-slate-800 py-2.5 flex items-center justify-center">
              <img
                src="/logo-on-empresas.png"
                alt="ON Empresas"
                className="h-12 w-auto max-w-full object-contain"
              />
            </div>
            <div className="w-full mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-center">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-300 text-center">
                PROYECTO PODER JUDICIAL
              </span>
            </div>
          </div>
        </div>

        {/* Navegación Principal */}
        <nav className="py-3 pr-3 space-y-0.5 mt-2">
          <div className="flex items-center justify-between pl-4 pt-2 pb-1.5">
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
              Navegación
            </p>
            <button
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-1 rounded-sm text-slate-500 hover:text-slate-200 hover:bg-slate-800/50 transition-colors cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-white' : ''}`} />
            </button>
          </div>

          {/* Opción 1: Dashboards & Métricas (Primero) */}
          <button onClick={() => onSelectTab('dashboard')} className={navItemClass('dashboard')}>
            <BarChart3 className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-white' : 'text-slate-500'}`} />
            <span>Dashboards & KPIs</span>
          </button>

          {/* Opción 2: Lista de Sedes (Segundo) */}
          <button onClick={() => onSelectTab('sedes')} className={navItemClass('sedes')}>
            <Building2 className={`w-4 h-4 ${activeTab === 'sedes' ? 'text-white' : 'text-slate-500'}`} />
            <span>Lista de Sedes</span>
          </button>
        </nav>
      </div>

      {/* Pie del Sidebar: Usuario & Cerrar Sesión */}
      <div className="p-3 border-t border-slate-800">
        <div className="flex items-center justify-between p-2.5 rounded-md bg-slate-950/40 border border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-slate-700 text-white flex items-center justify-center font-semibold text-xs">
              {username.substring(0, 1).toUpperCase()}
            </div>
            <div className="text-left">
              <p className="font-semibold text-xs text-white leading-tight">{username}</p>
              <p className="text-[10px] font-medium text-slate-400">ON Empresas • {ETIQUETA_ROL[rol]}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

    </aside>
  );
}
