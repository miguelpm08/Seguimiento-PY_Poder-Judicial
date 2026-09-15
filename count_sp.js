const validToken = require('./valid_token.js');
const sitePath = "onperusac.sharepoint.com:/sites/PROYECTOMIGUEL";
const listName = "BD_Poder_Judicial";

async function countItems() {
  let url = `https://graph.microsoft.com/v1.0/sites/${sitePath}:/lists/${listName}/items?$select=id&$top=999`;
  let total = 0;
  while (url) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${validToken}` } });
    const data = await res.json();
    total += (data.value || []).length;
    url = data['@odata.nextLink'];
  }
  console.log(`TOTAL DE ITEMS ACTUALES EN SHAREPOINT BD_Poder_Judicial: ${total}`);
}

countItems();
