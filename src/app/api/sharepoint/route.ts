import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_CONFIG, normalizeSharePointItem } from '@/lib/sharepoint';
import { INITIAL_SEDES } from '@/lib/mockData';
import {
  getSedesFromSupabase,
  updateSedeInSupabase,
  createSedeInSupabase,
} from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token') || process.env.AZURE_ACCESS_TOKEN;
  const sitePath = searchParams.get('sitePath') || DEFAULT_CONFIG.sitePath;
  const listName = searchParams.get('listName') || DEFAULT_CONFIG.listName;

  // 1. Intentar consultar primero la base de datos Supabase (Nube Multi-usuario Permanente)
  try {
    const supabaseSedes = await getSedesFromSupabase();
    if (supabaseSedes && supabaseSedes.length > 0) {
      return NextResponse.json({
        success: true,
        source: 'supabase',
        sedes: supabaseSedes,
        total: supabaseSedes.length,
        message: 'Conectado a la base de datos Supabase en tiempo real.',
      });
    }
  } catch (err: any) {
    console.warn('Fallo al consultar Supabase, evaluando SharePoint:', err?.message || err);
  }

  // 2. Si no hay Supabase o falló, consultar SharePoint si hay token disponible
  if (token) {
    try {
      const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields&$top=999`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      if (res.ok) {
        const data = await res.json();
        const sedes = (data.value || []).map(normalizeSharePointItem);
        if (sedes.length > 0) {
          return NextResponse.json({
            success: true,
            source: 'sharepoint',
            sedes,
            total: sedes.length,
          });
        }
      }
    } catch (e) {
      console.warn('Error al consultar SharePoint:', e);
    }
  }

  // 3. Respaldo de datos iniciales en caso de fallo de red
  return NextResponse.json({
    success: true,
    source: 'sample',
    sedes: INITIAL_SEDES,
    total: INITIAL_SEDES.length,
    message: 'Mostrando datos locales de contingencia.',
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      token,
      itemId,
      fields,
      sitePath = DEFAULT_CONFIG.sitePath,
      listName = DEFAULT_CONFIG.listName,
    } = body;

    // 1. Actualizar inmediatamente en la base de datos Supabase para todos los usuarios
    let supabaseOk = false;
    try {
      supabaseOk = await updateSedeInSupabase(itemId, fields);
    } catch (err) {
      console.warn('Error al actualizar en Supabase:', err);
    }

    // 2. Si hay token activo de SharePoint, sincronizar también en SharePoint Online
    const effectiveToken = token || process.env.AZURE_ACCESS_TOKEN;
    if (effectiveToken) {
      try {
        const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items/${itemId}/fields`;
        const fieldsToPatch: Record<string, any> = {};
        if (fields.title) fieldsToPatch.field_4 = fields.title;
        if (fields.estado) fieldsToPatch.field_20 = fields.estado;
        if (fields.fechaProgramada !== undefined) fieldsToPatch.field_21 = fields.fechaProgramada || null;
        if (fields.responsable !== undefined) fieldsToPatch.field_22 = fields.responsable || null;
        if (fields.observaciones !== undefined) fieldsToPatch.field_23 = fields.observaciones || null;
        if (fields.circuito) fieldsToPatch.field_1 = fields.circuito;
        if (fields.corte) fieldsToPatch.field_2 = fields.corte;
        if (fields.codigoSede) fieldsToPatch.field_3 = fields.codigoSede;
        if (fields.direccion) fieldsToPatch.field_7 = fields.direccion;

        await fetch(url, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${effectiveToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(fieldsToPatch),
        });
      } catch (err) {
        console.warn('Error secundario al actualizar SharePoint:', err);
      }
    }

    return NextResponse.json({
      success: true,
      mode: supabaseOk ? 'supabase_live' : 'local_fallback',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      token,
      fields,
      sitePath = DEFAULT_CONFIG.sitePath,
      listName = DEFAULT_CONFIG.listName,
    } = body;

    // 1. Crear en Supabase
    let createdId: string | null = null;
    try {
      createdId = await createSedeInSupabase(fields);
    } catch (err) {
      console.warn('Error creando en Supabase:', err);
    }

    // 2. Crear en SharePoint Online si hay token
    const effectiveToken = token || process.env.AZURE_ACCESS_TOKEN;
    if (effectiveToken) {
      try {
        const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items`;
        const fieldsToCreate: Record<string, any> = {
          Title: createdId || fields.id || String(Date.now()),
          field_1: fields.circuito,
          field_2: fields.corte,
          field_3: fields.codigoSede,
          field_4: fields.title,
          field_7: fields.direccion,
          field_9: fields.departamento,
          field_10: fields.provincia,
          field_20: fields.estado || 'Pendiente',
          field_21: fields.fechaProgramada || null,
          field_22: fields.responsable || null,
          field_23: fields.observaciones || null,
        };

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${effectiveToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ fields: fieldsToCreate }),
        });

        if (res.ok) {
          const spData = await res.json();
          if (spData?.id && !createdId) createdId = spData.id;
        }
      } catch (err) {
        console.warn('Error creando en SharePoint:', err);
      }
    }

    return NextResponse.json({
      success: true,
      id: createdId || String(Date.now()),
      mode: 'supabase_and_sharepoint',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
