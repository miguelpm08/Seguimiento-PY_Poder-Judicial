// Script reutilizable para importar o actualizar circuitos de un proyecto desde Excel hacia Supabase.
// Uso: node scripts/import_proyecto_excel.js "C:\ruta\al\archivo.xlsx"
// Lee SUPABASE_URL y SUPABASE_SECRET_KEY desde .env.local (nunca expone credenciales).

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const ESTADOS_VALIDOS = new Set(['Pendiente', 'Programado', 'Validado', 'Migrado', 'Observado']);

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('No se encontró .env.local en la raíz del proyecto.');
  }
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

function cleanText(val) {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  if (str === '-' || str === '--') return '';
  return str;
}

function cleanEstado(val) {
  const str = cleanText(val);
  if (ESTADOS_VALIDOS.has(str)) return str;
  const lower = str.toLowerCase();
  if (lower.startsWith('prog')) return 'Programado';
  if (lower.startsWith('val')) return 'Validado';
  if (lower.startsWith('mig')) return 'Migrado';
  if (lower.startsWith('obs')) return 'Observado';
  return 'Pendiente';
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Uso: node scripts/import_proyecto_excel.js "<ruta-del-excel>"');
    process.exit(1);
  }
  if (!fs.existsSync(filePath)) {
    console.error(`No se encontró el archivo: ${filePath}`);
    process.exit(1);
  }

  loadEnvLocal();
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local');
  }

  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
    'Content-Type': 'application/json',
  };

  // 1. Leer hoja "Circuitos" (o la primera hoja si no se llama así)
  const wb = XLSX.readFile(filePath);
  const sheetName = wb.SheetNames.includes('Circuitos') ? 'Circuitos' : wb.SheetNames[0];
  const rawRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
  console.log(`Leyendo hoja "${sheetName}" (${rawRows.length} filas)...`);

  // 2. Cargar proyectos existentes desde Supabase
  const proyRes = await fetch(`${SUPABASE_URL}/rest/v1/proyectos?select=id,slug,nombre`, {
    headers,
  });
  if (!proyRes.ok) {
    throw new Error(`Error al consultar proyectos (${proyRes.status}): ${await proyRes.text()}`);
  }
  const proyectos = await proyRes.json();
  const proyectoByName = new Map(
    proyectos.map((p) => [p.nombre.trim().toLowerCase(), p])
  );
  const proyectoBySlug = new Map(
    proyectos.map((p) => [p.slug.trim().toLowerCase(), p])
  );

  // Agrupar filas por proyecto
  const grouped = new Map();
  for (const row of rawRows) {
    const proyName = cleanText(row['Proyecto']);
    const title = cleanText(row['Nombre']);
    const circuito = cleanText(row['Circuito']);
    if (!proyName || (!title && !circuito)) continue;

    const proy =
      proyectoByName.get(proyName.toLowerCase()) || proyectoBySlug.get(proyName.toLowerCase());
    if (!proy) {
      throw new Error(
        `El proyecto "${proyName}" no existe en Supabase. Créalo primero en Configuración.`
      );
    }
    if (!grouped.has(proy.id)) grouped.set(proy.id, { proy, rows: [] });
    grouped.get(proy.id).rows.push(row);
  }

  let totalInserted = 0;
  let totalUpdated = 0;

  for (const { proy, rows } of grouped.values()) {
    console.log(`\nProcesando proyecto "${proy.nombre}" (${rows.length} filas)...`);

    // Consultar circuitos ya existentes en ese proyecto para hacer upsert por circuito
    const existingRes = await fetch(
      `${SUPABASE_URL}/rest/v1/sedes?proyecto_id=eq.${encodeURIComponent(proy.id)}&select=id,circuito&limit=10000`,
      { headers }
    );
    if (!existingRes.ok) {
      throw new Error(`Error al leer circuitos existentes: ${await existingRes.text()}`);
    }
    const existingRows = await existingRes.json();
    const existingByCircuito = new Map(
      existingRows
        .filter((r) => r.circuito)
        .map((r) => [String(r.circuito).trim(), String(r.id)])
    );

    const toInsert = [];
    const toUpdate = [];
    const now = new Date().toISOString();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const circuito = cleanText(row['Circuito']);
      const title = cleanText(row['Nombre']) || `Circuito ${circuito}`;
      const mrcRaw = row['MRC'];
      const mrcNum =
        mrcRaw !== '' && mrcRaw !== null && mrcRaw !== undefined && !Number.isNaN(Number(mrcRaw))
          ? Number(mrcRaw)
          : null;

      const payload = {
        proyecto_id: proy.id,
        circuito: circuito || null,
        title,
        direccion: cleanText(row['Dirección']) || null,
        servicio: cleanText(row['Servicio']) || null,
        distrito: cleanText(row['Distrito']) || null,
        provincia: cleanText(row['Provincia']) || null,
        departamento: cleanText(row['Departamento']) || 'Lima',
        coordenadas: cleanText(row['Coordenadas']) || null,
        estado: cleanEstado(row['Estado']),
        sub_estado: cleanText(row['Sub Estado']) || null,
        jefe_proyecto: cleanText(row['Jefe de Proyecto']) || null,
        gestor_proyecto: cleanText(row['Gestor de Proyecto']) || null,
        codigo_proyecto: cleanText(row['Código de Proyecto']) || null,
        codigo_crm: cleanText(row['Código CRM']) || null,
        fecha_alta: cleanText(row['Fecha de alta']) || null,
        proyeccion_alta: cleanText(row['Proyección alta']) || null,
        mrc: mrcNum,
        updated_at: now,
        updated_by: 'import_excel',
      };

      const existingId = circuito ? existingByCircuito.get(circuito) : undefined;
      if (existingId) {
        toUpdate.push({ id: existingId, payload });
      } else {
        const safeCirc = circuito.replace(/[^A-Za-z0-9_-]/g, '') || String(i + 1);
        const id = `${proy.slug.slice(0, 20)}-${safeCirc}`.slice(0, 64);
        toInsert.push({ id, ...payload, datos_proyecto: {} });
      }
    }

    // Inserción por lotes de 50
    for (let i = 0; i < toInsert.length; i += 50) {
      const batch = toInsert.slice(i, i + 50);
      const res = await fetch(`${SUPABASE_URL}/rest/v1/sedes`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify(batch),
      });
      if (!res.ok) {
        throw new Error(`Error insertando lote (${res.status}): ${await res.text()}`);
      }
      totalInserted += batch.length;
    }

    // Actualizaciones individuales (cuando ya existe el circuito)
    for (const item of toUpdate) {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/sedes?id=eq.${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=minimal' },
          body: JSON.stringify(item.payload),
        }
      );
      if (!res.ok) {
        throw new Error(`Error actualizando circuito ${item.id} (${res.status}): ${await res.text()}`);
      }
      totalUpdated += 1;
    }

    console.log(`  ✓ ${proy.nombre}: ${toInsert.length} insertados, ${toUpdate.length} actualizados.`);
  }

  console.log(`\nCarga completada: ${totalInserted} nuevos, ${totalUpdated} actualizados.`);
}

main().catch((err) => {
  console.error('Error en la importación:', err.message);
  process.exit(1);
});
