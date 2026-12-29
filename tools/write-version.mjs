// Escribe www/version.json con la versión de package.json y la fecha/hora actual.
// Se usa en el despliegue para que la web pueda comprobar si hay una versión nueva.
// Uso: node tools/write-version.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const buildTime = new Date().toISOString();

const out = {
  version: pkg.version,
  buildTime,
};
// La versión del fichero debe coincidir con la incrustada en la app.
const versionFile = readFileSync(join(ROOT, 'www', 'js', 'version.js'), 'utf8');
const embedded = /export const APP_VERSION = '([^']+)'/.exec(versionFile);
if (!embedded || embedded[1] !== pkg.version) {
  console.error('www/js/version.js no coincide con package.json; ejecuta npm run bump.');
  process.exit(1);
}
writeFileSync(join(ROOT, 'www', 'version.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(`www/version.json → v${pkg.version} (${buildTime})`);
