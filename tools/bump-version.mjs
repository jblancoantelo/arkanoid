// Sube la versión de Arkanoid Neon en todos los sitios donde se publica.
// Uso: npm run bump [patch|minor|major]   (por defecto: patch)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const write = (rel, text) => writeFileSync(join(ROOT, rel), text);

const kind = process.argv[2] ?? 'patch';
if (!['patch', 'minor', 'major'].includes(kind)) {
  console.error('Uso: npm run bump [patch|minor|major]');
  process.exit(1);
}

const pkg = JSON.parse(read('package.json'));
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(pkg.version);
const buildTime = new Date().toISOString();
if (!match) {
  console.error(`Versión no válida en package.json: ${pkg.version}`);
  process.exit(1);
}

let [major, minor, patch] = match.slice(1).map(Number);
if (kind === 'major') {
  major += 1;
  minor = 0;
  patch = 0;
} else if (kind === 'minor') {
  minor += 1;
  patch = 0;
} else {
  patch += 1;
}
const next = `${major}.${minor}.${patch}`;

pkg.version = next;
write('package.json', `${JSON.stringify(pkg, null, 2)}\n`);

if (existsSync(join(ROOT, 'package-lock.json'))) {
  const lock = JSON.parse(read('package-lock.json'));
  lock.version = next;
  if (lock.packages?.['']) lock.packages[''].version = next;
  write('package-lock.json', `${JSON.stringify(lock, null, 2)}\n`);
}

// El APK de Android lleva la misma versión y suma 1 al versionCode.
const gradlePath = 'android/app/build.gradle';
if (existsSync(join(ROOT, gradlePath))) {
  let gradle = read(gradlePath);
  const codeMatch = /versionCode\s+(\d+)/.exec(gradle);
  const nextCode = codeMatch ? Number(codeMatch[1]) + 1 : 1;
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${nextCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${next}"`);
  write(gradlePath, gradle);
}

// Pie de la pantalla de entrada: «vX.Y.Z · Web y Android · Teclado o táctil».
const htmlPath = 'www/index.html';
if (existsSync(join(ROOT, htmlPath))) {
  const html = read(htmlPath);
  const updated = html.replace(
    /(<p class="menu-foot">)v\d+(?:\.\d+)*( · Web y Android · Teclado o táctil)/,
    `$1v${next}$2`
  );
  if (updated === html) {
    console.warn('Aviso: no se encontró la versión del pie del menú en www/index.html');
  } else {
    write(htmlPath, updated);
  }
}

// Versión que lleva incrustada la app (web y APK) para comparar actualizaciones.
const versionPath = 'www/js/version.js';
if (existsSync(join(ROOT, versionPath))) {
  write(
    versionPath,
    `// ============================================================
//  ARKANOID NEON · Versión instalada
//  La versión y la fecha las actualiza \`npm run bump\`.
// ============================================================

export const APP_VERSION = '${next}';
export const BUILD_TIME = '${buildTime}';
`,
  );
}

// version.json lo consulta la web para detectar versiones nuevas.
if (existsSync(join(ROOT, 'www'))) {
  write('www/version.json', `${JSON.stringify({ version: next, buildTime }, null, 2)}\n`);
}

// La caché del service worker lleva la versión para que el navegador detecte
// que hay un sw.js nuevo en cada publicación.
const swPath = 'www/sw.js';
if (existsSync(join(ROOT, swPath))) {
  const sw = read(swPath);
  const updated = sw.replace(/const CACHE = '[^']*';/, `const CACHE = 'arkanoid-neon-v${next}';`);
  if (updated === sw) console.warn('Aviso: no se encontró la constante CACHE en www/sw.js');
  else write(swPath, updated);
}

// Regenera las notas del changelog que van incrustadas en la app.
const meta = spawnSync(process.execPath, [join(ROOT, 'tools', 'build-meta.mjs')], { stdio: 'inherit' });
if (meta.status !== 0) {
  console.error('No se pudo generar www/js/changelog-data.js');
  process.exit(1);
}

console.log(`Versión: ${match[0]} → ${next}`);
console.log('Recuerda añadir la entrada de esta versión en CHANGELOG.md.');
console.log(`Siguiente paso: git add -A && git commit -m "chore: versión ${next}" && git push`);
console.log(`Al llegar a main, el workflow publicará la release v${next} automáticamente.`);
