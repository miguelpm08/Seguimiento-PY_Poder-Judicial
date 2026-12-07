import { NextRequest, NextResponse } from 'next/server';
import { exigirRol, USUARIO_VALIDO } from '@/lib/auth';
import { puedeCrear, Rol, ROLES_VALIDOS } from '@/types/auth';

const DOMINIO_INTERNO = 'sedes-pj.local';
const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function supabaseAuthConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('Faltan las variables SUPABASE_URL y SUPABASE_SECRET_KEY en el servidor.');
  }
  return { url, key };
}

function adminHeaders() {
  const { key } = supabaseAuthConfig();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

interface SupabaseAuthUser {
  id: string;
  email?: string;
  app_metadata?: {
    role?: string;
    nombre?: string;
    proyectos?: unknown;
  };
  created_at?: string;
  last_sign_in_at?: string | null;
}

function sanitizeProyectosPermitidos(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const valid = raw.filter((id): id is string => typeof id === 'string' && UUID_VALIDO.test(id));
  return Array.from(new Set(valid));
}

function normalizeUser(u: SupabaseAuthUser) {
  const email = u.email || '';
  const usuario = email.endsWith(`@${DOMINIO_INTERNO}`)
    ? email.slice(0, -(DOMINIO_INTERNO.length + 1))
    : email;
  const rol = ROLES_VALIDOS.includes(u.app_metadata?.role as Rol)
    ? (u.app_metadata?.role as Rol)
    : null;
  const proyectosPermitidos =
    rol === 'admin' ? null : sanitizeProyectosPermitidos(u.app_metadata?.proyectos);

  return {
    id: u.id,
    usuario,
    email,
    nombre: u.app_metadata?.nombre || usuario,
    rol,
    proyectosPermitidos,
    createdAt: u.created_at || undefined,
    lastSignInAt: u.last_sign_in_at || undefined,
  };
}

export async function GET(request: NextRequest) {
  const resumen = request.nextUrl.searchParams.get('resumen') === '1';
  const auth = exigirRol(request, resumen ? () => true : puedeCrear);
  if (auth.error) return auth.error;

  try {
    const { url } = supabaseAuthConfig();
    const res = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=200`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Supabase Auth listar usuarios falló (${res.status}): ${detail}`);
    }

    const data = await res.json();
    const rawUsers: SupabaseAuthUser[] = Array.isArray(data?.users) ? data.users : [];
    const usuarios = rawUsers
      .map(normalizeUser)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    if (resumen) {
      return NextResponse.json({
        success: true,
        usuarios: usuarios.map((u) => ({ usuario: u.usuario, nombre: u.nombre, rol: u.rol })),
      });
    }

    return NextResponse.json({ success: true, usuarios });
  } catch (err) {
    console.error('Error al listar usuarios en Supabase Auth:', err);
    return errorResponse('No se pudo cargar la lista de usuarios desde Supabase.', 502);
  }
}

