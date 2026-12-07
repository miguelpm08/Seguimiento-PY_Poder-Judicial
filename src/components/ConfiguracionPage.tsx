'use client';

import React, { useState } from 'react';
import {
  CampoPersonalizado,
  ProyectoItem,
  TipoCampoPersonalizado,
} from '@/types/proyecto';
import {
  FolderKanban,
  Plus,
  Save,
  Trash2,
  CheckCircle2,
  Power,
  Pencil,
  Layers,
  X,
  Users,
} from 'lucide-react';
import UsuariosPanel from './UsuariosPanel';

interface ConfiguracionPageProps {
  proyectos: ProyectoItem[];
  selectedProyectoId: string;
  currentUsername: string;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
  onSelectProyecto: (proyectoId: string) => void;
  onCreateProyecto: (fields: Omit<ProyectoItem, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'updatedBy'>) => Promise<void>;
  onUpdateProyecto: (
    id: string,
    fields: Partial<Omit<ProyectoItem, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'updatedBy'>>
  ) => Promise<void>;
}

interface FormProyecto {
  nombre: string;
  cliente: string;
  codigoProyecto: string;
  jefeProyecto: string;
  gestorProyecto: string;
  fechaInicio: string;
  fechaFin: string;
  descripcion: string;
  activo: boolean;
  camposPersonalizados: CampoPersonalizado[];
}

const EMPTY_FORM: FormProyecto = {
  nombre: '',
  cliente: '',
  codigoProyecto: '',
  jefeProyecto: '',
  gestorProyecto: '',
  fechaInicio: '',
  fechaFin: '',
  descripcion: '',
  activo: true,
  camposPersonalizados: [],
};

