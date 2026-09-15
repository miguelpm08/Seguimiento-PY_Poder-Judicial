const fs = require('fs');
const content = fs.readFileSync('test_sp_list.js', 'utf8');
const match = content.match(/const token = "([^"]+)";/);
const token = match[1];

async function testMe() {
  const res = await fetch('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log('Status:', res.status, res.statusText);
  const data = await res.json();
  console.log('Respuesta /me:', data);
}

testMe();
