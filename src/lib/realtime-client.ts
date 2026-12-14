'use client';

import { useEffect, useRef } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type RecursoRealtime = 'sedes' | 'tareas' | 'atenciones' | 'proyectos' | 'programacion_tst';

const REALTIME_CHANNEL = 'seguimiento-cambios';
const REALTIME_EVENT = 'cambio';

let cachedClient: SupabaseClient | null = null;

function getRealtimeClient(): SupabaseClient | null {
  if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return null;

  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey || !url.startsWith('http')) return null;

  if (!cachedClient) {
    try {
      cachedClient = createClient(url, anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
    } catch (err) {
      console.warn('Realtime deshabilitado:', err);
      return null;
    }
  }
  return cachedClient;
}

interface RealtimePayload {
  recurso?: RecursoRealtime;
  proyectoId?: string;
  actor?: string;
  ts?: number;
}

/**
 * Escucha eventos de Supabase Realtime Broadcast y dispara recargas silenciosas
 * únicamente cuando otro usuario guarda un cambio en el proyecto activo.
 * Si WebSocket está bloqueado por red/VPN/CSP, degrada de forma segura sin afectar la app.
 */
export function useRealtimeSync(options: {
  enabled: boolean;
  selectedProyectoId: string;
  onCambio: (recurso: RecursoRealtime) => void;
}) {
  const { enabled, selectedProyectoId, onCambio } = options;
  const selectedRef = useRef(selectedProyectoId);
  const onCambioRef = useRef(onCambio);

  useEffect(() => {
    selectedRef.current = selectedProyectoId;
  }, [selectedProyectoId]);

  useEffect(() => {
    onCambioRef.current = onCambio;
  }, [onCambio]);

  useEffect(() => {
    if (!enabled) return;
    const client = getRealtimeClient();
    if (!client) return;

    const timers = new Map<RecursoRealtime, ReturnType<typeof setTimeout>>();
    let channel: ReturnType<SupabaseClient['channel']> | null = null;

    try {
      channel = client
        .channel(REALTIME_CHANNEL, { config: { broadcast: { self: false } } })
        .on('broadcast', { event: REALTIME_EVENT }, ({ payload }) => {
          const data = (payload || {}) as RealtimePayload;
          const recurso = data.recurso;
          if (!recurso) return;

          const currentProy = selectedRef.current;
          const matchesProyecto =
            recurso === 'proyectos' ||
            data.proyectoId === 'all' ||
            currentProy === 'all' ||
            (Boolean(data.proyectoId) && data.proyectoId === currentProy);

          if (!matchesProyecto) return;

          const prevTimer = timers.get(recurso);
          if (prevTimer) clearTimeout(prevTimer);
          timers.set(
            recurso,
            setTimeout(() => {
              timers.delete(recurso);
              onCambioRef.current(recurso);
            }, 250)
          );
        })
        .subscribe();
    } catch (err) {
      console.warn('No se pudo conectar a Realtime:', err);
    }

    return () => {
      for (const t of timers.values()) clearTimeout(t);
      timers.clear();
      if (channel) {
        try {
          client.removeChannel(channel);
        } catch {
          // Ignorar error al desconectar
        }
      }
    };
  }, [enabled]);
}
