import { NextResponse } from 'next/server';
import { borrarSesion } from '@/lib/auth';

export async function POST() {
  const response = NextResponse.json({ success: true });
  borrarSesion(response);
  return response;
}
