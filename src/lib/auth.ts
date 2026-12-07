import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Rol, ROLES_VALIDOS, UsuarioSesion } from '../types/auth';

// Las cuentas existen en Supabase Auth con un correo interno: usuario@sedes-pj.local
const DOMINIO_INTERNO = 'sedes-pj.local';
export const USUARIO_VALIDO = /^[a-z0-9._-]{2,40}$/;

export const SESSION_COOKIE = 'pj_session';
const SESSION_HORAS = 8;

// Bloqueo temporal tras varios intentos fallidos (por usuario, en memoria del servidor)
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;
const intentosFallidos = new Map<string, { fallos: number; hasta: number }>();

interface SesionFirmada extends UsuarioSesion {
  exp: number;
}

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('Falta la variable SESSION_SECRET (mínimo 32 caracteres) en el servidor.');
  }
  return secret;
}

function firmar(data: string): string {
  return createHmac('sha256', sessionSecret()).update(data).digest('base64url');
}

export function crearTokenSesion(usuario: UsuarioSesion): string {
  const sesion: SesionFirmada = { ...usuario, exp: Date.now() + SESSION_HORAS * 3600 * 1000 };
  const data = Buffer.from(JSON.stringify(sesion)).toString('base64url');
  return `${data}.${firmar(data)}`;
}

function leerTokenSesion(token: string | undefined): UsuarioSesion | null {
  if (!token) return null;
  const [data, firma] = token.split('.');
  if (!data || !firma) return null;

  const esperada = Buffer.from(firmar(data));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;

  try {
    const sesion = JSON.parse(Buffer.from(data, 'base64url').toString()) as SesionFirmada;
    if (typeof sesion.exp !== 'number' || sesion.exp < Date.now()) return null;
    if (!ROLES_VALIDOS.includes(sesion.rol)) return null;
    const proyectosPermitidos = Array.isArray(sesion.proyectosPermitidos)
      ? sesion.proyectosPermitidos.filter((id): id is string => typeof id === 'string')
      : null;
    return {
      usuario: sesion.usuario,
      nombre: sesion.nombre,
      rol: sesion.rol,
      proyectosPermitidos: sesion.rol === 'admin' ? null : proyectosPermitidos,
    };
  } catch {
    return null;
  }
}

export function usuarioDeSolicitud(request: NextRequest): UsuarioSesion | null {
  return leerTokenSesion(request.cookies.get(SESSION_COOKIE)?.value);
}

export function guardarSesion(response: NextResponse, usuario: UsuarioSesion) {
  response.cookies.set(SESSION_COOKIE, crearTokenSesion(usuario), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_HORAS * 3600,
  });
}

export function borrarSesion(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
}

// Verifica la sesión y el rol; devuelve la respuesta 401/403 lista para enviar si no cumple
export function exigirRol(
  request: NextRequest,
  permitido: (rol: Rol) => boolean
): { usuario: UsuarioSesion; error?: never } | { usuario?: never; error: NextResponse } {
  const usuario = usuarioDeSolicitud(request);
  if (!usuario) {
    return { error: NextResponse.json({ success: false, error: 'Sesión no válida o expirada.' }, { status: 401 }) };
  }
  if (!permitido(usuario.rol)) {
    return { error: NextResponse.json({ success: false, error: 'No tiene permisos para esta acción.' }, { status: 403 }) };
  }
  return { usuario };
}

export type ResultadoLogin =
  | { ok: true; usuario: UsuarioSesion }
  | { ok: false; status: number; error: string };

// Valida usuario y contraseña contra Supabase Auth; la contraseña nunca se guarda ni se registra
export async function autenticar(usuario: string, password: string): Promise<ResultadoLogin> {
  const ahora = Date.now();
  const registro = intentosFallidos.get(usuario);
  if (registro && registro.hasta > ahora) {
    return { ok: false, status: 429, error: 'Demasiados intentos fallidos. Intente nuevamente en 15 minutos.' };
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Faltan las variables SUPABASE_URL y SUPABASE_SECRET_KEY en el servidor.');

  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${usuario}@${DOMINIO_INTERNO}`, password }),
    cache: 'no-store',
  });

  if (res.status === 400 || res.status === 401) {
    const fallos = (registro?.fallos ?? 0) + 1;
    intentosFallidos.set(usuario, { fallos, hasta: fallos >= MAX_INTENTOS ? ahora + BLOQUEO_MS : 0 });
    return { ok: false, status: 401, error: 'Credenciales incorrectas. Verifique su usuario y contraseña.' };
  }
  if (!res.ok) {
    throw new Error(`Supabase Auth falló (${res.status}): ${await res.text().catch(() => '')}`);
  }

  const data = await res.json();
  const rol = data?.user?.app_metadata?.role as Rol | undefined;
  if (!rol || !ROLES_VALIDOS.includes(rol)) {
    return { ok: false, status: 403, error: 'Su cuenta no tiene un rol asignado. Contacte al administrador.' };
  }

  const rawProyectos = data?.user?.app_metadata?.proyectos;
  const proyectosPermitidos =
    rol === 'admin'
      ? null
      : Array.isArray(rawProyectos)
      ? rawProyectos.filter((id: unknown): id is string => typeof id === 'string')
      : null;

  intentosFallidos.delete(usuario);
  return {
    ok: true,
    usuario: {
      usuario,
      nombre: data.user.app_metadata.nombre || usuario,
      rol,
      proyectosPermitidos,
    },
  };
}