function toFieldKey(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export default function ConfiguracionPage({
  proyectos,
  selectedProyectoId,
  currentUsername,
  onNotify,
  onSelectProyecto,
  onCreateProyecto,
  onUpdateProyecto,
}: ConfiguracionPageProps) {
  const [subTab, setSubTab] = useState<'proyectos' | 'usuarios'>('proyectos');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormProyecto>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  // Estado temporal para agregar un nuevo campo propio al proyecto
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<TipoCampoPersonalizado>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newFieldShowInTable, setNewFieldShowInTable] = useState(false);

  const startNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setNewFieldLabel('');
    setNewFieldType('text');
    setNewFieldOptions('');
    setNewFieldShowInTable(false);
  };

  const startEdit = (p: ProyectoItem) => {
    setEditingId(p.id);
    setForm({
      nombre: p.nombre,
      cliente: p.cliente || '',
      codigoProyecto: p.codigoProyecto || '',
      jefeProyecto: p.jefeProyecto || '',
      gestorProyecto: p.gestorProyecto || '',
      fechaInicio: p.fechaInicio || '',
      fechaFin: p.fechaFin || '',
      descripcion: p.descripcion || '',
      activo: p.activo,
      camposPersonalizados: p.camposPersonalizados.map((c) => ({
        ...c,
        options: c.options ? [...c.options] : undefined,
      })),
    });
    setNewFieldLabel('');
    setNewFieldType('text');
    setNewFieldOptions('');
    setNewFieldShowInTable(false);
  };

  const handleAddCustomField = () => {
    const label = newFieldLabel.trim();
    const key = toFieldKey(label);
    if (!label || !key) return;
    if (form.camposPersonalizados.some((c) => c.key === key)) return;

    const options =
      newFieldType === 'select'
        ? newFieldOptions
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;

    setForm((prev) => ({
      ...prev,
      camposPersonalizados: [
        ...prev.camposPersonalizados,
        {
          key,
          label,
          type: newFieldType,
          ...(options && options.length > 0 ? { options } : {}),
          showInTable: newFieldShowInTable,
        },
      ],
    }));

    setNewFieldLabel('');
    setNewFieldType('text');
    setNewFieldOptions('');
    setNewFieldShowInTable(false);
  };

  const handleRemoveCustomField = (key: string) => {
    setForm((prev) => ({
      ...prev,
      camposPersonalizados: prev.camposPersonalizados.filter((c) => c.key !== key),
    }));
  };

  const handleToggleShowInTable = (key: string) => {
    setForm((prev) => ({
      ...prev,
      camposPersonalizados: prev.camposPersonalizados.map((c) =>
        c.key === key ? { ...c, showInTable: !c.showInTable } : c
      ),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;

    setIsSaving(true);
    try {
      if (editingId) {
        await onUpdateProyecto(editingId, form);
      } else {
        await onCreateProyecto(form);
        startNew();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActivo = async (p: ProyectoItem) => {
    await onUpdateProyecto(p.id, { activo: !p.activo });
  };

  return (
    <div className="w-full space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
            Administración de Plataforma
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
            Configuración
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Administra los proyectos activos, sus campos adicionales y las cuentas de acceso.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSubTab('proyectos')}
              className={`px-3.5 py-1.5 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                subTab === 'proyectos'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Proyectos</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('usuarios')}
              className={`px-3.5 py-1.5 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                subTab === 'usuarios'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Usuarios</span>
            </button>
          </div>

          {subTab === 'proyectos' && (
            <button
              type="button"
              onClick={startNew}
              className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Proyecto</span>
            </button>
          )}
        </div>
      </div>

      {subTab === 'usuarios' ? (
        <UsuariosPanel
          proyectos={proyectos}
          currentUsername={currentUsername}
          onNotify={onNotify}
        />
      ) : (
      /* Contenido en 2 columnas: Catálogo de proyectos + Editor */
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Lista de Proyectos */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-red-600" />
              <span>Proyectos Registrados ({proyectos.length})</span>
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {proyectos.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No hay proyectos registrados todavía. Crea el primero desde el formulario.
              </div>
            ) : (
              proyectos.map((p) => {
                const isSelected = p.id === selectedProyectoId;
                const isEditing = p.id === editingId;
                return (
                  <div
                    key={p.id}
                    className={`p-4 transition-colors ${
                      isEditing ? 'bg-red-50/40 border-l-3 border-l-red-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-900 truncate">{p.nombre}</h3>
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold border ${
                              p.activo
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {p.activo ? 'Activo' : 'Inactivo'}
                          </span>
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-slate-900 text-white">
                              En vista
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {p.cliente || 'Sin cliente'} {p.codigoProyecto ? `• ${p.codigoProyecto}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        Jefe: <strong className="text-slate-700">{p.jefeProyecto || '—'}</strong>
                      </span>
                      <span>
                        Gestor: <strong className="text-slate-700">{p.gestorProyecto || '—'}</strong>
                      </span>
                      <span>
                        Campos propios: <strong className="text-slate-700">{p.camposPersonalizados.length}</strong>
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Editar</span>
                      </button>

                      {p.activo && !isSelected && (
                        <button
                          type="button"
                          onClick={() => onSelectProyecto(p.id)}
                          className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Abrir proyecto</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleActivo(p)}
                        className="ml-auto px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                        title={p.activo ? 'Desactivar del selector' : 'Activar en el selector'}
                      >
                        <Power className="w-3 h-3" />
                        <span>{p.activo ? 'Desactivar' : 'Activar'}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Formulario Crear / Editar Proyecto */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white border border-slate-200 rounded-md overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {editingId ? 'Editar Proyecto Seleccionado' : 'Registrar Nuevo Proyecto'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={startNew}
                className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar edición</span>
              </button>
            )}
          </div>

          <div className="p-5 space-y-5 text-xs">
            {/* Datos generales */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Nombre del Proyecto *
                </label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Proyecto Red Nacional MINSA"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-semibold focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Cliente / Entidad</label>
                <input
                  type="text"
                  value={form.cliente}
                  onChange={(e) => setForm({ ...form, cliente: e.target.value })}
                  placeholder="Ej. Ministerio de Salud"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Código de Proyecto (por defecto)
                </label>
                <input
                  type="text"
                  value={form.codigoProyecto}
                  onChange={(e) => setForm({ ...form, codigoProyecto: e.target.value })}
                  placeholder="Ej. PRY-2026-001"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Jefe de Proyecto (por defecto)
                </label>
                <input
                  type="text"
                  value={form.jefeProyecto}
                  onChange={(e) => setForm({ ...form, jefeProyecto: e.target.value })}
                  placeholder="Nombre del Jefe de Proyecto"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Gestor de Proyecto (por defecto)
                </label>
                <input
                  type="text"
                  value={form.gestorProyecto}
                  onChange={(e) => setForm({ ...form, gestorProyecto: e.target.value })}
                  placeholder="Nombre del Gestor de Proyecto"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Fecha de inicio del proyecto
                </label>
                <input
                  type="date"
                  value={form.fechaInicio}
                  onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Fecha fin del proyecto
                </label>
                <input
                  type="date"
                  min={form.fechaInicio || undefined}
                  value={form.fechaFin}
                  onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  placeholder="Resumen del alcance o servicio del proyecto..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-slate-900 focus:border-red-600 outline-none resize-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                className="rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span className="font-semibold text-slate-700">
                Proyecto activo (visible en el selector principal)
              </span>
            </label>

            {/* Campos propios del proyecto */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div>
                <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-red-600" />
                  <span>Campos propios de este proyecto</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Todos los proyectos ya incluyen: Proyecto, Circuito, Nombre, Dirección, Servicio,
                  Distrito, Provincia, Departamento, Coordenadas, Estado, Sub Estado, Jefe de Proyecto,
                  Gestor de Proyecto, Código de Proyecto, Código CRM y MRC. Aquí agregas solo columnas
                  adicionales propias de este proyecto.
                </p>
              </div>

              {/* Lista de campos configurados */}
              {form.camposPersonalizados.length > 0 && (
                <div className="space-y-1.5">
                  {form.camposPersonalizados.map((campo) => (
                    <div
                      key={campo.key}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-slate-50 border border-slate-200"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800">{campo.label}</span>
                        <span className="ml-2 font-mono text-[10px] text-slate-400">({campo.key})</span>
                        <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-white border border-slate-200 text-[10px] text-slate-600">
                          {campo.type}
                        </span>
                        {campo.options && campo.options.length > 0 && (
                          <span className="ml-2 text-[10px] text-slate-400">
                            [{campo.options.join(', ')}]
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(campo.showInTable)}
                            onChange={() => handleToggleShowInTable(campo.key)}
                            className="rounded border-slate-300"
                          />
                          <span>En tabla</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomField(campo.key)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Quitar campo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Agregar nuevo campo propio */}
              <div className="p-3 rounded-md bg-slate-50 border border-dashed border-slate-300 space-y-2.5">
                <p className="text-[11px] font-semibold text-slate-600">Agregar campo propio</p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="Etiqueta (ej. Corte Superior, Tipo de Sede)"
                    className="sm:col-span-5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 outline-none focus:border-red-600"
                  />
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value as TipoCampoPersonalizado)}
                    className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 outline-none focus:border-red-600"
                  >
                    <option value="text">Texto corto</option>
                    <option value="date">Fecha</option>
                    <option value="select">Lista desplegable</option>
                    <option value="textarea">Texto largo</option>
                  </select>
                  <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-[11px] text-slate-600 px-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newFieldShowInTable}
                      onChange={(e) => setNewFieldShowInTable(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>En tabla</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddCustomField}
                    disabled={!newFieldLabel.trim()}
                    className="sm:col-span-2 px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                  >
                    Agregar
                  </button>
                </div>

                {newFieldType === 'select' && (
                  <input
                    type="text"
                    value={newFieldOptions}
                    onChange={(e) => setNewFieldOptions(e.target.value)}
                    placeholder="Opciones separadas por coma (ej. CENTRO, SUR, NORTE, SELVA)"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 outline-none focus:border-red-600"
                  />
                )}
              </div>
            </div>

            {/* Guardar */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={isSaving || !form.nombre.trim()}
                className="px-5 py-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSaving
                    ? 'Guardando...'
                    : editingId
                    ? 'Guardar Cambios del Proyecto'
                    : 'Crear Proyecto'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
      )}
    </div>
  );
}
