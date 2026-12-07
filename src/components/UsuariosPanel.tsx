'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Rol } from '@/types/auth';
import { ProyectoItem } from '@/types/proyecto';
import {
  Users,
  UserPlus,
  Pencil,
  Trash2,
  Save,
  X,
  RefreshCw,
  Shield,
  Eye,
  EyeOff,
  FolderKanban,
} from 'lucide-react';

interface UsuarioAdminItem {
  id: string;
  usuario: string;
  email: string;
  nombre: string;
  rol: Rol | null;
  proyectosPermitidos?: string[] | null;
  createdAt?: string;
  lastSignInAt?: string;
}

interface UsuariosPanelProps {
  proyectos: ProyectoItem[];
  currentUsername: string;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  lector: 'Solo lectura',
};

const BADGE_ROL: Record<Rol, string> = {
  admin: 'bg-red-50 text-red-700 border-red-200',
  editor: 'bg-blue-50 text-blue-700 border-blue-200',
  lector: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function UsuariosPanel({
  proyectos,
  currentUsername,
  onNotify,
}: UsuariosPanelProps) {
  const [usuarios, setUsuarios] = useState<UsuarioAdminItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingUser, setEditingUser] = useState<UsuarioAdminItem | null>(null);
  const [usuario, setUsuario] = useState('');
  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState<Rol>('editor');
  const [accesoTodos, setAccesoTodos] = useState(true);
  const [selectedProyectos, setSelectedProyectos] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const proyectoById = useMemo(
    () => new Map(proyectos.map((p) => [p.id, p.nombre])),
    [proyectos]
  );

  const loadUsuarios = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/usuarios', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !Array.isArray(data.usuarios)) {
        throw new Error(data?.error || 'No se pudo cargar la lista de usuarios.');
      }
      setUsuarios(data.usuarios);
      setError(null);
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Error al consultar usuarios.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/usuarios', { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok || !data?.success || !Array.isArray(data.usuarios)) {
          throw new Error(data?.error || 'No se pudo cargar la lista de usuarios.');
        }
        setUsuarios(data.usuarios);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError((err instanceof Error && err.message) || 'Error al consultar usuarios.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startNew = () => {
    setEditingUser(null);
    setUsuario('');
    setNombre('');
    setRol('editor');
    setAccesoTodos(true);
    setSelectedProyectos([]);
    setPassword('');
    setShowPassword(false);
  };

  const startEdit = (u: UsuarioAdminItem) => {
    setEditingUser(u);
    setUsuario(u.usuario);
    setNombre(u.nombre);
    setRol(u.rol || 'lector');
    if (u.rol === 'admin' || !Array.isArray(u.proyectosPermitidos)) {
      setAccesoTodos(true);
      setSelectedProyectos([]);
    } else {
      setAccesoTodos(false);
      setSelectedProyectos(u.proyectosPermitidos);
    }
    setPassword('');
    setShowPassword(false);
  };

  const toggleProyecto = (proyId: string) => {
    setSelectedProyectos((prev) =>
      prev.includes(proyId) ? prev.filter((id) => id !== proyId) : [...prev, proyId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    if (!editingUser && (!usuario.trim() || password.length < 6)) return;
    if (rol !== 'admin' && !accesoTodos && selectedProyectos.length === 0) {
      onNotify('Selecciona al menos un proyecto o elige "Todos los proyectos".', 'error');
      return;
    }

    const proyectosPermitidosPayload =
      rol === 'admin' || accesoTodos ? null : selectedProyectos;

    setIsSaving(true);
    try {
      if (editingUser) {
        const res = await fetch('/api/usuarios', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingUser.id,
            nombre: nombre.trim(),
            rol,
            proyectosPermitidos: proyectosPermitidosPayload,
            ...(password ? { password } : {}),
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          onNotify(data?.error || 'No se pudo actualizar el usuario.', 'error');
          return;
        }
        setUsuarios((prev) => prev.map((u) => (u.id === editingUser.id ? data.usuario : u)));
        onNotify(`Usuario "${data.usuario.nombre}" actualizado.`, 'success');
        startNew();
      } else {
        const res = await fetch('/api/usuarios', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            usuario: usuario.trim().toLowerCase(),
            nombre: nombre.trim(),
            rol,
            proyectosPermitidos: proyectosPermitidosPayload,
            password,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          onNotify(data?.error || 'No se pudo crear el usuario.', 'error');
          return;
        }
        setUsuarios((prev) =>
          [...prev, data.usuario].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        );
        onNotify(`Usuario "${data.usuario.usuario}" creado correctamente.`, 'success');
        startNew();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (u: UsuarioAdminItem) => {
    if (u.usuario === currentUsername) return;
    if (!window.confirm(`¿Eliminar permanentemente al usuario "${u.nombre}" (${u.usuario})?`)) {
      return;
    }

    const res = await fetch(`/api/usuarios?id=${encodeURIComponent(u.id)}`, {
      method: 'DELETE',
    }).catch(() => null);
    const data = await res?.json().catch(() => null);

    if (!res?.ok || !data?.success) {
      onNotify(data?.error || 'No se pudo eliminar el usuario.', 'error');
      return;
    }

    setUsuarios((prev) => prev.filter((item) => item.id !== u.id));
    if (editingUser?.id === u.id) startNew();
    onNotify(`Usuario "${u.usuario}" eliminado.`, 'info');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Lista de usuarios */}
      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-red-600" />
            <span>Usuarios Registrados ({usuarios.length})</span>
          </h2>
          <button
            type="button"
            onClick={loadUsuarios}
            disabled={isLoading}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
            title="Actualizar lista"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {error ? (
          <div className="p-6 text-center text-xs text-red-600 space-y-2">
            <p>{error}</p>
            <button
              type="button"
              onClick={loadUsuarios}
              className="px-3 py-1.5 rounded-md bg-red-600 text-white font-semibold cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400">Cargando usuarios...</div>
        ) : usuarios.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No hay usuarios registrados.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {usuarios.map((u) => {
              const isSelf = u.usuario === currentUsername;
              const isEditing = editingUser?.id === u.id;
              return (
                <div
                  key={u.id}
                  className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                    isEditing ? 'bg-red-50/40 border-l-3 border-l-red-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 shrink-0 rounded-md bg-slate-800 text-white font-bold text-xs flex items-center justify-center">
                      {u.nombre.substring(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 truncate">{u.nombre}</span>
                        {u.rol ? (
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold border ${BADGE_ROL[u.rol]}`}
                          >
                            {ETIQUETA_ROL[u.rol]}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Sin rol
                          </span>
                        )}
                        {isSelf && (
                          <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-semibold bg-slate-900 text-white">
                            Tú
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono truncate">
                        {u.usuario}
                        {u.lastSignInAt && (
                          <span className="font-sans text-[11px] text-slate-400 ml-2">
                            • Últ. ingreso: {new Date(u.lastSignInAt).toLocaleDateString('es-PE')}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 flex-wrap">
                        <FolderKanban className="w-3 h-3 text-slate-400 shrink-0" />
                        {u.rol === 'admin' || !Array.isArray(u.proyectosPermitidos) ? (
                          <span>Todos los proyectos</span>
                        ) : u.proyectosPermitidos.length === 0 ? (
                          <span className="text-amber-600 font-medium">Sin proyectos asignados</span>
                        ) : (
                          <span className="font-medium text-slate-700">
                            {u.proyectosPermitidos
                              .map((id) => proyectoById.get(id) || 'Proyecto')
                              .join(', ')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(u)}
                      className="px-2.5 py-1.5 rounded-md bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Editar</span>
                    </button>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Eliminar usuario"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Formulario Crear / Editar Usuario */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-5 bg-white border border-slate-200 rounded-md overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-red-600" />
            <span>{editingUser ? `Editar: ${editingUser.usuario}` : 'Agregar Nuevo Usuario'}</span>
          </h2>
          {editingUser && (
            <button
              type="button"
              onClick={startNew}
              className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancelar</span>
            </button>
          )}
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Usuario de acceso *</label>
            <input
              type="text"
              required
              disabled={Boolean(editingUser)}
              value={usuario}
              onChange={(e) => setUsuario(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
              placeholder="Ej. jperez"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono font-semibold text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100 disabled:text-slate-500"
            />
            {!editingUser && (
              <p className="text-[11px] text-slate-400 mt-1">
                Solo minúsculas, números, punto (.), guion (-) o guion bajo (_). Con este texto iniciará sesión.
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Nombre completo *</label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Juan Pérez"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-slate-400" />
              <span>Rol y permisos *</span>
            </label>
            <select
              value={rol}
              disabled={editingUser?.usuario === currentUsername}
              onChange={(e) => {
                const nextRol = e.target.value as Rol;
                setRol(nextRol);
                if (nextRol === 'admin') {
                  setAccesoTodos(true);
                  setSelectedProyectos([]);
                }
              }}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-semibold text-slate-900 focus:border-red-600 outline-none disabled:bg-slate-100"
            >
              <option value="admin">Administrador (acceso total + configuración)</option>
              <option value="editor">Editor (editar circuitos y registrar atenciones)</option>
              <option value="lector">Solo lectura (consulta y exportación)</option>
            </select>
          </div>

          {/* Acceso por proyecto (para editor y lector) */}
          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-2.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-red-600" />
              <span>Acceso a proyectos</span>
            </label>

            {rol === 'admin' ? (
              <p className="text-[11px] text-slate-500">
                Los administradores siempre tienen acceso a todos los proyectos.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="acceso-proyectos"
                      checked={accesoTodos}
                      onChange={() => setAccesoTodos(true)}
                      className="accent-red-600"
                    />
                    <span className="font-medium text-slate-700">Todos los proyectos</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="acceso-proyectos"
                      checked={!accesoTodos}
                      onChange={() => setAccesoTodos(false)}
                      className="accent-red-600"
                    />
                    <span className="font-medium text-slate-700">Solo seleccionados</span>
                  </label>
                </div>

                {!accesoTodos && (
                  <div className="pt-1 space-y-1.5 max-h-40 overflow-y-auto">
                    {proyectos.map((p) => {
                      const checked = selectedProyectos.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-sm border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-red-50/60 border-red-200 text-slate-900 font-semibold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProyecto(p.id)}
                              className="rounded border-slate-300 accent-red-600"
                            />
                            <span className="truncate">{p.nombre}</span>
                          </span>
                          {!p.activo && (
                            <span className="text-[10px] text-slate-400 shrink-0">Inactivo</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {editingUser ? 'Nueva contraseña (opcional)' : 'Contraseña *'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required={!editingUser}
                minLength={password || !editingUser ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  editingUser ? 'Déjalo vacío para mantener la actual' : 'Mínimo 6 caracteres'
                }
                className="w-full pl-3 pr-9 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSaving
                  ? 'Guardando...'
                  : editingUser
                  ? 'Guardar Cambios'
                  : 'Crear Usuario'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
