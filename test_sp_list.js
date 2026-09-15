const validToken = require('./valid_token.js');

const sitePath = "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL";
const listName = "BD_Poder_Judicial";

async function checkList() {
  console.log("Consultando columnas de BD_Poder_Judicial en SharePoint...");
  const colUrl = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/columns`;
  const resCol = await fetch(colUrl, {
    headers: { Authorization: `Bearer ${validToken}`, Accept: "application/json" }
  });
  
  if (!resCol.ok) {
    console.error("Error al obtener columnas:", resCol.status, await resCol.text());
    return;
  }
  
  const colData = await resCol.json();
  const customCols = (colData.value || []).filter(c => !c.readOnly && !c.hidden);
  console.log(`\nTotal columnas editables en SharePoint: ${customCols.length}`);
  customCols.forEach(c => console.log(` - Nombre interno: "${c.name}", Nombre visible: "${c.displayName}"`));

  console.log("\nConsultando items existentes en BD_Poder_Judicial...");
  const itemsUrl = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$top=5&$expand=fields`;
  const resItems = await fetch(itemsUrl, {
    headers: { Authorization: `Bearer ${validToken}`, Accept: "application/json" }
  });
  
  if (resItems.ok) {
    const itemsData = await resItems.json();
    console.log(`Total items devueltos (top 5): ${itemsData.value ? itemsData.value.length : 0}`);
    if (itemsData.value && itemsData.value.length > 0) {
      console.log("\nCampos del primer item existente en SharePoint:");
      console.log(JSON.stringify(itemsData.value[0].fields, null, 2));
    } else {
      console.log("La lista BD_Poder_Judicial actualmente está vacía (0 items).");
    }
  } else {
    console.log("Error al consultar items:", resItems.status, await resItems.text());
  }
}

checkList();
