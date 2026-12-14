'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Building2,
  BarChart3,
  RefreshCw,
  LogOut,
  Settings,
  FolderKanban,
  History,
  Kanban,
  CalendarClock,
  ChevronsUpDown,
  KeyRound,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Rol, puedeCrear } from '@/types/auth';
import { ProyectoItem } from '@/types/proyecto';

export type ActiveTab =
  | 'sedes'
  | 'dashboard'
  | 'atenciones'
  | 'tablero'
  | 'programacion_tst'
  | 'configuracion';

const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  lector: 'Solo lectura',
};

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  proyectos: ProyectoItem[];
  selectedProyectoId: string;
  onSelectProyecto: (proyectoId: string) => void;
  username: string;
  userHandle: string;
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
  userHandle,
  rol,
  onLogout,
  onRefreshData,
  isRefreshing,
}: SidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);

  // Cerrar menú desplegable del usuario al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!passwordModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [passwordModalOpen]);

  const navItemClass = (tab: ActiveTab) =>
    `w-full flex items-center gap-3 px-3.5 py-2 rounded-none rounded-r-md border-l-3 text-xs transition-colors cursor-pointer ${
      activeTab === tab
        ? 'bg-slate-800/90 border-[#FF3B00] text-white font-semibold'
        : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 font-medium'
    }`;

  const proyectosActivos = proyectos.filter((p) => p.activo);

  const openPasswordModal = () => {
    setMenuOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswords(false);
    setPwError('');
    setPwSuccess(false);
    setPasswordModalOpen(true);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Las contraseñas nuevas no coinciden.');
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setPwError(data?.error || 'No se pudo cambiar la contraseña.');
        return;
      }
      setPwSuccess(true);
      setTimeout(() => {
        setPasswordModalOpen(false);
        setPwSuccess(false);
      }, 1100);
    } catch {
      setPwError('Error de conexión con el servidor.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <>
      <aside className="w-64 shrink-0 bg-[#1e222d] text-white border-r border-slate-800 h-screen sticky top-0 flex flex-col justify-between select-none z-30">
        {/* Parte superior: Logo integrado (altura exacta h-16 alineada con el header) + Navegación */}
        <div>
          <div className="h-16 px-4 border-b border-slate-800 flex items-center gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 64 64"
              fill="none"
              className="w-9 h-9 shrink-0"
              aria-label="ON Empresas"
            >
              <circle cx="19" cy="32" r="10.5" stroke="#FFFFFF" strokeWidth="5.4" />
              <path
                d="M35.5 42.5 V22.5 C35.5 20.6 37.5 19.5 39.1 20.4 L49.5 26.4"
                stroke="#FF3B00"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M42.5 37.6 L52.9 43.6 C54.5 44.5 56.5 43.4 56.5 41.5 V21.5"
                stroke="#FF3B00"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="min-w-0">
              <span className="block text-[15px] font-bold tracking-tight text-white leading-none">
                ON <span className="font-medium text-slate-300">Empresas</span>
              </span>
            </div>
          </div>

          {/* Navegación Principal (nuevo orden) */}
          <nav className="py-3 pr-3 space-y-0.5 mt-1">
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
              <span>Resumen general</span>
            </button>

            <button onClick={() => onSelectTab('tablero')} className={navItemClass('tablero')}>
              <Kanban className={`w-4 h-4 ${activeTab === 'tablero' ? 'text-white' : 'text-slate-500'}`} />
              <span>Backlog & Cronograma</span>
            </button>

            <button onClick={() => onSelectTab('sedes')} className={navItemClass('sedes')}>
              <Building2 className={`w-4 h-4 ${activeTab === 'sedes' ? 'text-white' : 'text-slate-500'}`} />
              <span>Lista de Circuitos</span>
            </button>

            <button onClick={() => onSelectTab('atenciones')} className={navItemClass('atenciones')}>
              <History className={`w-4 h-4 ${activeTab === 'atenciones' ? 'text-white' : 'text-slate-500'}`} />
              <span>Histórico de Atenciones</span>
            </button>

            <button
              onClick={() => onSelectTab('programacion_tst')}
              className={navItemClass('programacion_tst')}
            >
              <CalendarClock
                className={`w-4 h-4 ${activeTab === 'programacion_tst' ? 'text-white' : 'text-slate-500'}`}
              />
              <span>Programación TST</span>
            </button>
          </nav>
        </div>

        {/* Parte inferior: Selector de Proyecto Activo + Menú desplegable del Usuario */}
        <div className="p-3 border-t border-slate-800 space-y-2.5">
          {/* Selector de Proyecto Activo */}
          <div className="space-y-1.5 px-0.5">
            <label
              htmlFor="sidebar-project-select"
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400"
            >
              <FolderKanban className="w-3 h-3 text-[#FF3B00]" />
              <span>Proyecto Activo</span>
            </label>
            <select
              id="sidebar-project-select"
              value={selectedProyectoId}
              onChange={(e) => onSelectProyecto(e.target.value)}
              disabled={proyectosActivos.length === 0}
              className="w-full px-2.5 py-2 rounded-md bg-slate-900/90 border border-slate-700/80 text-xs font-semibold text-white outline-none focus:border-[#FF3B00] transition-colors cursor-pointer truncate"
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

          {/* Usuario con menú desplegable hacia arriba */}
          <div ref={userMenuRef} className="relative">
            {menuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-2 rounded-md bg-[#161922] border border-slate-700 shadow-xl overflow-hidden z-40">
                {/* Encabezado de cuenta */}
                <div className="px-3 py-2.5 border-b border-slate-800 bg-slate-950/40">
                  <p className="text-xs font-bold text-white truncate">{username}</p>
                  <p className="text-[11px] text-slate-400 font-mono truncate">
                    @{userHandle} • <span className="font-sans">{ETIQUETA_ROL[rol]}</span>
                  </p>
                </div>

                {/* Opciones */}
                <div className="p-1.5 space-y-0.5 text-xs">
                  {puedeCrear(rol) && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectTab('configuracion');
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-left transition-colors cursor-pointer ${
                        activeTab === 'configuracion'
                          ? 'bg-slate-800 text-white font-semibold'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-400" />
                      <span>Configuración</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openPasswordModal}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-left text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    <span>Cambiar mi contraseña</span>
                  </button>

                  <div className="my-1 border-t border-slate-800" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-left text-red-400 hover:bg-red-500/15 hover:text-red-300 font-medium transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className={`w-full flex items-center justify-between p-2.5 rounded-md border transition-colors cursor-pointer ${
                menuOpen
                  ? 'bg-slate-800/90 border-slate-600'
                  : 'bg-slate-950/40 border-slate-800 hover:bg-slate-800/60'
              }`}
              title="Opciones de cuenta"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 shrink-0 rounded-md bg-slate-700 text-white flex items-center justify-center font-semibold text-xs">
                  {username.substring(0, 1).toUpperCase()}
                </div>
                <div className="text-left min-w-0">
                  <p className="font-semibold text-xs text-white leading-tight truncate">{username}</p>
                  <p className="text-[10px] font-medium text-slate-400 truncate">
                    {ETIQUETA_ROL[rol]}
                  </p>
                </div>
              </div>
              <ChevronsUpDown className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </div>
      </aside>

      {/* Modal: Cambiar mi contraseña */}
      {passwordModalOpen && (
        <div
          onClick={() => setPasswordModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 cursor-pointer overscroll-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-md w-full max-w-md shadow-lg overflow-hidden text-xs cursor-default [contain:layout_paint]"
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-red-600" />
                <h3 className="text-sm font-bold text-slate-900">Cambiar mi contraseña</h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="p-5 space-y-4">
              {pwError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pwError}</span>
                </div>
              )}

              {pwSuccess && (
                <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Contraseña actualizada correctamente.</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Contraseña actual *</label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nueva contraseña *</label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Confirmar nueva contraseña *
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPasswords ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}</span>
              </button>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  disabled={pwSaving}
                  className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pwSaving || pwSuccess}
                  className="px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold cursor-pointer"
                >
                  {pwSaving ? 'Guardando...' : 'Actualizar contraseña'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
