import { NextRequest, NextResponse } from 'next/server';
import { ESTADOS_ATENCION, EstadoAtencion } from '@/types/atencion';
import {
  getAtencionesFromSupabase,
  createAtencionInSupabase,
  updateAtencionInSupabase,
  deleteAtencionInSupabase,
} from '@/lib/supabase';
import { exigirRol } from '@/lib/auth';
import { puedeCrear, puedeEditar, proyectosPermitidosDe, puedeVerProyecto } from '@/types/auth';
import { broadcastCambio } from '@/lib/realtime';

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_SEDE_VALIDO = /^[A-Za-z0-9_-]{1,64}$/;
const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function GET(request: NextRequest) {
  const auth = exigirRol(request, () => true);
  if (auth.error) return auth.error;

  const proyectoId = request.nextUrl.searchParams.get('proyectoId') || undefined;
  const sedeId = request.nextUrl.searchParams.get('sedeId') || undefined;

  if (proyectoId && proyectoId !== 'all' && !UUID_VALIDO.test(proyectoId)) {
    return errorResponse('Identificador de proyecto no válido.', 400);
  }
  if (proyectoId && proyectoId !== 'all' && !puedeVerProyecto(auth.usuario, proyectoId)) {
    return errorResponse('No tiene acceso a este proyecto.', 403);
  }
  if (sedeId && !ID_SEDE_VALIDO.test(sedeId)) {
    return errorResponse('Identificador de circuito no válido.', 400);
  }

  try {
    const atenciones = await getAtencionesFromSupabase({
      proyectoId,
      sedeId,
      allowedProyectoIds: proyectosPermitidosDe(auth.usuario),
    });
    return NextResponse.json({ success: true, atenciones, total: atenciones.length });
  } catch (err) {
    console.error('Error al consultar histórico de atenciones en Supabase:', err);
    return errorResponse('No se pudo cargar el histórico de atenciones desde Supabase.', 502);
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
    return errorResponse('Proyecto no válido.', 400);
  }
  if (!puedeVerProyecto(auth.usuario, fields.proyectoId)) {
    return errorResponse('No tiene acceso a este proyecto.', 403);
  }
  if (typeof fields.sedeId !== 'string' || !ID_SEDE_VALIDO.test(fields.sedeId)) {
    return errorResponse('Debe seleccionar un circuito válido.', 400);
  }
  if (typeof fields.area !== 'string' || !fields.area.trim()) {
    return errorResponse('El campo Área es obligatorio.', 400);
  }
  if (typeof fields.motivoAtencion !== 'string' || !fields.motivoAtencion.trim()) {
    return errorResponse('El Motivo de atención es obligatorio.', 400);
  }
  if (typeof fields.fechaProgramacion !== 'string' || !FECHA_VALIDA.test(fields.fechaProgramacion)) {
    return errorResponse('La Fecha de programación es obligatoria (YYYY-MM-DD).', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_ATENCION.includes(fields.estado as EstadoAtencion)) {
    return errorResponse('Estado de atención no válido.', 400);
  }
  if (fields.horaInicio && !HORA_VALIDA.test(fields.horaInicio)) {
    return errorResponse('Hora de inicio no válida (HH:MM).', 400);
  }
  if (fields.horaFin && !HORA_VALIDA.test(fields.horaFin)) {
    return errorResponse('Hora fin no válida (HH:MM).', 400);
  }

  try {
    const atencion = await createAtencionInSupabase(fields, auth.usuario.usuario);
    await broadcastCambio('atenciones', atencion.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, atencion });
  } catch (err) {
    console.error('Error al registrar atención en Supabase:', err);
    return errorResponse('No se pudo registrar la atención en la base de datos.', 502);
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
  if (fields.estado !== undefined && !ESTADOS_ATENCION.includes(fields.estado as EstadoAtencion)) {
    return errorResponse('Estado de atención no válido.', 400);
  }
  if (fields.fechaProgramacion !== undefined && !FECHA_VALIDA.test(fields.fechaProgramacion)) {
    return errorResponse('Fecha de programación no válida.', 400);
  }
  if (fields.horaInicio && !HORA_VALIDA.test(fields.horaInicio)) {
    return errorResponse('Hora de inicio no válida (HH:MM).', 400);
  }
  if (fields.horaFin && !HORA_VALIDA.test(fields.horaFin)) {
    return errorResponse('Hora fin no válida (HH:MM).', 400);
  }

  try {
    const atencion = await updateAtencionInSupabase(
      id,
      fields,
      auth.usuario.usuario,
      proyectosPermitidosDe(auth.usuario)
    );
    await broadcastCambio('atenciones', atencion.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, atencion });
  } catch (err) {
    console.error('Error al actualizar atención en Supabase:', err);
    return errorResponse('No se pudo actualizar la atención.', 502);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const id = request.nextUrl.searchParams.get('id');
  if (!id || !UUID_VALIDO.test(id)) {
    return errorResponse('Identificador de atención no válido.', 400);
  }

  try {
    await deleteAtencionInSupabase(id);
    await broadcastCambio('atenciones', 'all', auth.usuario.usuario);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar atención en Supabase:', err);
    return errorResponse('No se pudo eliminar la atención.', 502);
  }
}
