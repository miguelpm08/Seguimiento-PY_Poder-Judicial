import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_CONFIG, normalizeSharePointItem } from '@/lib/sharepoint';
import { INITIAL_SEDES } from '@/lib/mockData';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token') || process.env.AZURE_ACCESS_TOKEN;
  const sitePath = searchParams.get('sitePath') || DEFAULT_CONFIG.sitePath;
  const listName = searchParams.get('listName') || DEFAULT_CONFIG.listName;

  if (!token) {
    return NextResponse.json({
      success: true,
      source: 'sample',
      sedes: INITIAL_SEDES,
      message: 'Modo demostración activo. Configure su token de SharePoint para ver datos reales.'
    });
  }

  try {
    const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields&$top=999`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json({
        success: false,
        source: 'sample',
        sedes: INITIAL_SEDES,
        error: err.error?.message || `Error ${res.status}: ${res.statusText}`,
      }, { status: 200 });
    }

    const data = await res.json();
    const sedes = (data.value || []).map(normalizeSharePointItem);

    return NextResponse.json({
      success: true,
      source: 'sharepoint',
      sedes: sedes.length > 0 ? sedes : INITIAL_SEDES,
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      source: 'sample',
      sedes: INITIAL_SEDES,
      error: error.message || 'Error de conexión con Microsoft Graph',
    });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, itemId, fields, sitePath = DEFAULT_CONFIG.sitePath, listName = DEFAULT_CONFIG.listName } = body;

    const effectiveToken = token || process.env.AZURE_ACCESS_TOKEN;

    if (!effectiveToken) {
      return NextResponse.json({ success: true, mode: 'demo_simulated' });
    }

    const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items/${itemId}/fields`;

    // Mapeo a los nombres de columna reales de SharePoint Online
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

    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${effectiveToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fieldsToPatch),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json({
        success: false,
        error: err.error?.message || `Error ${res.status} al actualizar en SharePoint`,
      }, { status: res.status });
    }

    return NextResponse.json({ success: true, mode: 'sharepoint_live' });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message || 'Error interno del servidor',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, fields, sitePath = DEFAULT_CONFIG.sitePath, listName = DEFAULT_CONFIG.listName } = body;

    const effectiveToken = token || process.env.AZURE_ACCESS_TOKEN;

    if (!effectiveToken) {
      return NextResponse.json({ success: true, mode: 'demo_simulated', id: String(Date.now()) });
    }

    const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items`;

    const fieldsToCreate: Record<string, any> = {
      Title: fields.id || String(Date.now()),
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

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json({
        success: false,
        error: err.error?.message || `Error ${res.status} al crear en SharePoint`,
      }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json({ success: true, mode: 'sharepoint_live', id: data.id });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message || 'Error interno del servidor',
    }, { status: 500 });
  }
}
