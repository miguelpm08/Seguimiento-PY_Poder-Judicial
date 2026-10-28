import { NextRequest, NextResponse } from 'next/server';
import { autenticar, guardarSesion, USUARIO_VALIDO } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const usuario = typeof body?.usuario === 'string' ? body.usuario.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!USUARIO_VALIDO.test(usuario) || !password || password.length > 128) {
    return NextResponse.json(
      { success: false, error: 'Credenciales incorrectas. Verifique su usuario y contraseña.' },
      { status: 401 }
    );
  }

  try {
    const resultado = await autenticar(usuario, password);
    if (!resultado.ok) {
      return NextResponse.json({ success: false, error: resultado.error }, { status: resultado.status });
    }

    const response = NextResponse.json({ success: true, usuario: resultado.usuario });
    guardarSesion(response, resultado.usuario);
    return response;
  } catch (err) {
    console.error('Error al iniciar sesión con Supabase Auth:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo conectar con el servicio de autenticación.' },
      { status: 502 }
    );
  }
}
