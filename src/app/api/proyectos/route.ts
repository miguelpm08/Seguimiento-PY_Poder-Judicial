import { NextRequest, NextResponse } from 'next/server';
import {
  getProyectosFromSupabase,
  createProyectoInSupabase,
  updateProyectoInSupabase,
} from '@/lib/supabase';
import { exigirRol } from '@/lib/auth';
import { puedeCrear, proyectosPermitidosDe } from '@/types/auth';
import { broadcastCambio } from '@/lib/realtime';

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function GET(request: NextRequest) {
  const auth = exigirRol(request, () => true);
  if (auth.error) return auth.error;

  const incluirInactivos =
    request.nextUrl.searchParams.get('incluirInactivos') === '1' && puedeCrear(auth.usuario.rol);

  try {
    const todos = await getProyectosFromSupabase(incluirInactivos);
    const permitidos = proyectosPermitidosDe(auth.usuario);
    const proyectos = permitidos === null ? todos : todos.filter((p) => permitidos.includes(p.id));
    return NextResponse.json({ success: true, proyectos, total: proyectos.length });
  } catch (err) {
    console.error('Error al consultar proyectos en Supabase:', err);
    return errorResponse('No se pudo cargar la lista de proyectos desde Supabase.', 502);
  }
}

export async function POST(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const fields = body?.fields;

  if (!fields || typeof fields !== 'object' || typeof fields.nombre !== 'string' || !fields.nombre.trim()) {
    return errorResponse('El nombre del proyecto es obligatorio.', 400);
  }

  try {
    const proyecto = await createProyectoInSupabase(fields, auth.usuario.usuario);
    await broadcastCambio('proyectos', proyecto.id, auth.usuario.usuario);
    return NextResponse.json({ success: true, proyecto });
  } catch (err) {
    console.error('Error al crear proyecto en Supabase:', err);
    return errorResponse('No se pudo crear el proyecto en la base de datos.', 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const id = body?.id;
  const fields = body?.fields;

  if (typeof id !== 'string' || !UUID_VALIDO.test(id) || !fields || typeof fields !== 'object') {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (fields.nombre !== undefined && (typeof fields.nombre !== 'string' || !fields.nombre.trim())) {
    return errorResponse('El nombre del proyecto no puede estar vacío.', 400);
  }

  try {
    const proyecto = await updateProyectoInSupabase(id, fields, auth.usuario.usuario);
    await broadcastCambio('proyectos', proyecto.id, auth.usuario.usuario);
    return NextResponse.json({ success: true, proyecto });
  } catch (err) {
    console.error('Error al actualizar proyecto en Supabase:', err);
    return errorResponse('No se pudo actualizar el proyecto en la base de datos.', 502);
  }
}
