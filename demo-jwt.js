// DEMO de seguridad JWT: falsifica el payload de un token SIN la firma válida.
// Uso:  node demo-jwt.js <token-copiado-del-navegador>
//
// Qué muestra: el payload del JWT no está encriptado (cualquiera lo lee y lo
// edita), pero la FIRMA se calcula con el secreto del servidor. Al alterar el
// payload, la firma deja de coincidir y el servidor rechaza el token.

const tokenOriginal = process.argv[2];

if (!tokenOriginal) {
  console.log('Pegá el token como argumento:');
  console.log('  node demo-jwt.js "eyJhbGciOi..."');
  process.exit(1);
}

const partes = tokenOriginal.trim().split('.');
if (partes.length !== 3) {
  console.log('Eso no parece un JWT (debe tener 3 partes separadas por puntos).');
  process.exit(1);
}

const decodificar = (b64url) => JSON.parse(Buffer.from(b64url, 'base64url').toString('utf8'));
const codificar = (obj) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');

const header = decodificar(partes[0]);
const payload = decodificar(partes[1]);

console.log('=== TOKEN ORIGINAL ===');
console.log('Header :', JSON.stringify(header));
console.log('Payload:', JSON.stringify(payload, null, 2));

// ---- Acá está la "falsificación": cambiamos el rol (y el id) en el payload ----
const payloadFalsificado = { ...payload, rol: 'admin', id_usuario: 1 };

const tokenFalsificado = [partes[0], codificar(payloadFalsificado), partes[2]].join('.');

console.log('\n=== PAYLOAD FALSIFICADO (rol -> admin, id_usuario -> 1) ===');
console.log(JSON.stringify(payloadFalsificado, null, 2));

console.log('\n=== TOKEN FALSIFICADO (con la firma ORIGINAL, ya inválida) ===');
console.log(tokenFalsificado);

console.log(`
Cómo probarlo:
  1. DevTools (F12) -> Aplicación -> Cookies -> localhost:3000
  2. Reemplazá el valor de la cookie "token" por el token de arriba.
  3. Recargá la página: el servidor lo RECHAZA (te manda al login),
     porque la firma no coincide con el payload alterado.
`);
