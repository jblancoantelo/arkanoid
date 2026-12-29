# Publicación

Funcionamiento técnico de la integración continua, GitHub Pages y las releases del APK. Las reglas obligatorias de versión, changelog y publicación están en [`AGENTS.md`](../AGENTS.md).

## Workflows

El repositorio incluye tres workflows en `.github/workflows/`:

| Workflow | Se ejecuta cuando… | Qué hace |
| --- | --- | --- |
| **CI** (`ci.yml`) | Push a `main` o pull request | Instala dependencias con `npm ci` y ejecuta `npm run check`. |
| **Desplegar en GitHub Pages** (`deploy-pages.yml`) | El workflow CI termina en `main` (o a mano) | Genera `www/version.json`, empaqueta `www/` y lo publica en GitHub Pages. Si CI falla, no publica. |
| **Compilar y publicar APK** (`release-apk.yml`) | Push a `main` con una versión nueva en `package.json` (lo habitual tras `npm run bump`), push de una etiqueta `v*` o a mano | Lee la versión, calcula `vX.Y.Z` y, si esa release no existe, sincroniza Capacitor, compila el APK de depuración y la crea con `Arkanoid-vX.Y.Z.apk`. Si se empuja la etiqueta `v*` o se lanza a mano, reemplaza el APK aunque la release ya exista. |

## Web en GitHub Pages

- Dirección: <https://jblancoantelo.github.io/arkanoid/>
- La web usa **rutas relativas** en `index.html`, el service worker y `sw.js`, así que funciona igual en la raíz de un dominio que en la subruta `/arkanoid/` (el *service worker* queda con ámbito `/arkanoid/`).
- Antes de empaquetar `www/`, el workflow ejecuta `node tools/write-version.mjs` para escribir `www/version.json` con la versión de `package.json` y la fecha del despliegue. La app consulta ese fichero sin caché para avisar de que hay una versión nueva; el service worker cambia el nombre de su caché en cada `npm run bump` y espera a que el usuario pulse **Descargar actualización**.
- En este repositorio ya está activado (**Settings → Pages → Build and deployment → Source: GitHub Actions**); si se recrea el repositorio, basta con activarlo así una vez. A partir de ahí, cada push a `main` que pase el CI se publica solo. También puedes lanzar el despliegue manualmente desde **Actions → Desplegar en GitHub Pages → Run workflow**.

## APK en GitHub Releases

- Releases: <https://github.com/jblancoantelo/arkanoid/releases> (`Arkanoid-vX.Y.Z.apk`).
- Al subir una versión a `main` no hace falta crear etiquetas ni releases a mano: el workflow **Compilar y publicar APK** lee `package.json`, calcula `vX.Y.Z` y crea la release en ese commit si aún no existe. Si ya existe, no vuelve a publicar.
- Para forzar la reconstrucción del APK de una versión ya publicada:

  ```bash
  git tag v1.0.2
  git push origin v1.0.2
  ```

  Con una etiqueta `v*` (o desde **Actions → Compilar y publicar APK → Run workflow**, indicando en `tag` una etiqueta/release existente), el workflow reemplaza el APK con `gh release upload --clobber`.

### Notas de compilación

- El APK se compila en `ubuntu-latest` con Node 22, Java 21 (Temurin) y el SDK de Android del runner; no requiere `android/local.properties`, que está ignorado en git.
- Los archivos generados (`android/app/src/main/assets/public/`, `capacitor.config.json` de `assets`, `android/capacitor-cordova-android-plugins/`, `build/`, `.gradle/`) están en `.gitignore`: `npx cap sync android` los recrea en cada compilación.
- El APK publicado es de **depuración** (firmado con la clave debug de Android): sirve para instalar y probar, no para publicar en Google Play.
