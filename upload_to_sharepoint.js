/**
 * Script para cargar o sincronizar por lotes las 745 Sedes del Poder Judicial
 * directamente a SharePoint List "BD_Poder_Judicial" a través de Microsoft Graph API.
 * 
 * Uso:
 * node upload_to_sharepoint.js "TU_ACCESS_TOKEN_AQUI"
 */

const fs = require('fs');
const path = require('path');

const token = process.argv[2] || process.env.AZURE_ACCESS_TOKEN;
const sitePath = "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL";
const listName = "BD_Poder_Judicial";

if (!token) {
  console.error("ERROR: Debes proporcionar el Access Token de Graph Explorer o Azure.");
  console.log("Ejemplo de uso:");
  console.log('node upload_to_sharepoint.js "eyJ0eXAiOiJKV1Qi..."');
  process.exit(1);
}

const dataPath = path.join(__dirname, 'src', 'data', 'sedesReal745.json');
const sedes = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

console.log(`Iniciando sincronización de ${sedes.length} sedes a SharePoint List "${listName}"...`);

async function uploadSede(sede, index) {
  const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items`;

  const fields = {
    Title: sede.title,
    CodigoSede: sede.codigoSede,
    Corte: sede.corte,
    Circuito: sede.circuito,
    Departamento: sede.departamento,
    Provincia: sede.provincia,
    Direccion: sede.direccion,
    Coordenadas: sede.coordenadas,
    Estado: sede.estado || 'Pendiente',
    FechaProgramada: sede.fechaProgramada || null,
    Responsable: sede.responsable || null,
    TipoVisita: sede.tipoVisita || 'Migración',
    Observaciones: sede.observaciones || null,
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.warn(`[${index + 1}/${sedes.length}] Error en sede ${sede.codigoSede}:`, err.error?.message || res.statusText);
      return false;
    }

    console.log(`[${index + 1}/${sedes.length}] Sede ${sede.codigoSede} - "${sede.title}" cargada exitosamente.`);
    return true;
  } catch (err) {
    console.error(`[${index + 1}/${sedes.length}] Excepción en sede ${sede.codigoSede}:`, err.message);
    return false;
  }
}

async function run() {
  let successCount = 0;
  for (let i = 0; i < sedes.length; i++) {
    const ok = await uploadSede(sedes[i], i);
    if (ok) successCount++;
    // Pausa breve para respetar límites de throttling de Microsoft Graph
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  console.log(`\nProceso finalizado. Total exitosos: ${successCount} de ${sedes.length}`);
}

run();
