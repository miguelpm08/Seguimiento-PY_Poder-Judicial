import { NextRequest, NextResponse } from 'next/server';
import {
  ESTADOS_TAREA,
  EstadoTarea,
  PRIORIDADES_TAREA,
  PrioridadTarea,
} from '@/types/tarea';
import {
  getTareasFromSupabase,
  createTareaInSupabase,
  updateTareaInSupabase,
  deleteTareaInSupabase,
  applyNotaAccionInSupabase,
  applySubtareaAccionInSupabase,
} from '@/lib/supabase';
import { broadcastCambio } from '@/lib/realtime';
import { exigirRol } from '@/lib/auth';
import { puedeCrear, puedeEditar, proyectosPermitidosDe, puedeVerProyecto } from '@/types/auth';

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function GET(request: NextRequest) {
  const auth = exigirRol(request, () => true);
  if (auth.error) return auth.error;

  const proyectoId = request.nextUrl.searchParams.get('proyectoId') || undefined;
  if (proyectoId && proyectoId !== 'all' && !UUID_VALIDO.test(proyectoId)) {
    return errorResponse('Identificador de proyecto no válido.', 400);
  }
  if (proyectoId && proyectoId !== 'all' && !puedeVerProyecto(auth.usuario, proyectoId)) {
    return errorResponse('No tiene acceso a este proyecto.', 403);
  }

  try {
    const tareas = await getTareasFromSupabase(proyectoId, proyectosPermitidosDe(auth.usuario));
    return NextResponse.json({ success: true, tareas, total: tareas.length });
  } catch (err) {
    console.error('Error al consultar tareas en Supabase:', err);
    return errorResponse('No se pudo cargar el tablero de tareas desde Supabase.', 502);
  }
}

