import { NextRequest, NextResponse } from 'next/server';
import { usuarioDeSolicitud } from '@/lib/auth';

// Permite recuperar la sesión al recargar la página (la cookie es httpOnly y el navegador no puede leerla)
export async function GET(request: NextRequest) {
  const usuario = usuarioDeSolicitud(request);
  if (!usuario) {
    return NextResponse.json({ success: false, error: 'Sin sesión activa.' }, { status: 401 });
  }
  return NextResponse.json({ success: true, usuario });
}
