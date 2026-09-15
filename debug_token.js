const fs = require('fs');
const content = fs.readFileSync('test_sp_list.js', 'utf8');
const match = content.match(/const token = "([^"]+)";/);
const token = match[1];
const parts = token.split('.');
console.log('Total de partes separadas por punto:', parts.length);
console.log('Longitudes:', parts[0].length, parts[1].length, parts[2].length);

const header = Buffer.from(parts[0], 'base64').toString();
console.log('Header:', header);

const payload = Buffer.from(parts[1], 'base64').toString();
const payloadJson = JSON.parse(payload);
console.log('UPN:', payloadJson.upn);
console.log('Audiencia:', payloadJson.aud);
console.log('Issued at:', new Date(payloadJson.iat * 1000).toISOString());
console.log('Expires at:', new Date(payloadJson.exp * 1000).toISOString());
console.log('Ahora (aprox):', new Date().toISOString());

// Comprobar si expiró
const nowSec = Math.floor(Date.now() / 1000);
console.log('¿Expiró?:', nowSec > payloadJson.exp ? 'SI' : 'NO');
