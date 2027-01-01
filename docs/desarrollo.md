# Desarrollo

Guía técnica de Arkanoid Neon: requisitos, comandos, estructura, compilación Android y tecnologías. Las reglas de versión, changelog y publicación están en [`AGENTS.md`](../AGENTS.md); el funcionamiento de CI, Pages y releases, en [`publicacion.md`](publicacion.md).

## Requisitos

- **Node.js** 20 o superior (probado con Node 24) y npm.
- Para compilar Android: **JDK 21**, **Android SDK** con la plataforma **36** y *build-tools* 36, y la variable de entorno `ANDROID_HOME` (o `ANDROID_SDK_ROOT`) apuntando al SDK. Gradle se descarga solo mediante el wrapper incluido.

## Web

```bash
npm install
npm run serve        # sirve www/ en http://localhost:5173
```

No hay paso de compilación: `www/` es la aplicación final y puede servirse desde cualquier alojamiento estático. El *service worker* solo se registra cuando no se ejecuta dentro de Capacitor, de modo que la web funciona sin conexión tras la primera visita; no incluye manifiesto PWA.

Para comprobar que todo está en orden antes de subir cambios:

```bash
npm run check        # sintaxis, recursos de index.html, Capacitor, Android y changelog
```

## Estructura del proyecto

```
├── www/                       Aplicación web (HTML5 + Canvas 2D + JavaScript sin bundler)
│   ├── index.html             Estructura del HUD, canvas, overlay, panel de configuración y panel de novedades
│   ├── style.css              Estilos, panel de configuración, novedades y adaptación móvil
│   ├── game.js                Lógica completa: niveles, ladrillos, pala, bolas, láseres, power-ups, configuración, audio y controles
│   ├── sw.js                  Service worker (caché sin conexión; solo en la versión web)
│   ├── version.json           Versión publicada para que la web detecte actualizaciones (no se cachea)
│   └── js/
│       ├── version.js         Versión y fecha de compilación incrustadas (npm run bump)
│       ├── changelog-data.js  Notas del changelog generadas desde CHANGELOG.md (tools/build-meta.mjs)
│       ├── update.js          Comprobación de actualizaciones: service worker (web) y releases de GitHub (APK)
│       └── news.js            Panel de novedades, historial de versiones y estados de actualización
├── android/                   Proyecto nativo generado por Capacitor
│   └── app/src/main/          Manifest, MainActivity, recursos, iconos y splash
├── docs/
│   ├── desarrollo.md          Esta guía: requisitos, estructura, Android y tecnologías
│   └── publicacion.md         CI, GitHub Pages y releases del APK
├── tools/
│   ├── check.mjs              Comprobaciones de sintaxis, recursos, service worker, Capacitor, Android y changelog (npm run check)
│   ├── bump-version.mjs       Sube la versión en npm, Android, la web, el service worker y el changelog incrustado (npm run bump)
│   ├── build-meta.mjs         Genera www/js/changelog-data.js desde CHANGELOG.md (npm run meta)
│   └── write-version.mjs      Escribe www/version.json en el despliegue
├── .github/workflows/
│   ├── ci.yml                 Integración continua: comprueba la web en cada push a main y en cada PR
│   ├── deploy-pages.yml       Publica www/ en GitHub Pages cuando CI termina bien en main
│   └── release-apk.yml        Compila y publica el APK en releases (versión nueva en main, tags v* o manual)
├── AGENTS.md                  Reglas de versión, changelog y publicación
├── CHANGELOG.md               Historial de cambios
├── capacitor.config.json      Configuración de Capacitor
├── package.json               Scripts de desarrollo y compilación
└── LICENSE                    GNU AGPL v3
```

## APK Android

```bash
npm install
npm run apk
```

El script `apk` ejecuta `npx cap sync android` (copia `www/` al proyecto nativo) y `gradlew.bat assembleDebug`. El resultado queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

También puedes ejecutar los pasos por separado:

```bash
npm run cap:sync
npm run apk:debug
```

En Linux o macOS, el paso de Gradle equivalente es `cd android && ./gradlew assembleDebug`.

Notas sobre Android:

- Paquete `com.arkanoid.neon`, `minSdk 24`, `compileSdk 36` y `targetSdk 35`. El plugin `@capacitor/browser` arrastra `androidx.browser:1.9.0`, que exige `compileSdk 36` y Android Gradle Plugin 8.9.1 o superior (`android/build.gradle`).
- `MainActivity` extiende `BridgeActivity` sin personalizaciones. La app usa el plugin `@capacitor/filesystem` para guardar y leer `arkanoid-config.json` en el directorio `DATA`; en la web, la configuración se descarga o se carga mediante un `<input type="file">`.
- El APK se firma con la **clave de depuración** de Android: sirve para instalar y probar en cualquier dispositivo, pero para publicar en Google Play hay que generar un *release* firmado con una clave propia (`./gradlew assembleRelease`).
- Si cambias `www/`, vuelve a ejecutar `npm run apk` para regenerar el APK.
- La versión de Android (`versionName`) y el `versionCode` los actualiza `npm run bump`; no se editan a mano.

## Tecnologías

- **Canvas 2D** con resolución lógica de 480 × 760 escalada con *letterbox* al contenedor; efecto de sacudida al romper ladrillos y al perder una vida.
- **JavaScript clásico** para el juego (`game.js`) y **módulos ES** solo para versión, changelog y actualizaciones (`www/js/`), sin framework ni empaquetador.
- **Service worker** propio (`www/sw.js`) en la versión web para funcionar sin conexión y detectar nuevas publicaciones; en el APK no se registra.
- **DOM y CSS** para el HUD, el overlay de menú/pausa/nivel superado/fin y el panel de configuración; adaptación móvil con `@media`.
- **WebAudio** para todos los efectos de sonido, sintetizados en tiempo real.
- **localStorage** para el récord (`arkanoid_neon_highscore_v1`) y la configuración (`arkanoid_neon_config_v1`); en Android, además, fichero `arkanoid-config.json` mediante Capacitor Filesystem.
- **Capacitor 8**, `@capacitor/filesystem` para la configuración local y `@capacitor/browser` para abrir la descarga del APK en las actualizaciones.
