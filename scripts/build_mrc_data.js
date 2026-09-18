const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const excelPath = 'C:/Users/MiguelEdwinPandoMona/Downloads/Actualizar supabase 18-09/Actualizar supabase.xlsx';
const workbook = XLSX.readFile(excelPath, { cellDates: true });
const rawData = XLSX.utils.sheet_to_json(workbook.Sheets['Plantilla_Carga_Diaria'], { raw: true });

const mrcMap = {};
let count = 0;

for (const row of rawData) {
  const code = (row['CÓDIGO PJ'] || '').toString().trim();
  const mrc = parseFloat(row['MRC']);
  if (code && !isNaN(mrc)) {
    mrcMap[code] = Math.round(mrc * 100) / 100;
    count++;
  }
}

console.log('Total entries in mrcMap:', count);

const fileContent = `// Diccionario estático de MRC (Monthly Recurring Charge en Soles S/) por Código PJ
// Extraído de Plantilla_Carga_Diaria (Actualizar supabase.xlsx)

export const MRC_BY_CODIGO_PJ: Record<string, number> = ${JSON.stringify(mrcMap, null, 2)};

export function getMRCForSede(codigoSede?: string): number {
  if (!codigoSede) return 98.39;
  const code = codigoSede.trim();
  return MRC_BY_CODIGO_PJ[code] ?? 98.39;
}

export function formatMRC(amount?: number): string {
  const val = amount !== undefined && amount !== null ? amount : 98.39;
  return 'S/ ' + val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
`;

const outPath = path.join(__dirname, '..', 'src', 'lib', 'mrcData.ts');
fs.writeFileSync(outPath, fileContent, 'utf8');
console.log('Successfully written to:', outPath);
