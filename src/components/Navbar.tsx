'use client';

import React from 'react';
import { Building2, RefreshCw, Key, LogOut, ShieldCheck, Database } from 'lucide-react';

interface NavbarProps {
  username: string;
  onLogout: () => void;
  onOpenConfig: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  isLiveSharePoint: boolean;
}

export default function Navbar({
  username,
  onLogout,
  onOpenConfig,
  onRefreshData,
  isRefreshing,
  isLiveSharePoint,
}: NavbarProps) {
  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo y Título */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 shadow-md shadow-amber-500/20">
              <Building2 className="w-5 h-5 font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-base tracking-tight">
                  Poder Judicial
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold uppercase tracking-wider">
                  Sedes & Programación
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Lista SharePoint: <span className="font-mono text-slate-300 font-medium">BD_Poder_Judicial</span>
              </p>
            </div>
          </div>

          {/* Estado de Conexión y Acciones */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Estado de sincronización */}
            <button
              onClick={onOpenConfig}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                isLiveSharePoint
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
              }`}
              title="Configurar conexión SharePoint"
            >
              <span className={`w-2 h-2 rounded-full ${isLiveSharePoint ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span className="hidden sm:inline">
                {isLiveSharePoint ? 'SharePoint En Vivo' : 'Modo Demostración'}
              </span>
              <Key className="w-3.5 h-3.5 ml-0.5 text-slate-400" />
            </button>

            {/* Botón Refrescar */}
            <button
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
              title="Actualizar datos desde SharePoint"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
            </button>

            {/* Separador */}
            <div className="h-6 w-px bg-slate-800 hidden sm:block"></div>

            {/* Usuario y Logout */}
            <div className="flex items-center gap-2 pl-1">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-semibold text-xs">
                {username.substring(0, 1).toUpperCase()}
              </div>
              <div className="hidden md:block text-left text-xs">
                <p className="font-medium text-white leading-tight">{username}</p>
                <p className="text-[10px] text-slate-400">Administrador</p>
              </div>
              <button
                onClick={onLogout}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors ml-1 cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>
      </div>
    </header>
  );
}
