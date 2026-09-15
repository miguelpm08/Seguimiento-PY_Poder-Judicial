const fs = require('fs');
const path = require('path');
const validToken = require('./valid_token.js');

const sitePath = "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL";
const listName = "BD_Poder_Judicial";

async function uploadAllMissing() {
  console.log("=== INICIANDO SINCRONIZACIÓN MASIVA HACIA SHAREPOINT ONLINE ===");
  console.log("Lista destino: BD_Poder_Judicial (Sitio PROYECTOMIGUEL)");

  // 1. Obtener items ya existentes para evitar duplicados
  let url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields&$top=999`;
  const existingItems = [];
  while (url) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${validToken}` } });
    if (!res.ok) {
      console.error("Error al consultar existentes:", res.status, await res.text());
      return;
    }
    const data = await res.json();
    (data.value || []).forEach(it => existingItems.push(it));
    url = data['@odata.nextLink'];
  }

  console.log(`Registros detectados actualmente en SharePoint: ${existingItems.length}`);
  const existingCircuitos = new Set(existingItems.map(it => String(it.fields?.field_1 || '')).filter(Boolean));
  const existingCodPJ = new Set(existingItems.map(it => String(it.fields?.field_3 || '')).filter(Boolean));

  // 2. Leer las 745 sedes del Excel
  const sedes745 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'data', 'sedesReal745.json'), 'utf-8'));
  const faltantes = sedes745.filter(s => !existingCircuitos.has(String(s.circuito)) && !existingCodPJ.has(String(s.codigoSede)));

  console.log(`Total sedes en el Excel: ${sedes745.length}`);
  console.log(`Sedes ya existentes: ${sedes745.length - faltantes.length}`);
  console.log(`Sedes a sincronizar e insertar en SharePoint: ${faltantes.length}\n`);

  let creados = 0;
  let errores = 0;

  for (let i = 0; i < faltantes.length; i++) {
    const s = faltantes[i];
    const postUrl = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items`;

    // Descomponer coordenadas si existen
    let coordX = null;
    let coordY = null;
    if (s.coordenadas && s.coordenadas.includes(',')) {
      const parts = s.coordenadas.split(',');
      coordX = parseFloat(parts[0].trim()) || null;
      coordY = parseFloat(parts[1].trim()) || null;
    }

    const fields = {
      Title: String(s.id),
      field_1: parseInt(s.circuito) || s.circuito,
      field_2: s.corte,
      field_3: s.codigoSede,
      field_4: s.title,
      field_5: s.anchoBanda,
      field_7: s.direccion,
      field_9: s.departamento,
      field_10: s.provincia,
      field_11: s.distritoJudicial,
      field_12: coordX,
      field_13: coordY,
      field_20: s.estado || 'Pendiente',
      field_21: s.fechaProgramada || null,
      field_22: s.responsable || null,
      field_23: s.observaciones || null,
    };

    try {
      const res = await fetch(postUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${validToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields })
      });

      if (res.ok) {
        creados++;
        if (creados % 25 === 0 || creados === faltantes.length) {
          console.log(`[Avance: ${creados}/${faltantes.length}] Sedes sincronizadas con éxito a SharePoint...`);
        }
      } else {
        errores++;
        const err = await res.json().catch(() => ({}));
        console.warn(`Error en sede ${s.codigoSede}:`, err.error?.message || res.statusText);
      }
    } catch (e) {
      errores++;
      console.error(`Excepción en sede ${s.codigoSede}:`, e.message);
    }

    // Pequeña pausa para respetar cuotas de Microsoft Graph
    await new Promise(r => setTimeout(r, 120));
  }

  console.log("\n=== SINCRONIZACIÓN COMPLETADA CON ÉXITO ===");
  console.log(`Total sedes nuevas insertadas en SharePoint: ${creados}`);
  console.log(`Errores: ${errores}`);
  console.log(`Total estimado ahora en SharePoint: ${existingItems.length + creados}`);
}

uploadAllMissing();
