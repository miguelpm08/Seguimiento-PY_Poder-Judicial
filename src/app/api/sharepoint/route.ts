import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_CONFIG, normalizeSharePointItem } from '@/lib/sharepoint';
import { INITIAL_SEDES } from '@/lib/mockData';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token') || process.env.AZURE_ACCESS_TOKEN;
  const sitePath = searchParams.get('sitePath') || DEFAULT_CONFIG.sitePath;
  const listName = searchParams.get('listName') || DEFAULT_CONFIG.listName;

  if (!token) {
    // Si no hay token configurado, retorna los datos de muestra iniciales
    return NextResponse.json({
      success: true,
      source: 'sample',
      sedes: INITIAL_SEDES,
      message: 'Modo demostración activo. Configure su token de SharePoint para ver datos reales.'
    });
  }

  try {
    const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields`;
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
      }, { status: 200 }); // Retornamos 200 con fallback para no romper la UI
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
      // Simular guardado exitoso en modo demo
      return NextResponse.json({ success: true, mode: 'demo_simulated' });
    }

    const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items/${itemId}/fields`;

    // Mapeo de campos a formato SharePoint
    const fieldsToPatch: Record<string, any> = {};
    if (fields.title) fieldsToPatch.Title = fields.title;
    if (fields.codigoSede) fieldsToPatch.CodigoSede = fields.codigoSede;
    if (fields.departamento) fieldsToPatch.Departamento = fields.departamento;
    if (fields.direccion) fieldsToPatch.Direccion = fields.direccion;
    if (fields.distritoJudicial) fieldsToPatch.DistritoJudicial = fields.distritoJudicial;
    if (fields.estadoOperativo) fieldsToPatch.EstadoOperativo = fields.estadoOperativo;
    if (fields.fechaProgramada) fieldsToPatch.FechaProgramada = fields.fechaProgramada;
    if (fields.estadoProgramacion) fieldsToPatch.EstadoProgramacion = fields.estadoProgramacion;
    if (fields.responsable) fieldsToPatch.Responsable = fields.responsable;
    if (fields.tipoVisita) fieldsToPatch.TipoVisita = fields.tipoVisita;
    if (fields.observaciones) fieldsToPatch.Observaciones = fields.observaciones;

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
      Title: fields.title,
      CodigoSede: fields.codigoSede,
      Departamento: fields.departamento,
      Direccion: fields.direccion,
      DistritoJudicial: fields.distritoJudicial,
      EstadoOperativo: fields.estadoOperativo || 'Operativo',
      FechaProgramada: fields.fechaProgramada,
      EstadoProgramacion: fields.estadoProgramacion || 'Pendiente',
      Responsable: fields.responsable,
      TipoVisita: fields.tipoVisita || 'Inspección',
      Observaciones: fields.observaciones,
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
