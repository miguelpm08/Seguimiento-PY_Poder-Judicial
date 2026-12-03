import { NextRequest, NextResponse } from 'next/server';
import { exigirRol } from '@/lib/auth';

const DOMINIO_INTERNO = 'sedes-pj.local';

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

// Permite a cualquier usuario autenticado cambiar su propia contraseña verificando primero la actual
export async function POST(request: NextRequest) {
  const auth = exigirRol(request, () => true);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

  if (!currentPassword) {
    return errorResponse('Ingresa tu contraseña actual.', 400);
  }
  if (newPassword.length < 6) {
    return errorResponse('La nueva contraseña debe tener al menos 6 caracteres.', 400);
  }
  if (currentPassword === newPassword) {
    return errorResponse('La nueva contraseña debe ser diferente a la actual.', 400);
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    return errorResponse('Faltan credenciales de Supabase en el servidor.', 500);
  }

  const email = `${auth.usuario.usuario}@${DOMINIO_INTERNO}`;

  try {
    // 1. Verificar contraseña actual contra Supabase Auth
    const verifyRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: currentPassword }),
      cache: 'no-store',
    });

    if (verifyRes.status === 400 || verifyRes.status === 401) {
      return errorResponse('La contraseña actual es incorrecta.', 401);
    }
    if (!verifyRes.ok) {
      throw new Error(`Error al verificar contraseña (${verifyRes.status})`);
    }

    const verifyData = await verifyRes.json();
    const userId = verifyData?.user?.id;
    if (!userId) {
      return errorResponse('No se pudo identificar tu cuenta.', 500);
    }

    // 2. Actualizar contraseña usando la API Admin de Supabase Auth
    const updateRes = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: newPassword }),
    });

    if (!updateRes.ok) {
      const detail = await updateRes.text().catch(() => '');
      throw new Error(`Error al actualizar contraseña (${updateRes.status}): ${detail}`);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error al cambiar contraseña:', err);
    return errorResponse('No se pudo actualizar la contraseña. Intenta nuevamente.', 502);
  }
}
