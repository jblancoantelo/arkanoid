// Comprobaciones estáticas de la web y la configuración (se ejecuta en CI y en local con `npm run check`)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WWW = join(ROOT, 'www');
let errors = 0;
let checked = 0;

function ok(msg) {
  console.log('  OK  ' + msg);
}
function fail(msg) {
  errors++;
  console.error('FALLO ' + msg);
}

function walkJs(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkJs(p, out);
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}

// 1. Sintaxis de todos los scripts de la web
const jsFiles = walkJs(WWW);
for (const file of jsFiles) {
  const rel = file.slice(ROOT.length + 1).replace(/\\/g, '/');
  const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  checked++;
  if (r.status === 0) ok('sintaxis ' + rel);
  else fail('sintaxis ' + rel + '\n' + (r.stderr || r.stdout));
}

// 2. index.html: recursos locales referenciados
const html = readFileSync(join(WWW, 'index.html'), 'utf8');
const refs = new Set();
for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const ref = m[1];
  if (/^(https?:|data:|mailto:|#|\/\/)/.test(ref)) continue;
  refs.add(ref.split(/[?#]/)[0]);
}
for (const ref of refs) {
  const p = join(WWW, ref);
  if (existsSync(p)) ok('index.html referencia ' + ref);
  else fail('index.html referencia un archivo inexistente: ' + ref);
}

// 3. Configuración de Capacitor
try {
  const cap = JSON.parse(readFileSync(join(ROOT, 'capacitor.config.json'), 'utf8'));
  if (cap.webDir && existsSync(join(ROOT, cap.webDir))) ok('capacitor.config.json → webDir "' + cap.webDir + '"');
  else fail('capacitor.config.json apunta a un webDir inexistente: ' + cap.webDir);
  if (cap.appId) ok('appId ' + cap.appId);
  else fail('capacitor.config.json no define appId');
} catch (e) {
  fail('capacitor.config.json: ' + e.message);
}

// 4. Proyecto Android presente (para compilar el APK)
const manifestPath = join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (existsSync(manifestPath)) ok('proyecto Android presente');
else fail('falta android/app/src/main/AndroidManifest.xml');

// 5. Versión y changelog: una entrada por versión, sin duplicados, y la última coincide con package.json
try {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const changelog = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
  const entries = [...changelog.matchAll(/^## \[\d{4}-\d{2}-\d{2}\]/gm)].length;
  const versions = [...changelog.matchAll(/^- Versión \*\*(\d+\.\d+\.\d+)\*\*\.$/gm)].map((m) => m[1]);
  if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) fail('package.json no tiene una versión x.y.z válida: ' + pkg.version);
  else if (!entries || entries !== versions.length) fail(`CHANGELOG.md tiene ${entries} entradas y ${versions.length} versiones; cada entrada debe declarar su versión`);
  else if (new Set(versions).size !== versions.length) fail('CHANGELOG.md repite alguna versión');
  else if (versions[0] !== pkg.version) fail(`la última versión de CHANGELOG.md (${versions[0]}) no coincide con package.json (${pkg.version})`);
  else ok(`CHANGELOG.md tiene ${entries} entradas y su última versión (${versions[0]}) coincide con package.json`);

  const gradle = readFileSync(join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const gradleVersion = /versionName\s+"([^"]+)"/.exec(gradle)?.[1];
  if (gradleVersion === pkg.version) ok('android/app/build.gradle usa versionName ' + gradleVersion);
  else fail(`android/app/build.gradle tiene versionName ${gradleVersion ?? '(ninguno)'} y package.json ${pkg.version}`);

  const footerVersion = /<p class="menu-foot">v(\d+\.\d+\.\d+)/.exec(html)?.[1];
  if (footerVersion === pkg.version) ok('www/index.html muestra la versión v' + footerVersion);
  else fail(`www/index.html muestra la versión ${footerVersion ?? '(ninguna)'} y package.json ${pkg.version}`);

  // Metadatos de versión y actualizaciones incrustados en la app
  const versionJs = readFileSync(join(WWW, 'js', 'version.js'), 'utf8');
  const versionConst = /export const APP_VERSION = '([^']+)'/.exec(versionJs);
  if (versionConst && versionConst[1] === pkg.version) ok(`www/js/version.js declara v${pkg.version}`);
  else fail(`www/js/version.js debe declarar APP_VERSION '${pkg.version}' (ejecuta npm run bump)`);

  if (existsSync(join(WWW, 'version.json'))) {
    const versionJson = JSON.parse(readFileSync(join(WWW, 'version.json'), 'utf8'));
    if (versionJson.version === pkg.version) ok(`www/version.json coincide con v${pkg.version}`);
    else fail(`www/version.json (${versionJson.version}) no coincide con package.json (${pkg.version})`);
  } else {
    fail('falta www/version.json (se genera con npm run bump)');
  }

  const sw = readFileSync(join(WWW, 'sw.js'), 'utf8');
  const cacheConst = /const CACHE = '([^']+)'/.exec(sw);
  const expectedCache = `arkanoid-neon-v${pkg.version}`;
  if (cacheConst && cacheConst[1] === expectedCache) ok(`caché del service worker: ${expectedCache}`);
  else fail(`sw.js debe usar CACHE = '${expectedCache}' (ejecuta npm run bump)`);

  const assetsBlock = sw.match(/const\s+ASSETS\s*=\s*\[([\s\S]*?)\];/);
  if (!assetsBlock) {
    fail('no se encontró la lista ASSETS en sw.js');
  } else {
    const entries = [...assetsBlock[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const entry of entries) {
      if (entry === './') continue;
      const rel = entry.replace(/^\.\//, '');
      if (!existsSync(join(WWW, rel))) fail('sw.js precachea un archivo inexistente: ' + entry);
    }
  }

  const meta = spawnSync(process.execPath, [join(ROOT, 'tools', 'build-meta.mjs'), '--check'], { encoding: 'utf8' });
  if (meta.status === 0) ok('www/js/changelog-data.js está al día con CHANGELOG.md');
  else fail('www/js/changelog-data.js está desactualizado; ejecuta npm run meta');
} catch (e) {
  fail('versión y changelog: ' + e.message);
}

console.log('');
if (errors) {
  console.error(`Comprobación fallida: ${errors} error(es) (${checked} archivos JS revisados).`);
  process.exit(1);
}
console.log(`Todo correcto: ${checked} archivos JS y ${refs.size + 1} recursos referenciados verificados.`);
