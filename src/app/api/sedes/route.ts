import { NextRequest, NextResponse } from 'next/server';
import { EstadoSede } from '@/types/sede';
import {
  getSedesFromSupabase,
  updateSedeInSupabase,
  createSedeInSupabase,
  applySedeNotaAccionInSupabase,
} from '@/lib/supabase';
import { exigirRol } from '@/lib/auth';
import { puedeCrear, puedeEditar, proyectosPermitidosDe, puedeVerProyecto } from '@/types/auth';
import { broadcastCambio } from '@/lib/realtime';

// Única fuente de datos: Supabase. Si no responde, se informa el error; nunca se sirven datos locales.
// Cada operación exige sesión válida y el rol adecuado: lectura (todos), edición (admin/editor), creación (admin).

const ESTADOS_VALIDOS: EstadoSede[] = ['Pendiente', 'Programado', 'Validado', 'Migrado', 'Observado'];
const ID_VALIDO = /^[A-Za-z0-9_-]{1,64}$/;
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
    const sedes = await getSedesFromSupabase(proyectoId, proyectosPermitidosDe(auth.usuario));
    return NextResponse.json({ success: true, sedes, total: sedes.length });
  } catch (err) {
    console.error('Error al consultar circuitos en Supabase:', err);
    return errorResponse('No se pudo conectar con la base de datos en la nube.', 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = exigirRol(request, puedeEditar);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const itemId = body?.itemId;
  const fields = body?.fields;
  const notaAccion = body?.notaAccion;

  if (typeof itemId !== 'string' || !ID_VALIDO.test(itemId)) {
    return errorResponse('Solicitud inválida.', 400);
  }

  // Operación concurrente segura sobre comentarios/notas del circuito
  if (notaAccion && typeof notaAccion === 'object') {
    const tipo = notaAccion.tipo;
    try {
      if (tipo === 'add') {
        if (typeof notaAccion.texto !== 'string' || !notaAccion.texto.trim()) {
          return errorResponse('La nota no puede estar vacía.', 400);
        }
        const sede = await applySedeNotaAccionInSupabase(
          itemId,
          {
            tipo: 'add',
            texto: notaAccion.texto,
            autor: auth.usuario.nombre,
            usuario: auth.usuario.usuario,
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('sedes', sede.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, sede });
      }
      if (tipo === 'edit') {
        if (
          typeof notaAccion.notaId !== 'string' ||
          typeof notaAccion.texto !== 'string' ||
          !notaAccion.texto.trim()
        ) {
          return errorResponse('Datos de edición de nota no válidos.', 400);
        }
        const sede = await applySedeNotaAccionInSupabase(
          itemId,
          {
            tipo: 'edit',
            notaId: notaAccion.notaId,
            texto: notaAccion.texto,
            usuario: auth.usuario.usuario,
            esAdmin: puedeCrear(auth.usuario.rol),
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('sedes', sede.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, sede });
      }
      if (tipo === 'delete') {
        if (typeof notaAccion.notaId !== 'string') {
          return errorResponse('Identificador de nota no válido.', 400);
        }
        const sede = await applySedeNotaAccionInSupabase(
          itemId,
          {
            tipo: 'delete',
            notaId: notaAccion.notaId,
            usuario: auth.usuario.usuario,
            esAdmin: puedeCrear(auth.usuario.rol),
          },
          proyectosPermitidosDe(auth.usuario)
        );
        await broadcastCambio('sedes', sede.proyectoId, auth.usuario.usuario);
        return NextResponse.json({ success: true, sede });
      }
      return errorResponse('Acción de nota no válida.', 400);
    } catch (err) {
      console.error('Error al actualizar notas de circuito en Supabase:', err);
      return errorResponse('No se pudo guardar el cambio en la nota.', 502);
    }
  }

  if (!fields || typeof fields !== 'object') {
    return errorResponse('Solicitud inválida.', 400);
  }
  if (fields.proyectoId !== undefined) {
    if (!puedeCrear(auth.usuario.rol)) {
      return errorResponse('Solo un administrador puede reasignar el proyecto de un circuito.', 403);
    }
    if (typeof fields.proyectoId !== 'string' || !UUID_VALIDO.test(fields.proyectoId)) {
      return errorResponse('Proyecto no válido.', 400);
    }
  }
  if (fields.estado !== undefined && !ESTADOS_VALIDOS.includes(fields.estado)) {
    return errorResponse('Estado no válido.', 400);
  }
  if (fields.mrc !== undefined && fields.mrc !== null && Number.isNaN(Number(fields.mrc))) {
    return errorResponse('El valor de MRC debe ser numérico.', 400);
  }
  if (fields.fechaAlta && !FECHA_VALIDA.test(fields.fechaAlta)) {
    return errorResponse('Fecha de alta no válida (YYYY-MM-DD).', 400);
  }
  if (fields.proyeccionAlta && !FECHA_VALIDA.test(fields.proyeccionAlta)) {
    return errorResponse('Proyección alta no válida (YYYY-MM-DD).', 400);
  }

  try {
    const sede = await updateSedeInSupabase(
      itemId,
      fields,
      auth.usuario.usuario,
      proyectosPermitidosDe(auth.usuario)
    );
    await broadcastCambio('sedes', sede.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, sede });
  } catch (err) {
    console.error('Error al actualizar circuito en Supabase:', err);
    return errorResponse('No se pudo guardar en la base de datos en la nube.', 502);
  }
}

export async function POST(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const fields = body?.fields;

  if (!fields || typeof fields !== 'object' || typeof fields.title !== 'string' || !fields.title.trim()) {
    return errorResponse('El nombre es obligatorio.', 400);
  }
  if (typeof fields.proyectoId !== 'string' || !UUID_VALIDO.test(fields.proyectoId)) {
    return errorResponse('Debe seleccionar un proyecto válido.', 400);
  }
  if (fields.estado !== undefined && !ESTADOS_VALIDOS.includes(fields.estado)) {
    return errorResponse('Estado no válido.', 400);
  }
  if (fields.mrc !== undefined && fields.mrc !== null && Number.isNaN(Number(fields.mrc))) {
    return errorResponse('El valor de MRC debe ser numérico.', 400);
  }
  if (fields.fechaAlta && !FECHA_VALIDA.test(fields.fechaAlta)) {
    return errorResponse('Fecha de alta no válida (YYYY-MM-DD).', 400);
  }
  if (fields.proyeccionAlta && !FECHA_VALIDA.test(fields.proyeccionAlta)) {
    return errorResponse('Proyección alta no válida (YYYY-MM-DD).', 400);
  }

  try {
    const sede = await createSedeInSupabase(fields, auth.usuario.usuario);
    await broadcastCambio('sedes', sede.proyectoId, auth.usuario.usuario);
    return NextResponse.json({ success: true, sede });
  } catch (err) {
    console.error('Error al crear circuito en Supabase:', err);
    return errorResponse('No se pudo registrar el circuito en la base de datos en la nube.', 502);
  }
}
