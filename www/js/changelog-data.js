// Fichero generado por tools/build-meta.mjs a partir de CHANGELOG.md. No editar a mano.
export const CHANGELOG_ENTRIES = [
  {
    "date": "2027-01-01",
    "title": "Corregida la compilación del APK con Android SDK 36",
    "version": "1.2.1",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`android/build.gradle`",
        "Android Gradle Plugin 8.7.2 → 8.9.1, mínimo que exige `androidx.browser:1.9.0`"
      ],
      [
        "`android/variables.gradle`",
        "`compileSdkVersion` 35 → 36 para `androidx.browser:1.9.0`; `targetSdkVersion` sigue en 35"
      ],
      [
        "`docs/desarrollo.md`",
        "Requisitos y notas de Android actualizados a la plataforma 36 y AGP 8.9.1"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.2.0 → 1.2.1 (`versionName` `1.2.1`, `versionCode` 6 y pie del menú `v1.2.1`)"
      ],
      [
        "`www/js/version.js`, `www/version.json`, `www/sw.js`, `www/js/changelog-data.js`",
        "Metadatos, caché del service worker y notas incrustadas regenerados por `npm run bump`"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Corregido",
        "items": [
          "La release del APK fallaba en `:app:checkDebugAarMetadata` porque `@capacitor/browser` 8.0.6 arrastra `androidx.browser:browser:1.9.0`, que exige `compileSdk 36` y Android Gradle Plugin 8.9.1 o superior."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El workflow «Compilar y publicar APK» terminaba en rojo al subir a `main` y no llegaba a crear la release `v1.2.0`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se subió el Android Gradle Plugin a 8.9.1 (compatible con el wrapper Gradle 8.11.1) y `compileSdk` a 36, manteniendo `minSdk 24` y `targetSdk 35`.",
          "Se compiló el APK de depuración en local con `gradlew assembleDebug` y se verificó con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-31",
    "title": "Nuevos niveles y bloques en movimiento",
    "version": "1.2.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/game.js`",
        "Seis niveles nuevos (11 a 16); `LEVEL_MOTION` con filas de ladrillos que oscilan en horizontal y en vertical; `updateMovingBricks` y `normalizeBallVelocity`; colisiones de bola y láser contra ladrillos móviles; doble flecha de dirección en el dibujo"
      ],
      [
        "`README.md`",
        "Documentados los 16 diseños de nivel, los niveles nuevos y el funcionamiento de los bloques en movimiento"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.1.0 → 1.2.0 (`versionName` `1.2.0`, `versionCode` 5 y pie del menú `v1.2.0`)"
      ],
      [
        "`www/js/version.js`, `www/version.json`, `www/sw.js`, `www/js/changelog-data.js`",
        "Metadatos, caché del service worker y notas incrustadas regenerados por `npm run bump`"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Niveles 11 a 16**: Cruce de Neones, Filas que se mecen, Ascensor Vertical, Diamante Roto, Órbita Doble y Núcleo Galáctico.",
          "**Bloques en movimiento** en los niveles 12, 13, 15 y 16: filas que se mecen en horizontal (con desfase entre filas) y bloques que suben y bajan en vertical.",
          "La bola rebota usando la velocidad del ladrillo en movimiento y conserva su rapidez; los ladrillos móviles muestran una doble flecha tenue con su dirección."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El total de diseños de nivel pasa de 10 a 16; los ciclos y el aumento de dureza por vuelta siguen funcionando igual."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Con 10 niveles el juego se quedaba corto y todos los muros eran estáticos."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se añadió `LEVEL_MOTION`, indexado por el número de nivel dentro del ciclo, con reglas por filas (`axis`, `amp`, `period`, `phase` y `phaseStep`).",
          "`loadLevel` guarda la posición base y los parámetros de movimiento de cada ladrillo; `updateMovingBricks` aplica la oscilación senoidal y guarda la velocidad del ladrillo para las colisiones.",
          "Se ajustaron las amplitudes para que ningún ladrillo salga del área de juego ni se solape con otro, y se comprobó con una simulación automática de los niveles nuevos."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-29",
    "title": "Notas de versión, historial y actualizaciones en web y APK",
    "version": "1.1.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/index.html`",
        "Nuevo botón «NOVEDADES» en el menú con indicador de actualización y panel modal con versión instalada, notas, historial y acciones"
      ],
      [
        "`www/js/update.js`",
        "Comprobación de actualizaciones: `version.json` y service worker en web; release más reciente de GitHub y descarga del APK con el plugin Browser en Android"
      ],
      [
        "`www/js/news.js`",
        "Render de las notas de la versión instalada y del historial desde `changelog-data.js`, y control del panel de novedades"
      ],
      [
        "`www/js/changelog-data.js`",
        "Notas del changelog incrustadas como módulo ES, generadas desde `CHANGELOG.md`"
      ],
      [
        "`www/js/version.js`",
        "Versión y fecha de compilación incrustadas, gestionadas por `npm run bump`"
      ],
      [
        "`www/sw.js`",
        "Service worker con caché versionada, activación manual mediante `SKIP_WAITING` y `version.json` siempre desde la red"
      ],
      [
        "`www/style.css`",
        "Estilos del panel de novedades, tablas del changelog, estados de actualización y aviso del menú"
      ],
      [
        "`tools/build-meta.mjs`, `tools/write-version.mjs`",
        "Generación reproducible de `changelog-data.js` y `version.json`"
      ],
      [
        "`tools/bump-version.mjs`, `tools/check.mjs`",
        "El bump actualiza `version.js`, `version.json`, la caché del service worker y el changelog incrustado; el check verifica su coherencia"
      ],
      [
        "`.github/workflows/deploy-pages.yml`",
        "Genera `version.json` con la fecha de despliegue antes de publicar"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/capacitor.build.gradle`, `android/capacitor.settings.gradle`",
        "Nuevo script `meta` y plugin `@capacitor/browser` para abrir la descarga del APK"
      ],
      [
        "`README.md`, `docs/desarrollo.md`, `docs/publicacion.md`",
        "Documentación de novedades, actualizaciones y ficheros nuevos"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.2 → 1.1.0 (`versionName` `1.1.0`, `versionCode` 4 y pie del menú `v1.1.0`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Novedades de la versión actual**: el panel muestra la versión instalada, su fecha de compilación y las notas de esa versión extraídas de `CHANGELOG.md`.",
          "**Historial completo**: sección desplegable con todas las versiones del changelog, de la más reciente a la más antigua.",
          "**Buscar actualización**:",
          "Indicador dorado en el botón **NOVEDADES** del menú cuando hay una actualización disponible."
        ],
        "paragraphs": [
          "- En la web: consulta `version.json` sin caché, fuerza `reg.update()` del service worker y avisa si hay una compilación nueva esperando; el botón **Descargar actualización** activa el service worker nuevo y recarga la página. - En el APK: consulta la última release de GitHub, compara versiones semver y el botón **Descargar APK** abre la descarga del `Arkanoid-vX.Y.Z.apk` en el navegador del dispositivo."
        ],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "La web incorpora un service worker que precarga los recursos para funcionar sin conexión; no se activa solo al instalarse, sino que espera a que el usuario decida actualizar.",
          "La caché del service worker se llama `arkanoid-neon-vX.Y.Z` y se actualiza automáticamente en cada `npm run bump`.",
          "El historial que se muestra en la app se genera con `npm run meta` (y automáticamente en el bump) a partir de `CHANGELOG.md`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Los usuarios no tenían forma de consultar qué incluye la versión que están usando ni el historial de cambios.",
          "En la web no había ninguna comprobación visible de versiones nuevas; en el APK no existía ningún aviso ni enlace de descarga de la última release."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se adaptó el sistema de novedades y actualizaciones de Vanguardia Nebular a la web estática sin bundler de Arkanoid Neon, con un panel modal accesible desde el menú y un módulo ES para la lógica de actualizaciones.",
          "Se generan `www/js/changelog-data.js` y `www/version.json` de forma reproducible, y `npm run check` falla si no coinciden con `CHANGELOG.md` y `package.json`.",
          "Verificado con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-28",
    "title": "Estructura documental, changelog versionado y publicación automática",
    "version": "1.0.2",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`README.md`",
        "Pasa de un título suelto a documentación de usuario: cómo se juega, ladrillos y puntuación, power-ups, configuración, controles, audio, persistencia, enlaces a documentación y créditos"
      ],
      [
        "`docs/desarrollo.md`",
        "Nueva guía técnica con requisitos, comandos web, estructura del proyecto, compilación Android, plugin de archivos y tecnologías"
      ],
      [
        "`docs/publicacion.md`",
        "Nueva guía con el funcionamiento técnico de CI, GitHub Pages, releases del APK y notas de compilación"
      ],
      [
        "`AGENTS.md`",
        "Nuevo fichero con la documentación canónica y las reglas de versionado, changelog, publicación, calidad, licencia y commits"
      ],
      [
        "`CHANGELOG.md`",
        "Nuevo historial con una entrada por versión y el formato exacto de las entradas"
      ],
      [
        "`tools/bump-version.mjs`",
        "Nuevo comando `npm run bump` que sube la versión en `package.json`, `package-lock.json`, `android/app/build.gradle` (con `versionCode` +1) y el pie de `www/index.html`"
      ],
      [
        "`tools/check.mjs`",
        "Nuevas comprobaciones de sintaxis, recursos de `index.html`, Capacitor, Android y coherencia entre versión, changelog, Gradle y pie del menú"
      ],
      [
        "`.github/workflows/ci.yml`",
        "Nuevo workflow de integración continua: `npm ci` y `npm run check` en cada push a `main` y en cada pull request"
      ],
      [
        "`.github/workflows/deploy-pages.yml`",
        "Nuevo workflow que publica `www/` en GitHub Pages tras un CI en verde en `main`"
      ],
      [
        "`.github/workflows/release-apk.yml`",
        "Se reescribe para publicar automáticamente la release al subir la versión en `main`, manteniendo el soporte de etiquetas `v*` y ejecución manual; el APK pasa a llamarse `Arkanoid-vX.Y.Z.apk`"
      ],
      [
        "`package.json`",
        "Nuevos scripts `check`, `bump`, `serve`, `apk:debug` y `apk`, y campo `private`"
      ],
      [
        "`www/index.html`, `www/style.css`",
        "Pie del menú con la versión y estilo `.menu-foot`"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.1 → 1.0.2 (`versionName` `1.0.2`, `versionCode` 3 y pie del menú `v1.0.2`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "Documentación separada por responsabilidades: juego en `README.md`, desarrollo en `docs/desarrollo.md`, publicación en `docs/publicacion.md` y reglas en `AGENTS.md`.",
          "Historial versionado en `CHANGELOG.md` y comando `npm run bump patch|minor|major`.",
          "CI, despliegue en GitHub Pages y release automática del APK al subir la versión en `main`.",
          "Comprobaciones estáticas en `npm run check`, incluidas la coherencia del changelog y la versión visible en la web."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El workflow de release se dispara también en cada push a `main`, lee la versión de `package.json` y omite la compilación si la etiqueta o la release ya existen.",
          "Los scripts de desarrollo se completan con `check`, `bump`, `serve`, `apk:debug` y `apk`; se conserva `build`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El repositorio solo tenía un `README.md` con el título y un workflow que únicamente reaccionaba a etiquetas `v*`; no había guía de desarrollo, reglas de contribución, historial de versiones ni forma reproducible de subir la versión.",
          "Las releases dependían de crear y empujar etiquetas a mano, y la versión de npm, Android y la interfaz podía quedar desincronizada."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se replicó la estructura de documentación y automatización de Vanguardia Nebular, adaptada al tamaño y las características de Arkanoid Neon.",
          "Se añadieron los workflows de CI, Pages y release, los scripts de versión y comprobación, y el pie de versión en la pantalla de entrada.",
          "Verificado con `node tools/check.mjs`; la release `v1.0.2` se publicará automáticamente al integrar este cambio en `main`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-25",
    "title": "Actualiza iconos, título y Capacitor 8",
    "version": "1.0.1",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`android/**`, `www/**`, `package.json`, `package-lock.json`",
        "Actualización de iconos, título de la aplicación a «Arkanoid» y dependencias a Capacitor 8; ajuste de `minSdkVersion` a 24 y del `versionCode` a 2"
      ],
      [
        "`package.json`, `android/app/build.gradle`",
        "Versión 1.0.0 → 1.0.1 (`versionName` `1.0.1`, `versionCode` 2)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Cambiado",
        "items": [
          "La app pasa a identificarse como **Arkanoid** en Android y se actualiza a Capacitor 8 con `@capacitor/filesystem`.",
          "Se renuevan los iconos y recursos nativos."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "La versión inicial usaba Capacitor 7 y un título genérico; era necesario alinearla con Capacitor 8 y darle identidad propia."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se actualizaron dependencias, recursos y configuración Android, se fijó `minSdkVersion 24` y se publicó la release `v1.0.1`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-25",
    "title": "Publicación inicial: Arkanoid Neon para web y Android",
    "version": "1.0.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/index.html`, `www/style.css`, `www/game.js`",
        "Juego completo en HTML5 + Canvas 2D + JavaScript: 10 diseños de nivel, ladrillos con dureza y puntuación, pala, bolas, láseres, power-ups, configuración de partida, récord, pausa, audio WebAudio y controles de ratón, teclado y táctiles"
      ],
      [
        "`android/**`",
        "Proyecto nativo Capacitor con `MainActivity`, iconos y splash"
      ],
      [
        "`.github/workflows/release-apk.yml`",
        "Workflow inicial que compilaba el APK al empujar una etiqueta `v*` o de forma manual y lo adjuntaba a la release"
      ],
      [
        "`capacitor.config.json`, `package.json`, `package-lock.json`, `LICENSE`",
        "Configuración de Capacitor, dependencias, scripts y licencia AGPL-3.0-only"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Arkanoid Neon**, juego de romper ladrillos con power-ups, vidas infinitas opcionales, nivel inicial seleccionable, armas por defecto y configuración exportable e importable.",
          "Versión web estática y APK de Android empaquetado con Capacitor.",
          "Release inicial `v1.0.0` con el APK de depuración."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El repositorio solo contenía la licencia y la configuración inicial; faltaba el juego, su empaquetado Android y la automatización de publicación."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se creó el juego web completo sin recursos externos, se empaquetó con Capacitor para Android y se añadió el workflow inicial de compilación y publicación del APK."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  }
];
