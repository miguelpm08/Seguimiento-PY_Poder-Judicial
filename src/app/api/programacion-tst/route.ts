import { NextRequest, NextResponse } from 'next/server';
import { ESTADOS_TST, EstadoTst } from '@/types/programacionTst';
import {
  getProgramacionTstFromSupabase,
  createProgramacionTstInSupabase,
  updateProgramacionTstInSupabase,
  deleteProgramacionTstInSupabase,
} from '@/lib/supabase';
import { exigirRol } from '@/lib/auth';
import { puedeCrear, puedeEditar, proyectosPermitidosDe, puedeVerProyecto } from '@/types/auth';
import { broadcastCambio } from '@/lib/realtime';

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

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
    const items = await getProgramacionTstFromSupabase(
      proyectoId,
      proyectosPermitidosDe(auth.usuario)
    );
    return NextResponse.json({ success: true, items, total: items.length });
  } catch (err) {
    console.error('Error al consultar Programación TST en Supabase:', err);
    return errorResponse('No se pudo cargar la Programación TST desde Supabase.', 502);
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
    return errorResponse('La actividad es obligatoria.', 400);
  }
  if (typeof fields.fecha !== 'string' || !FECHA_VALIDA.test(fields.fecha)) {
    return errorResponse('La fecha es obligatoria (YYYY-MM-DD).', 400);
  }
  if (typeof fields.horaInicio !== 'string' || !HORA_VALIDA.test(fields.horaInicio)) {
    return errorResponse('Hora de inicio no válida (HH:MM).', 400);
  }
  if (typeof fields.horaFin !== 'string' || !HORA_VALIDA.test(fields.horaFin)) {
    return errorResponse('Hora fin no válida (HH:MM).', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_TST.includes(fields.estado as EstadoTst)) {
    return errorResponse('Estado no válido.', 400);
  }

  try {
    const item = await createProgramacionTstInSupabase(fields, auth.usuario.usuario);
    await broadcastCambio('programacion_tst', item.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, item });
  } catch (err) {
    console.error('Error al registrar Programación TST en Supabase:', err);
    return errorResponse('No se pudo registrar la actividad TST.', 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = exigirRol(request, puedeEditar);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const id = body?.id;
  const fields = body?.fields;

  if (typeof id !== 'string' || !UUID_VALIDO.test(id) || !fields || typeof fields !== 'object') {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (fields.titulo !== undefined && (typeof fields.titulo !== 'string' || !fields.titulo.trim())) {
    return errorResponse('La actividad no puede estar vacía.', 400);
  }
  if (fields.fecha !== undefined && !FECHA_VALIDA.test(fields.fecha)) {
    return errorResponse('Fecha no válida.', 400);
  }
  if (fields.horaInicio !== undefined && !HORA_VALIDA.test(fields.horaInicio)) {
    return errorResponse('Hora de inicio no válida.', 400);
  }
  if (fields.horaFin !== undefined && !HORA_VALIDA.test(fields.horaFin)) {
    return errorResponse('Hora fin no válida.', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_TST.includes(fields.estado as EstadoTst)) {
    return errorResponse('Estado no válido.', 400);
  }

  try {
    const item = await updateProgramacionTstInSupabase(
      id,
      fields,
      auth.usuario.usuario,
      proyectosPermitidosDe(auth.usuario)
    );
    await broadcastCambio('programacion_tst', item.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, item });
  } catch (err) {
    console.error('Error al actualizar Programación TST en Supabase:', err);
    return errorResponse('No se pudo actualizar la actividad TST.', 502);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const id = request.nextUrl.searchParams.get('id');
  if (!id || !UUID_VALIDO.test(id)) {
    return errorResponse('Identificador no válido.', 400);
  }

  try {
    await deleteProgramacionTstInSupabase(id);
    await broadcastCambio('programacion_tst', 'all', auth.usuario.usuario);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar Programación TST en Supabase:', err);
    return errorResponse('No se pudo eliminar la actividad TST.', 502);
  }
}
