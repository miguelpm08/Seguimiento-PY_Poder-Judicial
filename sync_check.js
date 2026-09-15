const validToken = require('./valid_token.js');
const fs = require('fs');
const path = require('path');

const sitePath = "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL";
const listName = "BD_Poder_Judicial";

async function checkExisting() {
  let url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$expand=fields&$top=999`;
  const existingItems = [];
  while (url) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${validToken}` } });
    const data = await res.json();
    (data.value || []).forEach(it => existingItems.push(it));
    url = data['@odata.nextLink'];
  }
  
  console.log(`En SharePoint hay actualmente ${existingItems.length} registros.`);
  const existingCircuitos = new Set(existingItems.map(it => String(it.fields?.field_1 || '')).filter(Boolean));
  const existingCodPJ = new Set(existingItems.map(it => String(it.fields?.field_3 || '')).filter(Boolean));
  
  const sedes745 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'data', 'sedesReal745.json')));
  
  const yaEstan = sedes745.filter(s => existingCircuitos.has(String(s.circuito)) || existingCodPJ.has(String(s.codigoSede)));
  const faltan = sedes745.filter(s => !existingCircuitos.has(String(s.circuito)) && !existingCodPJ.has(String(s.codigoSede)));
  
  console.log(`Ya están en SharePoint: ${yaEstan.length} sedes`);
  console.log(`Faltan por agregar a SharePoint: ${faltan.length} sedes`);
}

checkExisting();