export async function POST(request: NextRequest) {
  const auth = exigirRol(request, puedeEditar);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const fields = body?.fields;

  if (!fields || typeof fields !== 'object') {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (typeof fields.proyectoId !== 'string' || !UUID_VALIDO.test(fields.proyectoId)) {
    return errorResponse('Debe seleccionar un proyecto válido.', 400);
  }
  if (!puedeVerProyecto(auth.usuario, fields.proyectoId)) {
    return errorResponse('No tiene acceso a este proyecto.', 403);
  }
  if (typeof fields.titulo !== 'string' || !fields.titulo.trim()) {
    return errorResponse('El título de la tarea es obligatorio.', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_TAREA.includes(fields.estado as EstadoTarea)) {
    return errorResponse('Estado de tarea no válido.', 400);
  }
  if (
    fields.prioridad !== undefined &&
    !PRIORIDADES_TAREA.includes(fields.prioridad as PrioridadTarea)
  ) {
    return errorResponse('Prioridad no válida.', 400);
  }
  if (fields.fechaInicio && !FECHA_VALIDA.test(fields.fechaInicio)) {
    return errorResponse('Fecha de inicio no válida (YYYY-MM-DD).', 400);
  }
  if (fields.fechaFin && !FECHA_VALIDA.test(fields.fechaFin)) {
    return errorResponse('Fecha fin no válida (YYYY-MM-DD).', 400);
  }
  if (fields.fechaInicio && fields.fechaFin && fields.fechaFin < fields.fechaInicio) {
    return errorResponse('La fecha fin no puede ser anterior a la fecha de inicio.', 400);
  }
  if (fields.porcentajeAvance !== undefined) {
    const pct = Number(fields.porcentajeAvance);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      return errorResponse('El porcentaje de avance debe estar entre 0 y 100.', 400);
    }
  }

  try {
    const tarea = await createTareaInSupabase(fields, auth.usuario.usuario);
    await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, tarea });
  } catch (err) {
    console.error('Error al crear tarea en Supabase:', err);
    return errorResponse('No se pudo crear la tarea en Supabase.', 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = exigirRol(request, puedeEditar);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const id = body?.id;
  const fields = body?.fields;
  const notaAccion = body?.notaAccion;
  const subtareaAccion = body?.subtareaAccion;

  if (typeof id !== 'string' || !UUID_VALIDO.test(id)) {
    return errorResponse('Solicitud inválida.', 400);
  }

  // Operación concurrente segura sobre notas (lee última versión en Supabase y combina)
  if (notaAccion && typeof notaAccion === 'object') {
    const tipo = notaAccion.tipo;
    if (tipo === 'add') {
      if (typeof notaAccion.texto !== 'string' || !notaAccion.texto.trim()) {
        return errorResponse('La nota no puede estar vacía.', 400);
      }
      try {
        const tarea = await applyNotaAccionInSupabase(
          id,
          {
            tipo: 'add',
            texto: notaAccion.texto,
            autor: auth.usuario.nombre || auth.usuario.usuario,
            usuario: auth.usuario.usuario,
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      } catch (err) {
        console.error('Error al agregar nota en Supabase:', err);
        return errorResponse('No se pudo guardar la nota.', 502);
      }
    }
    if (tipo === 'edit') {
      if (
        typeof notaAccion.notaId !== 'string' ||
        typeof notaAccion.texto !== 'string' ||
        !notaAccion.texto.trim()
      ) {
        return errorResponse('Datos de nota inválidos.', 400);
      }
      try {
        const tarea = await applyNotaAccionInSupabase(
          id,
          {
            tipo: 'edit',
            notaId: notaAccion.notaId,
            texto: notaAccion.texto,
            usuario: auth.usuario.usuario,
            esAdmin: puedeCrear(auth.usuario.rol),
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      } catch (err) {
        console.error('Error al editar nota en Supabase:', err);
        return errorResponse('No se pudo editar la nota.', 502);
      }
    }
    if (tipo === 'delete') {
      if (typeof notaAccion.notaId !== 'string') {
        return errorResponse('Identificador de nota inválido.', 400);
      }
      try {
        const tarea = await applyNotaAccionInSupabase(
          id,
          {
            tipo: 'delete',
            notaId: notaAccion.notaId,
            usuario: auth.usuario.usuario,
            esAdmin: puedeCrear(auth.usuario.rol),
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      } catch (err) {
        console.error('Error al eliminar nota en Supabase:', err);
        return errorResponse('No se pudo eliminar la nota.', 502);
      }
    }
    return errorResponse('Acción de nota no válida.', 400);
  }

  // Operación concurrente segura sobre subtareas (preserva las notas existentes)
  if (subtareaAccion && typeof subtareaAccion === 'object') {
    const tipo = subtareaAccion.tipo;
    try {
      if (tipo === 'add') {
        if (typeof subtareaAccion.texto !== 'string' || !subtareaAccion.texto.trim()) {
          return errorResponse('La subtarea no puede estar vacía.', 400);
        }
        const tarea = await applySubtareaAccionInSupabase(
          id,
          { tipo: 'add', texto: subtareaAccion.texto, usuario: auth.usuario.usuario },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      }
      if (tipo === 'toggle') {
        if (typeof subtareaAccion.subtareaId !== 'string') {
          return errorResponse('Identificador de subtarea inválido.', 400);
        }
        const tarea = await applySubtareaAccionInSupabase(
          id,
          { tipo: 'toggle', subtareaId: subtareaAccion.subtareaId, usuario: auth.usuario.usuario },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      }
      if (tipo === 'edit') {
        if (
          typeof subtareaAccion.subtareaId !== 'string' ||
          typeof subtareaAccion.texto !== 'string' ||
          !subtareaAccion.texto.trim()
        ) {
          return errorResponse('Datos de subtarea inválidos.', 400);
        }
        const tarea = await applySubtareaAccionInSupabase(
          id,
          {
            tipo: 'edit',
            subtareaId: subtareaAccion.subtareaId,
            texto: subtareaAccion.texto,
            usuario: auth.usuario.usuario,
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      }
      if (tipo === 'delete') {
        if (typeof subtareaAccion.subtareaId !== 'string') {
          return errorResponse('Identificador de subtarea inválido.', 400);
        }
        const tarea = await applySubtareaAccionInSupabase(
          id,
          { tipo: 'delete', subtareaId: subtareaAccion.subtareaId, usuario: auth.usuario.usuario },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, tarea });
      }
      return errorResponse('Acción de subtarea no válida.', 400);
    } catch (err) {
      console.error('Error al actualizar subtareas en Supabase:', err);
      return errorResponse('No se pudo actualizar la subtarea.', 502);
    }
  }

  if (!fields || typeof fields !== 'object') {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (fields.titulo !== undefined && (typeof fields.titulo !== 'string' || !fields.titulo.trim())) {
    return errorResponse('El título no puede estar vacío.', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_TAREA.includes(fields.estado as EstadoTarea)) {
    return errorResponse('Estado no válido.', 400);
  }
  if (
    fields.prioridad !== undefined &&
    !PRIORIDADES_TAREA.includes(fields.prioridad as PrioridadTarea)
  ) {
    return errorResponse('Prioridad no válida.', 400);
  }
  if (fields.fechaInicio && !FECHA_VALIDA.test(fields.fechaInicio)) {
    return errorResponse('Fecha de inicio no válida.', 400);
  }
  if (fields.fechaFin && !FECHA_VALIDA.test(fields.fechaFin)) {
    return errorResponse('Fecha fin no válida.', 400);
  }
  if (fields.fechaInicio && fields.fechaFin && fields.fechaFin < fields.fechaInicio) {
    return errorResponse('La fecha fin no puede ser anterior a la fecha de inicio.', 400);
  }
  if (fields.porcentajeAvance !== undefined) {
    const pct = Number(fields.porcentajeAvance);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      return errorResponse('El porcentaje de avance debe estar entre 0 y 100.', 400);
    }
  }

  try {
    const tarea = await updateTareaInSupabase(
      id,
      fields,
      auth.usuario.usuario,
      proyectosPermitidosDe(auth.usuario)
    );
    await broadcastCambio('tareas', tarea.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, tarea });
  } catch (err) {
    console.error('Error al actualizar tarea en Supabase:', err);
    return errorResponse('No se pudo actualizar la tarea.', 502);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const id = request.nextUrl.searchParams.get('id');
  if (!id || !UUID_VALIDO.test(id)) {
    return errorResponse('Identificador de tarea no válido.', 400);
  }

  try {
    await deleteTareaInSupabase(id);
    await broadcastCambio('tareas', 'all', auth.usuario.usuario);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar tarea en Supabase:', err);
    return errorResponse('No se pudo eliminar la tarea.', 502);
  }
}
