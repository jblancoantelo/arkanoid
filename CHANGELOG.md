# Changelog

Historial de cambios de **Arkanoid Neon**, ordenado de más reciente a más antiguo. Cada entrada corresponde a un commit integrado en `main` y a su versión. Las reglas de versionado y publicación están en [`AGENTS.md`](AGENTS.md).

Formato de cada entrada:

```md
## [YYYY-MM-DD] — Título descriptivo del cambio

| Cambio | Detalle |
|--------|---------|
| `ruta/fichero` | Qué se cambió y con qué detalle técnico |

### Añadido
- Lo nuevo que se incorpora (si aplica).

### Cambiado
- Lo que se modifica o reorganiza (si aplica).

### Corregido
- Lo que se arregla (si aplica).

### Por qué hacía falta
- El problema o la necesidad que motivó el cambio.

### Qué se hizo
- Qué se decidió, cómo se resolvió y qué se debe saber.

- Versión **x.y.z**.
```

La entrada **1.0.0** agrupa los commits de la publicación inicial.

## [2026-12-28] — Estructura documental, changelog versionado y publicación automática

| Cambio | Detalle |
|--------|---------|
| `README.md` | Pasa de un título suelto a documentación de usuario: cómo se juega, ladrillos y puntuación, power-ups, configuración, controles, audio, persistencia, enlaces a documentación y créditos |
| `docs/desarrollo.md` | Nueva guía técnica con requisitos, comandos web, estructura del proyecto, compilación Android, plugin de archivos y tecnologías |
| `docs/publicacion.md` | Nueva guía con el funcionamiento técnico de CI, GitHub Pages, releases del APK y notas de compilación |
| `AGENTS.md` | Nuevo fichero con la documentación canónica y las reglas de versionado, changelog, publicación, calidad, licencia y commits |
| `CHANGELOG.md` | Nuevo historial con una entrada por versión y el formato exacto de las entradas |
| `tools/bump-version.mjs` | Nuevo comando `npm run bump` que sube la versión en `package.json`, `package-lock.json`, `android/app/build.gradle` (con `versionCode` +1) y el pie de `www/index.html` |
| `tools/check.mjs` | Nuevas comprobaciones de sintaxis, recursos de `index.html`, Capacitor, Android y coherencia entre versión, changelog, Gradle y pie del menú |
| `.github/workflows/ci.yml` | Nuevo workflow de integración continua: `npm ci` y `npm run check` en cada push a `main` y en cada pull request |
| `.github/workflows/deploy-pages.yml` | Nuevo workflow que publica `www/` en GitHub Pages tras un CI en verde en `main` |
| `.github/workflows/release-apk.yml` | Se reescribe para publicar automáticamente la release al subir la versión en `main`, manteniendo el soporte de etiquetas `v*` y ejecución manual; el APK pasa a llamarse `Arkanoid-vX.Y.Z.apk` |
| `package.json` | Nuevos scripts `check`, `bump`, `serve`, `apk:debug` y `apk`, y campo `private` |
| `www/index.html`, `www/style.css` | Pie del menú con la versión y estilo `.menu-foot` |
| `package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html` | Versión 1.0.1 → 1.0.2 (`versionName` `1.0.2`, `versionCode` 3 y pie del menú `v1.0.2`) |

### Añadido
- Documentación separada por responsabilidades: juego en `README.md`, desarrollo en `docs/desarrollo.md`, publicación en `docs/publicacion.md` y reglas en `AGENTS.md`.
- Historial versionado en `CHANGELOG.md` y comando `npm run bump patch|minor|major`.
- CI, despliegue en GitHub Pages y release automática del APK al subir la versión en `main`.
- Comprobaciones estáticas en `npm run check`, incluidas la coherencia del changelog y la versión visible en la web.

### Cambiado
- El workflow de release se dispara también en cada push a `main`, lee la versión de `package.json` y omite la compilación si la etiqueta o la release ya existen.
- Los scripts de desarrollo se completan con `check`, `bump`, `serve`, `apk:debug` y `apk`; se conserva `build`.

### Por qué hacía falta
- El repositorio solo tenía un `README.md` con el título y un workflow que únicamente reaccionaba a etiquetas `v*`; no había guía de desarrollo, reglas de contribución, historial de versiones ni forma reproducible de subir la versión.
- Las releases dependían de crear y empujar etiquetas a mano, y la versión de npm, Android y la interfaz podía quedar desincronizada.

### Qué se hizo
- Se replicó la estructura de documentación y automatización de Vanguardia Nebular, adaptada al tamaño y las características de Arkanoid Neon.
- Se añadieron los workflows de CI, Pages y release, los scripts de versión y comprobación, y el pie de versión en la pantalla de entrada.
- Verificado con `node tools/check.mjs`; la release `v1.0.2` se publicará automáticamente al integrar este cambio en `main`.

- Versión **1.0.2**.

## [2026-12-25] — Actualiza iconos, título y Capacitor 8

| Cambio | Detalle |
|--------|---------|
| `android/**`, `www/**`, `package.json`, `package-lock.json` | Actualización de iconos, título de la aplicación a «Arkanoid» y dependencias a Capacitor 8; ajuste de `minSdkVersion` a 24 y del `versionCode` a 2 |
| `package.json`, `android/app/build.gradle` | Versión 1.0.0 → 1.0.1 (`versionName` `1.0.1`, `versionCode` 2) |

### Cambiado
- La app pasa a identificarse como **Arkanoid** en Android y se actualiza a Capacitor 8 con `@capacitor/filesystem`.
- Se renuevan los iconos y recursos nativos.

### Por qué hacía falta
- La versión inicial usaba Capacitor 7 y un título genérico; era necesario alinearla con Capacitor 8 y darle identidad propia.

### Qué se hizo
- Se actualizaron dependencias, recursos y configuración Android, se fijó `minSdkVersion 24` y se publicó la release `v1.0.1`.

- Versión **1.0.1**.

## [2026-12-25] — Publicación inicial: Arkanoid Neon para web y Android

| Cambio | Detalle |
|--------|---------|
| `www/index.html`, `www/style.css`, `www/game.js` | Juego completo en HTML5 + Canvas 2D + JavaScript: 10 diseños de nivel, ladrillos con dureza y puntuación, pala, bolas, láseres, power-ups, configuración de partida, récord, pausa, audio WebAudio y controles de ratón, teclado y táctiles |
| `android/**` | Proyecto nativo Capacitor con `MainActivity`, iconos y splash |
| `.github/workflows/release-apk.yml` | Workflow inicial que compilaba el APK al empujar una etiqueta `v*` o de forma manual y lo adjuntaba a la release |
| `capacitor.config.json`, `package.json`, `package-lock.json`, `LICENSE` | Configuración de Capacitor, dependencias, scripts y licencia AGPL-3.0-only |

### Añadido
- **Arkanoid Neon**, juego de romper ladrillos con power-ups, vidas infinitas opcionales, nivel inicial seleccionable, armas por defecto y configuración exportable e importable.
- Versión web estática y APK de Android empaquetado con Capacitor.
- Release inicial `v1.0.0` con el APK de depuración.

### Por qué hacía falta
- El repositorio solo contenía la licencia y la configuración inicial; faltaba el juego, su empaquetado Android y la automatización de publicación.

### Qué se hizo
- Se creó el juego web completo sin recursos externos, se empaquetó con Capacitor para Android y se añadió el workflow inicial de compilación y publicación del APK.

- Versión **1.0.0**.