export async function POST(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const rawUsuario = typeof body?.usuario === 'string' ? body.usuario.trim().toLowerCase() : '';
  const nombre = typeof body?.nombre === 'string' ? body.nombre.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const rol = body?.rol as Rol | undefined;
  const proyectosPermitidos =
    rol === 'admin' ? null : sanitizeProyectosPermitidos(body?.proyectosPermitidos);

  if (!USUARIO_VALIDO.test(rawUsuario)) {
    return errorResponse(
      'El usuario debe tener entre 2 y 40 caracteres (solo minúsculas, números, ".", "_" o "-").',
      400
    );
  }
  if (!nombre) {
    return errorResponse('El nombre completo es obligatorio.', 400);
  }
  if (password.length < 6) {
    return errorResponse('La contraseña debe tener al menos 6 caracteres.', 400);
  }
  if (!rol || !ROLES_VALIDOS.includes(rol)) {
    return errorResponse('Rol no válido.', 400);
  }

  try {
    const { url } = supabaseAuthConfig();
    const res = await fetch(`${url}/auth/v1/admin/users`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({
        email: `${rawUsuario}@${DOMINIO_INTERNO}`,
        password,
        email_confirm: true,
        app_metadata: {
          role: rol,
          nombre,
          proyectos: proyectosPermitidos,
        },
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data?.msg || data?.message || '';
      if (res.status === 422 || msg.toLowerCase().includes('already')) {
        return errorResponse(`El usuario "${rawUsuario}" ya existe.`, 409);
      }
      throw new Error(`Supabase Auth crear usuario falló (${res.status}): ${msg}`);
    }

    return NextResponse.json({ success: true, usuario: normalizeUser(data) });
  } catch (err) {
    console.error('Error al crear usuario en Supabase Auth:', err);
    return errorResponse('No se pudo crear el usuario en Supabase.', 502);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id : '';
  const nombre = typeof body?.nombre === 'string' ? body.nombre.trim() : undefined;
  const rol = body?.rol as Rol | undefined;
  const password = typeof body?.password === 'string' ? body.password : '';
  const hasProyectosField = body && 'proyectosPermitidos' in body;
  const proyectosPermitidos = hasProyectosField
    ? sanitizeProyectosPermitidos(body.proyectosPermitidos)
    : undefined;

  if (!UUID_VALIDO.test(id)) {
    return errorResponse('Identificador de usuario no válido.', 400);
  }
  if (rol !== undefined && !ROLES_VALIDOS.includes(rol)) {
    return errorResponse('Rol no válido.', 400);
  }
  if (password && password.length < 6) {
    return errorResponse('La nueva contraseña debe tener al menos 6 caracteres.', 400);
  }

  try {
    const { url } = supabaseAuthConfig();

    // Consultar usuario actual para conservar metadatos y evitar que el admin se quite su propio rol
    const currentRes = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });
    if (!currentRes.ok) {
      return errorResponse('Usuario no encontrado.', 404);
    }
    const currentUser: SupabaseAuthUser = await currentRes.json();
    const currentNormalized = normalizeUser(currentUser);

    if (currentNormalized.usuario === auth.usuario.usuario && rol && rol !== 'admin') {
      return errorResponse('No puedes quitarte el rol de Administrador a tu propia cuenta.', 400);
    }

    const finalRol = rol || currentNormalized.rol;
    const payload: Record<string, unknown> = {
      app_metadata: {
        ...(currentUser.app_metadata || {}),
        ...(rol ? { role: rol } : {}),
        ...(nombre ? { nombre } : {}),
        ...(finalRol === 'admin'
          ? { proyectos: null }
          : hasProyectosField
          ? { proyectos: proyectosPermitidos }
          : {}),
      },
    };
    if (password) {
      payload.password = password;
    }

    const res = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Supabase Auth actualizar usuario falló (${res.status}): ${detail}`);
    }

    const updated: SupabaseAuthUser = await res.json();
    return NextResponse.json({ success: true, usuario: normalizeUser(updated) });
  } catch (err) {
    console.error('Error al actualizar usuario en Supabase Auth:', err);
    return errorResponse('No se pudo actualizar el usuario.', 502);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = exigirRol(request, puedeCrear);
  if (auth.error) return auth.error;

  const id = request.nextUrl.searchParams.get('id') || '';
  if (!UUID_VALIDO.test(id)) {
    return errorResponse('Identificador de usuario no válido.', 400);
  }

  try {
    const { url } = supabaseAuthConfig();

    // Evitar que el administrador elimine su propia cuenta activa
    const currentRes = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });
    if (currentRes.ok) {
      const target: SupabaseAuthUser = await currentRes.json();
      if (normalizeUser(target).usuario === auth.usuario.usuario) {
        return errorResponse('No puedes eliminar tu propia cuenta mientras tienes sesión activa.', 400);
      }
    }

    const res = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: adminHeaders(),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Supabase Auth eliminar usuario falló (${res.status}): ${detail}`);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar usuario en Supabase Auth:', err);
    return errorResponse('No se pudo eliminar el usuario.', 502);
  }
}
