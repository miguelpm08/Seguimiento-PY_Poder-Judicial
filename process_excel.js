const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const originalPath = "C:\\Users\\MiguelEdwinPandoMona\\OneDrive - Win Empresas S.A.C\\Escritorio\\SharePoint List PJ BD\\BD Poder Judicial SharePoint List.xlsx";
const backupPath = "C:\\Users\\MiguelEdwinPandoMona\\OneDrive - Win Empresas S.A.C\\Escritorio\\SharePoint List PJ BD\\BD Poder Judicial SharePoint List - Copia Original.xlsx";

try {
  // 1. Crear copia de seguridad si no existe
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(originalPath, backupPath);
    console.log("Copia de seguridad creada en:", backupPath);
  }

  // 2. Leer Excel
  const wb = XLSX.readFile(originalPath);
  const sheet = wb.Sheets['BD'];
  const rawRows = XLSX.utils.sheet_to_json(sheet);

  console.log("Total registros leídos:", rawRows.length);

  // 3. Añadir nuevas columnas requeridas
  const updatedRows = rawRows.map((r, index) => {
    return {
      ...r,
      'ESTADO': r['ESTADO'] || 'Pendiente',
      'Fecha Programada': r['Fecha Programada'] || '',
      'Responsable': r['Responsable'] || '',
      'Tipo Visita': r['Tipo Visita'] || 'Migración',
      'Observaciones': r['Observaciones'] || ''
    };
  });

  // 4. Guardar Excel Actualizado
  const newSheet = XLSX.utils.json_to_sheet(updatedRows);
  wb.Sheets['BD'] = newSheet;
  XLSX.writeFile(wb, originalPath);
  console.log("Excel actualizado con éxito con las nuevas columnas: ESTADO, Fecha Programada, Responsable, Tipo Visita, Observaciones.");

  // 5. Generar JSON para la plataforma web
  const appSedes = updatedRows.map((r) => {
    const coordX = r['Coordenadas X\r\n(VALIDADAS)'];
    const coordY = r['Coordenadas Y\r\n(VALIDADAS)'];
    let coordenadas = '';
    if (coordX && coordY) {
      coordenadas = `${coordX}, ${coordY}`;
    }

    const deptoRaw = r['Departamento'] || 'LIMA';
    const departamento = deptoRaw.charAt(0).toUpperCase() + deptoRaw.slice(1).toLowerCase();

    return {
      id: String(r['N°']),
      title: r['Sede'] || `Sede PJ #${r['N°']}`,
      codigoSede: r['Cod. PJ'] || `PJ${r['N°']}`,
      corte: r['Corte'] || 'Corte Superior',
      distritoJudicial: r['Distrito'] ? `${r['Distrito']} (${departamento})` : departamento,
      circuito: String(r['CIRCUITO'] || `CIR-${r['N°']}`),
      departamento: departamento,
      provincia: r['Provincia'] || departamento,
      direccion: r['Dirección TDR'] || 'Sin dirección registrada',
      coordenadas: coordenadas,
      ipRouter: '',
      anchoBanda: r['Tipo de Sede'] || 'Fibra Óptica ON Empresas',
      estado: r['ESTADO'] || 'Pendiente',
      fechaProgramada: r['Fecha Programada'] || '',
      responsable: r['Responsable'] || '',
      tipoVisita: r['Tipo Visita'] || 'Migración',
      observaciones: r['Observaciones'] || (r['SECTOR'] ? `Sector: ${r['SECTOR']} | Equipos: ${r['EQUIPO 1'] || 'N/A'}` : '')
    };
  });

  const outputJsonPath = path.join(__dirname, 'src', 'data', 'sedesReal745.json');
  fs.mkdirSync(path.dirname(outputJsonPath), { recursive: true });
  fs.writeFileSync(outputJsonPath, JSON.stringify(appSedes, null, 2), 'utf-8');
  console.log("JSON exportado exitosamente a:", outputJsonPath, "con", appSedes.length, "sedes.");

} catch (err) {
  console.error("Error al procesar el Excel:", err);
}
