const validToken = require('./valid_token.js');
const sitePath = "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL";
const listName = "BD_Poder_Judicial";

async function testUpdateItem9() {
  const url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items/9/fields`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${validToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      field_20: "Migrado" // Probamos actualizar el ESTADO a Migrado
    })
  });

  console.log("Status actualización item 9:", res.status, res.statusText);
  if (res.ok) {
    console.log("¡ÉXITO TOTAL! El campo ESTADO (field_20) se actualizó directamente en SharePoint Online.");
  } else {
    console.log("Error:", await res.text());
  }
}

testUpdateItem9();
