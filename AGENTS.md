# AGENTS.md — Arkanoid Neon

Guía operativa para agentes de IA y contribuidores. Fija las reglas que no se pueden romper y el flujo de publicación.

## Documentación canónica

Cada tema vive en un solo sitio; no repitas su contenido en los demás:

- [`README.md`](README.md): el juego, cómo se juega, ladrillos, power-ups, configuración, controles y créditos.
- [`docs/desarrollo.md`](docs/desarrollo.md): requisitos, comandos de desarrollo, estructura del proyecto, compilación Android y tecnologías.
- [`docs/publicacion.md`](docs/publicacion.md): funcionamiento técnico de CI, GitHub Pages y releases del APK.
- [`CHANGELOG.md`](CHANGELOG.md): historial y formato exacto de cada entrada.
- **Este fichero**: reglas de versionado, changelog, publicación, calidad, licencia y convenciones de commits.

Contexto mínimo: **web estática** (HTML5 + Canvas 2D + JavaScript sin bundler) publicada en GitHub Pages y **APK Android** con Capacitor 8 en GitHub Releases. Documentación, interfaz, comentarios y commits en **español**; identificadores de código en inglés. Licencia **AGPL-3.0-only**.

## Comandos obligatorios

- `npm run check`: comprobaciones estáticas (sintaxis, recursos, Capacitor, Android y coherencia del changelog). **Debe terminar en verde antes de cada commit.**
- `npm run bump patch|minor|major`: única forma de subir la versión. Actualiza a la vez `package.json`, `package-lock.json`, `android/app/build.gradle` (suma 1 al `versionCode`) y el pie de `www/index.html`.

El resto de comandos y requisitos están en [`docs/desarrollo.md`](docs/desarrollo.md).

## Reglas que no se pueden romper

### 1. Un commit a `main` = una entrada y una versión

- Cada commit que llega a `main`, sea del tipo que sea, tiene **su propia entrada** arriba del todo en [`CHANGELOG.md`](CHANGELOG.md) y **su propia versión**. No se acumulan varios commits en una entrada ni se reutiliza una versión.
- La entrada sigue **exactamente** el formato y las secciones de la cabecera de `CHANGELOG.md`: fecha, título descriptivo, tabla de ficheros y cambios, secciones funcionales que apliquen y las obligatorias `Por qué hacía falta` y `Qué se hizo`, cerrando con `- Versión **x.y.z**.`
- La versión se sube **siempre** con `npm run bump`; nunca edites la versión a mano en `package.json`, `package-lock.json`, `android/app/build.gradle` ni `www/index.html`:
  - `patch`: correcciones, cambios internos o documentación sin cambio funcional visible.
  - `minor`: funcionalidad nueva compatible.
  - `major`: cambios incompatibles o rediseño mayor.
- `npm run check` falla si la última versión del changelog no coincide con `package.json`, si una entrada no declara versión o si se repite alguna.
- No dejes una versión sin entrada ni una entrada sin subir la versión. Si olvidaste algo, no reescribas `main`: añádelo en un commit nuevo con su entrada y versión nuevas.

### 2. Al subir versión salta la release automáticamente

**Siempre que se sube la versión y se empuja a `main`, debe publicarse la release con el APK.** El workflow **Compilar y publicar APK** (`.github/workflows/release-apk.yml`) lee la versión de `package.json` y, si la etiqueta/release `vX.Y.Z` aún no existe, compila el APK de depuración y crea la release en ese commit con `Arkanoid-vX.Y.Z.apk`; si ya existe, no la duplica. El detalle de disparadores, omisión de versiones ya publicadas y reconstrucción manual está en [`docs/publicacion.md`](docs/publicacion.md).

- No crees etiquetas ni releases a mano para publicar una versión: basta con `npm run bump` + commit + push a `main`.
- No reutilices una etiqueta ni una versión ya publicada para otro commit.
- Tras el push, comprueba que **CI**, **Desplegar en GitHub Pages** y **Compilar y publicar APK** terminan en verde y que la release contiene `Arkanoid-vX.Y.Z.apk`.

### 3. Flujo de publicación

1. Haz el cambio en `www/`, Android, workflows o documentación.
2. Añade la entrada de la nueva versión al principio de `CHANGELOG.md`.
3. Ejecuta `npm run bump patch|minor|major`.
4. Ejecuta `npm run check` y corrige cualquier fallo.
5. Haz commit en `main` con un mensaje descriptivo en español (`feat:`, `fix:`, `docs:`, `ci:`, `chore:`...).
6. Empuja `main`. CI, GitHub Pages y la release del APK se encargan del resto.

### 4. Calidad y reglas técnicas

- No publiques con `npm run check` en rojo.
- Mantén las rutas relativas en `index.html` para que la web funcione en `/arkanoid/` (detalles de desarrollo en [`docs/desarrollo.md`](docs/desarrollo.md)).
- No añadas dependencias sin justificarlas: la web no tiene dependencias de ejecución y el APK solo usa Capacitor y su plugin de sistema de archivos.
- Respeta la estética y el idioma: interfaz, textos y documentación en español; comentarios en español; identificadores en inglés.

### 5. Android, licencia y privacidad

- `versionName` y `versionCode` los gestiona `npm run bump`; no los edites a mano.
- El APK de las releases es de **depuración** (clave debug): sirve para instalar y probar, no para Google Play. La compilación y notas de Android están en [`docs/desarrollo.md`](docs/desarrollo.md#apk-android).
- Todo el proyecto es **AGPL-3.0-only**; no se introducen licencias incompatibles.
- Sin backend, analítica ni telemetría: los datos del usuario (récord y configuración) se guardan solo en `localStorage` y, en Android, en el fichero local de configuración de la app (`arkanoid-config.json`).

## Convenciones de commits

- Mensajes descriptivos en español, con prefijo convencional cuando aplique: `feat:`, `fix:`, `docs:`, `ci:`, `chore:`.
- Un commit por cambio lógico; evita mensajes genéricos como «cambios» o «update».
- No reescribas el historial de `main` ya publicado; si falta algo, se corrige en un commit nuevo con su entrada y su versión.
