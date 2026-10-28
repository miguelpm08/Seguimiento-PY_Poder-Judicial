const XLSX = require('xlsx');
const fs = require('fs');

// Ejecutar con: node --env-file=.env.local scripts/sync_excel_to_supabase.js
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en .env.local');
  process.exit(1);
}

// Convertir fecha de Excel a YYYY-MM-DD
function parseExcelDate(rawDate) {
  if (!rawDate) return null;
  if (rawDate instanceof Date) {
    if (isNaN(rawDate.getTime())) return null;
    return rawDate.toISOString().split('T')[0];
  }
  if (typeof rawDate === 'number') {
    const d = new Date(Math.round((rawDate - 25569) * 86400 * 1000));
    return d.toISOString().split('T')[0];
  }
  if (typeof rawDate === 'string') {
    const str = rawDate.trim();
    if (!str) return null;
    // Format DD/MM/YYYY
    if (str.includes('/')) {
      const parts = str.split('/');
      if (parts.length === 3) {
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[2].length === 2 ? '20' + parts[2] : parts[2];
        return `${year}-${month}-${day}`;
      }
    }
    // Format YYYY-MM-DD
    if (str.match(/^\d{4}-\d{2}-\d{2}/)) {
      return str.slice(0, 10);
    }
  }
  return null;
}

async function run() {
  console.log('--- INICIANDO SINCRONIZACIÓN MASIVA EXCEL -> SUPABASE ---');

  // 1. Leer Excel
  const excelPath = 'C:/Users/MiguelEdwinPandoMona/Downloads/Actualizar supabase 18-09/Actualizar supabase.xlsx';
  const workbook = XLSX.readFile(excelPath, { cellDates: true });
  const excelRows = XLSX.utils.sheet_to_json(workbook.Sheets['Plantilla_Carga_Diaria'], { raw: true });
  console.log(`Leídas ${excelRows.length} filas desde el archivo Excel.`);

  // 2. Obtener todas las sedes actuales de Supabase
  console.log('Consultando sedes actuales en Supabase...');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/sedes?select=id,codigo_sede,estado,fecha_programada&limit=1000`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Accept: 'application/json',
    }
  });

  if (!res.ok) {
    throw new Error(`Error consultando Supabase: ${res.status} ${res.statusText}`);
  }

  const supabaseSedes = await res.json();
  console.log(`Recuperadas ${supabaseSedes.length} sedes desde Supabase.`);

  // Mapear por codigo_sede
  const supabaseByCode = new Map();
  for (const s of supabaseSedes) {
    if (s.codigo_sede) {
      supabaseByCode.set(s.codigo_sede.trim().toUpperCase(), s);
    }
  }

  // 3. Preparar actualizaciones
  const updates = [];
  for (const row of excelRows) {
    const rawCode = (row['CÓDIGO PJ'] || '').toString().trim().toUpperCase();
    if (!rawCode) continue;

    const spSede = supabaseByCode.get(rawCode);
    if (!spSede) {
      console.warn(`No se encontró sede en Supabase para código: ${rawCode}`);
      continue;
    }

    const newEstado = (row['ESTADO'] || 'Pendiente').toString().trim();
    const newFecha = parseExcelDate(row['FECHA PROGRAMADA']);
    const mrc = parseFloat(row['MRC']);

    updates.push({
      id: spSede.id,
      codigoSede: rawCode,
      currentEstado: spSede.estado,
      newEstado,
      currentFecha: spSede.fecha_programada,
      newFecha,
      mrc: isNaN(mrc) ? null : Math.round(mrc * 100) / 100
    });
  }

  console.log(`Total de actualizaciones a ejecutar: ${updates.length}`);

  // 4. Ejecutar en lotes concurrentes (concurrency = 15)
  const CONCURRENCY = 15;
  let processed = 0;
  let successCount = 0;
  let failCount = 0;

  async function updateSingle(item) {
    const patchBody = {
      estado: item.newEstado,
      fecha_programada: item.newFecha,
      updated_at: new Date().toISOString()
    };
    // Solo se envía el MRC cuando el Excel trae un monto válido (requiere la columna mrc: supabase/001_agregar_columna_mrc.sql)
    if (item.mrc !== null) patchBody.mrc = item.mrc;

    try {
      const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/sedes?id=eq.${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patchBody)
      });

      if (patchRes.ok) {
        successCount++;
      } else {
        const errText = await patchRes.text();
        console.error(`Error actualizando sede ${item.codigoSede} (ID ${item.id}):`, errText);
        failCount++;
      }
    } catch (e) {
      console.error(`Excepción en sede ${item.codigoSede}:`, e.message);
      failCount++;
    }
  }

  // Ejecución controlada por lotes
  for (let i = 0; i < updates.length; i += CONCURRENCY) {
    const chunk = updates.slice(i, i + CONCURRENCY);
    await Promise.all(chunk.map(updateSingle));
    processed += chunk.length;
    if (processed % 100 === 0 || processed === updates.length) {
      console.log(`Progreso: ${processed}/${updates.length} sedes procesadas (Exitosas: ${successCount}, Fallidas: ${failCount})`);
    }
  }

  console.log('--- SINCRONIZACIÓN FINALIZADA ---');
  console.log(`Total Exitosas: ${successCount} de ${updates.length}`);
}

run().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
