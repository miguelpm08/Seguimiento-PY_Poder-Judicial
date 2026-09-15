const XLSX = require('xlsx');
const path = require('path');

const filePath = "C:\\Users\\MiguelEdwinPandoMona\\OneDrive - Win Empresas S.A.C\\Escritorio\\SharePoint List PJ BD\\BD Poder Judicial SharePoint List.xlsx";

try {
  const workbook = XLSX.readFile(filePath);
  console.log("Hojas disponibles:", workbook.SheetNames);

  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

  console.log("\nTotal de filas en la primera hoja:", data.length);
  console.log("\nCabeceras (Fila 1):", data[0]);
  console.log("\nMuestra Fila 2:", data[1]);
  console.log("\nMuestra Fila 3:", data[2]);
} catch (err) {
  console.error("Error al leer el archivo Excel:", err);
}
