import 'server-only';

export type RecursoRealtime = 'sedes' | 'tareas' | 'atenciones' | 'proyectos' | 'programacion_tst';

export const REALTIME_CHANNEL = 'seguimiento-cambios';
export const REALTIME_EVENT = 'cambio';

/**
 * Emite una señal ligera por Supabase Realtime Broadcast cuando se guarda un cambio.
 * No envía datos sensibles: solo avisa qué recurso y proyecto cambiaron para que los
 * navegadores conectados refresquen silenciosamente desde las APIs seguras del servidor.
 */
export async function broadcastCambio(
  recurso: RecursoRealtime,
  proyectoId: string | null | undefined,
  actor: string
): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return;

  try {
    await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            topic: REALTIME_CHANNEL,
            event: REALTIME_EVENT,
            payload: {
              recurso,
              proyectoId: proyectoId || 'all',
              actor,
              ts: Date.now(),
            },
          },
        ],
      }),
      cache: 'no-store',
    });
  } catch (err) {
    // Nunca falla la operación principal si el aviso en vivo no llega
    console.warn('No se pudo emitir aviso Realtime:', err);
  }
}
