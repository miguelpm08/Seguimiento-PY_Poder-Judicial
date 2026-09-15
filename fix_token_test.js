const fs = require('fs');
const content = fs.readFileSync('test_sp_list.js', 'utf8');
const match = content.match(/const token = "([^"]+)";/);
const token = match[1];
const parts = token.split('.');

// In base64:
// "RGlyZWN0b3J5LlFjY2Vz" -> Directory.Qcces
// "RGlyZWN0b3J5LkFjY2Vz" -> Directory.Acces
// Let's check if replacing 'RGlyZWN0b3J5LlFjY2Vz' with 'RGlyZWN0b3J5LkFjY2Vz' in parts[1] produces valid signature:

const fixedPayloadPart = parts[1].replace('RGlyZWN0b3J5LlFjY2Vz', 'RGlyZWN0b3J5LkFjY2Vz');

async function testFixedToken() {
  const candidateToken = `${parts[0]}.${fixedPayloadPart}.${parts[2]}`;
  const res = await fetch('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${candidateToken}` }
  });
  console.log('Test con corrección Directory.AccessAsUser.All:');
  console.log('Status:', res.status, res.statusText);
  if (res.ok) {
    console.log('¡FUNCIONÓ! Token válido:', await res.json());
  } else {
    console.log('Falló:', await res.json());
  }
}

testFixedToken();
