# ARKANOID NEON

**Juego de romper ladrillos** con estética neón: controla la pala, lanza la bola, destruye muros de colores, recoge power-ups y supera niveles cada vez más duros. Todo en español, con controles de ratón, teclado y táctiles.

Disponible como **web estática** y como **APK para Android**.

- Web: <https://jblancoantelo.github.io/arkanoid/>
- APK: [releases de GitHub](https://github.com/jblancoantelo/arkanoid/releases/latest) (`Arkanoid-vX.Y.Z.apk`)

---

## Cómo se juega

- Empiezas con **3 vidas** y una pala de tamaño normal. Si la bola cae por debajo de la pala pierdes una vida; con vidas infinitas activadas reaparece sin descontar.
- La bola rebota en paredes, ladrillos y pala. El ángulo de salida depende del punto de la pala donde impacta (hasta **60°**) y cada golpe de pala acelera ligeramente la bola, hasta un máximo de **620**.
- La velocidad base de la bola crece con el nivel: parte de **350** y suma **28 por nivel**, con un tope de **160** extra.
- Hay **16 diseños de nivel** que se repiten en ciclos. Cada vuelta añade **+1 de dureza** a los ladrillos que tienen vida finita, y la velocidad de la bola sigue aumentando.
- Algunos niveles incorporan **bloques en movimiento** (ver más abajo).
- Al destruir todos los ladrillos rompibles del nivel se suman **500 puntos** y pasas al siguiente.
- El juego incluye **vidas infinitas**, **nivel inicial** (1 a 50) y **armas o combos por defecto** para configurar la partida antes de empezar.

## Niveles con bloques en movimiento

Los niveles **12** (Filas que se mecen), **13** (Ascensor Vertical), **15** (Órbita Doble) y **16** (Núcleo Galáctico) tienen filas de ladrillos que no se quedan quietas:

- **Oscilación horizontal**: la fila se mece de izquierda a derecha; en algunos niveles cada fila va desfasada respecto a la anterior, como una ola.
- **Ascensor vertical**: un bloque de filas sube y baja; los niveles están diseñados para que siempre quede hueco por debajo.
- La bola rebota teniendo en cuenta el movimiento del ladrillo y mantiene su velocidad; los láseres también alcanzan a los ladrillos móviles.
- Cada ladrillo en movimiento muestra una pequeña **doble flecha** tenue que indica su dirección.

Niveles nuevos: **11** Cruce de Neones, **12** Filas que se mecen, **13** Ascensor Vertical, **14** Diamante Roto, **15** Órbita Doble y **16** Núcleo Galáctico.

## Ladrillos y puntuación

| Ladrillo | Color | Dureza | Puntos |
| --- | --- | --- | --- |
| `R` | Rojo | 1 | 50 |
| `O` | Naranja | 1 | 60 |
| `Y` | Amarillo | 1 | 70 |
| `G` | Verde | 1 | 80 |
| `C` | Cian | 1 | 90 |
| `B` | Azul | 1 | 100 |
| `P` | Morado | 1 | 110 |
| `S` | Plata | 2 (+1 por ciclo) | 150 |
| `M` | Oro | Indestructible | 0 |

- Cada ladrillo destruido puede soltar un **power-up** (probabilidad del **24 %**).
- Recoger un power-up suma **100 puntos**.
- El **récord** se guarda en el dispositivo y se actualiza durante la partida.

## Power-ups

| Power-up | Letra | Efecto |
| --- | --- | --- |
| **Expandir** | `E` | Ensancha la pala de 94 a 136 durante 14 s; si está activado por defecto, dura toda la partida. |
| **Multibola** | `M` | Lanza dos bolas adicionales desde la primera (máximo 6 en pantalla). |
| **Láser** | `L` | La pala dispara dos láseres con `Espacio`, clic o toque durante 12 s; con el láser por defecto, toda la partida. |
| **Lenta** | `S` | Reduce la velocidad de las bolas actuales un 22 % (mínimo 270); con la opción por defecto, las bolas nuevas ya salen más lentas. |
| **Imán** | `C` | La pala atrapa la bola al golpearla; se vuelve a lanzar con `Espacio`, clic o toque. |
| **Vida extra** | `B` | Suma una vida hasta un máximo de 6 (no hace nada con vidas infinitas). |

## Configuración de partida

Desde la pantalla de inicio puedes ajustar:

- **Vidas infinitas**: no se descuentan vidas al perder la bola.
- **Nivel inicial**: de 1 a 50.
- **Armas / combos por defecto**: activa o desactiva `Expandir`, `Láser`, `Multibola`, `Lenta` e `Imán`; los botones **Combo** (Láser + Multibola + Expandir), **Todo** y **Nada** aplican selecciones rápidas.
- **Guardar / Cargar fichero**: guarda la configuración en `arkanoid-config.json` o cárgala desde un archivo JSON válido. En Android se guarda en el almacenamiento local de la app; en la web se descarga o se selecciona con el explorador de archivos.

La configuración se conserva entre sesiones en `localStorage` y, en Android, también en el fichero local `arkanoid-config.json`.

## Controles

### Ratón, táctil y teclado

| Acción | Control |
| --- | --- |
| Mover la pala | Ratón o dedo sobre la pantalla; `←` / `→` o `A` / `D` |
| Lanzar la bola y disparar láser | `Espacio`, clic o toque |
| Pausa / reanudar | `P` o `Esc`, o botón de pausa del HUD |
| Activar o silenciar sonido | Botón de altavoz del HUD |

- En pausa o al superar un nivel aparece el botón **Configuración** para volver al menú inicial.
- Al perder la última vida se muestra la puntuación final y el récord, con acceso a la configuración para reintentar.

## Audio y persistencia

- Los efectos de sonido se sintetizan en tiempo real con **Web Audio**; no hay archivos de audio externos.
- El botón de sonido silencia o reactiva todos los efectos.
- Solo se guardan el récord y la configuración en el dispositivo; no hay cuentas, backend ni telemetría.

## Novedades y actualizaciones

- El botón **NOVEDADES** del menú abre el centro de actualizaciones: versión instalada, notas de esa versión extraídas de `CHANGELOG.md`, historial completo desplegable y botón **Buscar actualización**.
- En la web descarga la nueva compilación con el service worker y recarga la página; en el APK consulta la última release de GitHub y abre la descarga del `Arkanoid-vX.Y.Z.apk` en el navegador.
- El botón muestra un indicador dorado cuando hay una actualización disponible. No hay comprobaciones automáticas en segundo plano.

---

## Documentación

- [`docs/desarrollo.md`](docs/desarrollo.md): requisitos, comandos, estructura del proyecto, compilación Android y tecnologías.
- [`docs/publicacion.md`](docs/publicacion.md): CI, GitHub Pages y publicación de releases.
- [`AGENTS.md`](AGENTS.md): reglas de versión, changelog y publicación para agentes y contribuidores.
- [`CHANGELOG.md`](CHANGELOG.md): historial de versiones.

---

## Créditos y licencia

- Código y diseño de **Arkanoid Neon**, distribuido bajo la **GNU Affero General Public License v3.0** (ver [`LICENSE`](LICENSE)).
- No se utilizan imágenes, sonidos ni recursos externos: los gráficos se dibujan en tiempo real sobre canvas y el audio se genera en el navegador.
