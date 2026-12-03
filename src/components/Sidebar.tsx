'use client';

import React from 'react';
import Image from 'next/image';
import {
  Building2,
  BarChart3,
  RefreshCw,
  LogOut,
  Settings,
  FolderKanban,
  History,
  Kanban,
} from 'lucide-react';
import { Rol, puedeCrear } from '@/types/auth';
import { ProyectoItem } from '@/types/proyecto';

export type ActiveTab = 'sedes' | 'dashboard' | 'atenciones' | 'tablero' | 'configuracion';

const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  lector: 'Solo lectura',
};

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  proyectos: ProyectoItem[];
  selectedProyectoId: string; // UUID del proyecto o 'all'
  onSelectProyecto: (proyectoId: string) => void;
  username: string;
  rol: Rol;
  onLogout: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  proyectos,
  selectedProyectoId,
  onSelectProyecto,
  username,
  rol,
  onLogout,
  onRefreshData,
  isRefreshing,
}: SidebarProps) {
  const navItemClass = (tab: ActiveTab) =>
    `w-full flex items-center gap-3 px-3.5 py-2 rounded-none rounded-r-md border-l-3 text-xs transition-colors cursor-pointer ${
      activeTab === tab
        ? 'bg-slate-800/90 border-red-600 text-white font-semibold'
        : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 font-medium'
    }`;

  const proyectosActivos = proyectos.filter((p) => p.activo);

  return (
    <aside className="w-64 shrink-0 bg-[#1e222d] text-white border-r border-slate-800 h-screen sticky top-0 flex flex-col justify-between select-none z-30">
      {/* Cabecera / Identidad ON Empresas & Selector de Proyecto */}
      <div>
        <div className="p-3.5 border-b border-slate-800">
          <div className="bg-slate-950/40 rounded-md p-3 border border-slate-800 flex flex-col items-center justify-center">
            <div className="w-full bg-white rounded-md border border-slate-800 py-2.5 flex items-center justify-center">
              <Image
                src="/logo-on-empresas.png"
                alt="ON Empresas"
                width={1024}
                height={778}
                className="h-12 w-auto max-w-full object-contain"
              />
            </div>

            {/* Selector de Proyecto Activo */}
            <div className="w-full mt-2.5 pt-2.5 border-t border-slate-800 space-y-1.5">
              <label
                htmlFor="sidebar-project-select"
                className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400"
              >
                <FolderKanban className="w-3 h-3 text-red-500" />
                <span>Proyecto Activo</span>
              </label>
              <select
                id="sidebar-project-select"
                value={selectedProyectoId}
                onChange={(e) => onSelectProyecto(e.target.value)}
                disabled={proyectosActivos.length === 0}
                className="w-full px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-xs font-semibold text-white outline-none focus:border-red-500 transition-colors cursor-pointer truncate"
              >
                {proyectosActivos.length > 1 && (
                  <option value="all">Todos los proyectos ({proyectosActivos.length})</option>
                )}
                {proyectosActivos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
                {proyectosActivos.length === 0 && (
                  <option value="">Sin proyectos activos</option>
                )}
              </select>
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

          <button onClick={() => onSelectTab('dashboard')} className={navItemClass('dashboard')}>
            <BarChart3 className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-white' : 'text-slate-500'}`} />
            <span>Dashboards & KPIs</span>
          </button>

          <button onClick={() => onSelectTab('sedes')} className={navItemClass('sedes')}>
            <Building2 className={`w-4 h-4 ${activeTab === 'sedes' ? 'text-white' : 'text-slate-500'}`} />
            <span>Lista de Circuitos</span>
          </button>

          <button onClick={() => onSelectTab('atenciones')} className={navItemClass('atenciones')}>
            <History className={`w-4 h-4 ${activeTab === 'atenciones' ? 'text-white' : 'text-slate-500'}`} />
            <span>Histórico de Atenciones</span>
          </button>

          <button onClick={() => onSelectTab('tablero')} className={navItemClass('tablero')}>
            <Kanban className={`w-4 h-4 ${activeTab === 'tablero' ? 'text-white' : 'text-slate-500'}`} />
            <span>Backlog & Cronograma</span>
          </button>

          {puedeCrear(rol) && (
            <>
              <div className="pl-4 pt-4 pb-1.5">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
                  Administración
                </p>
              </div>
              <button onClick={() => onSelectTab('configuracion')} className={navItemClass('configuracion')}>
                <Settings className={`w-4 h-4 ${activeTab === 'configuracion' ? 'text-white' : 'text-slate-500'}`} />
                <span>Configuración</span>
              </button>
            </>
          )}
        </nav>
      </div>

      {/* Pie del Sidebar: Usuario & Cerrar Sesión */}
      <div className="p-3 border-t border-slate-800">
        <div className="flex items-center justify-between p-2.5 rounded-md bg-slate-950/40 border border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-md bg-slate-700 text-white flex items-center justify-center font-semibold text-xs">
              {username.substring(0, 1).toUpperCase()}
            </div>
            <div className="text-left min-w-0">
              <p className="font-semibold text-xs text-white leading-tight truncate">{username}</p>
              <p className="text-[10px] font-medium text-slate-400 truncate">ON Empresas • {ETIQUETA_ROL[rol]}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors cursor-pointer shrink-0"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
