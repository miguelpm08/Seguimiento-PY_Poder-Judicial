import { NextRequest, NextResponse } from 'next/server';
import { EstadoSede } from '@/types/sede';
import {
  getSedesFromSupabase,
  updateSedeInSupabase,
  createSedeInSupabase,
} from '@/lib/supabase';
import { exigirRol } from '@/lib/auth';
import { puedeCrear, puedeEditar } from '@/types/auth';

// Única fuente de datos: Supabase. Si no responde, se informa el error; nunca se sirven datos locales.
// Cada operación exige sesión válida y el rol adecuado: lectura (todos), edición (admin/editor), creación (admin).

const ESTADOS_VALIDOS: EstadoSede[] = ['Pendiente', 'Programado', 'Validado', 'Migrado', 'Observado'];
const ID_VALIDO = /^[A-Za-z0-9_-]{1,64}$/;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function GET(request: NextRequest) {
  const auth = exigirRol(request, () => true);
  if (auth.error) return auth.error;

  try {
    const sedes = await getSedesFromSupabase();
    return NextResponse.json({ success: true, sedes, total: sedes.length });
  } catch (err) {
    console.error('Error al consultar sedes en Supabase:', err);
    return errorResponse('No se pudo conectar con la base de datos en la nube.', 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = exigirRol(request, puedeEditar);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const itemId = body?.itemId;
  const fields = body?.fields;

  if (typeof itemId !== 'string' || !ID_VALIDO.test(itemId) || !fields || typeof fields !== 'object') {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_VALIDOS.includes(fields.estado)) {
    return errorResponse('Estado no válido.', 400);
  }

  try {
    await updateSedeInSupabase(itemId, fields, auth.usuario.usuario);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error al actualizar sede en Supabase:', err);
    return errorResponse('No se pudo guardar en la base de datos en la nube.', 502);
  }
}

export async function POST(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const fields = body?.fields;

  if (!fields || typeof fields !== 'object' || typeof fields.title !== 'string' || !fields.title.trim()) {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_VALIDOS.includes(fields.estado)) {
    return errorResponse('Estado no válido.', 400);
  }

  try {
    const sede = await createSedeInSupabase(fields, auth.usuario.usuario);
    return NextResponse.json({ success: true, sede });
  } catch (err) {
    console.error('Error al crear sede en Supabase:', err);
    return errorResponse('No se pudo registrar la sede en la base de datos en la nube.', 502);
  }
}
