# Plan: piezas especiales (cohete y bomba)

Nada se ejecuta hasta el OK de Ferran. Todo lo de abajo está comprobado leyendo el código actual, salvo donde pone NO VERIFICADO.

## Correcciones a la propuesta (chocan con el código)

1. **Hoy el tablero solo guarda el tipo de ficha** ("t1"…"t6") y `findMatches` devuelve casillas sueltas, sin saber si el grupo es de 4, de 5, en línea o en L. Hay que rehacer la detección para que devuelva grupos con forma y dirección.
2. **"Activar al intercambiar con una vecina" cambia una regla actual:** hoy un intercambio sin match se deshace y no gasta movimiento. Propongo: intercambiar un especial siempre vale y gasta 1 movimiento.
3. **5 en línea recta no está definido** en la propuesta. Por defecto: 4 en línea = cohete; cualquier grupo de 5 o más (línea, L, T, cruz) = bomba.
4. **En cascadas no hay "ficha movida":** el especial se crea en el centro del grupo (o en el cruce de la L/T).
5. **El especial conserva su tipo/color** (necesario para "activarlo dentro de un match" y para que siga mostrando la foto del modo selfie).
6. **Reacción en cadena no es "combinación":** si un cohete alcanza una bomba, la bomba explota. Lo incluyo (si no, quedaría una bomba borrada sin explotar). Intercambiar dos especiales entre sí activa cada uno por separado, sin efecto extra.

## 1) Archivos y cambios

| Archivo | Cambio |
|---|---|
| `src/lib/boardSpecials.ts` (nuevo) | Lógica pura: codificar especial en la casilla (`t3` normal, `t3:h` cohete fila, `t3:v` cohete columna, `t3:b` bomba), `baseType()`, detección de grupos con forma, cálculo de casillas que limpia cada especial y cadena con límite. Con pruebas unitarias. |
| `src/config/featureFlags.ts` | `specialPieces: false` (apagado por defecto). |
| `src/components/Board.tsx` | Usar `baseType()` en todas las comparaciones (`findMatches`, `wouldCreateMatch`, `hasValidMoves`, `computeBiggestGroup`, ficha objetivo). `swapTiles`: crear especial en la ficha movida; intercambio con especial siempre válido. `removeMatches`: expandir casillas por especiales activados, dejar el nuevo especial sin borrar, y enviar a `onMatch` solo tipos base (así los objetivos de recolección cuentan igual). Relleno: el "copiar la ficha de abajo" de la ayuda adaptativa debe copiar solo el tipo base (si no, duplicaría especiales). Martillo sobre especial: lo activa. Cambio de ficha sobre especial: cambia el color y conserva el especial. Con el interruptor apagado, el camino es idéntico al actual. |
| `src/components/Tile.tsx` | Dibujar la marca del especial encima de la ficha (emoji, foto selfie o imagen de tema): no cambia qué se muestra debajo. |
| `src/index.css` | 2-3 clases para borde y marca del especial; sin filtros ni sombras. |
| `src/components/GameScreen.tsx` | Mínimo: un aviso opcional `onSpecialCreated` para el tip y los eventos `trackEvent`. **Puntuación sin tocar** (ver riesgos). |
| `src/components/game/SpecialPieceTip.tsx` (nuevo) | Aviso corto la primera vez de cada pieza, copiando el patrón de `FirstBigComboBanner` (una vez, guardado en el móvil). |
| `src/locales/es.json`, `en.json`, `pt.json` | Textos del aviso. |
| `src/pages/Admin.tsx` | Interruptor "Piezas especiales (prueba)" solo para este dispositivo. |

Deshacer, baraje y temas no necesitan cambios: el especial viaja dentro de la casilla, así que el historial de deshacer y el baraje lo conservan solos.

## 2) Riesgos y casos límite

- **Puntuación / dificultad (el más importante):** sin tocar la fórmula, cada activación puntúa como un match más (cohete limpia 8 fichas → tramo actual de "6 o más" = 300 puntos; bomba 9 → 300), multiplicado por la cascada. Los niveles de puntos y de recolección serán más fáciles sin cambiar `levels.ts`. En niveles 31-50 habrá menos derrotas → menos ofertas de rescate y menos vídeos de +5. Alternativa: puntuar la limpieza como match de 4 (80). Decisión de Ferran.
- **Último movimiento:** hoy el movimiento se descuenta antes de que lleguen los puntos y, al terminar la partida, el tablero se bloquea y la cascada se corta. Un cohete en el último movimiento podría no contar entero. Cómo lo resuelve exactamente el arreglo "BUG 2" existente: NO VERIFICADO; se prueba en el commit A antes de seguir.
- **Victoria con movimientos sobrantes:** la victoria salta en cuanto se alcanza el objetivo y corta la cascada; los especiales que queden en el tablero no se activan. Interacción con la secuencia final de movimientos sobrantes (`SugarCrushSequence`): NO VERIFICADO.
- **Creado y destruido en la misma jugada:** la casilla del nuevo especial se excluye del borrado de ese paso; si un especial activado la alcanza en el mismo paso, tampoco se borra.
- **Cadenas:** lista de visitados + tope fijo para que no haya bucles.
- **Fila superior / bordes:** la bomba en esquina limpia menos casillas (4 o 6); la caída actual rellena bien columnas enteras.
- **Deshacer:** hoy solo devuelve el tablero; NO devuelve puntos, fichas recogidas ni movimientos. Con especiales se podría activar un cohete, deshacer y repetirlo. Ya pasa hoy con matches normales, pero se nota más. No lo cambio sin OK.
- **Baraje:** con un especial en el tablero siempre hay jugada válida, así que no barajará; si baraja, los especiales se mueven de sitio pero no se pierden.
- **Partida a medias:** lo que se guarda al abrir una compra es nivel, movimientos, puntos y fichas recogidas; el tablero NO se guarda. Si la partida se restaura tras un pago, los especiales del tablero se pierden. No toco ese guardado (es de pagos).
- **Tutorial del nivel 1 y tableros fijos de niveles 1-3:** no se tocan; en el nivel 2 hay 27 fichas iguales, así que saldrán especiales muy pronto (bueno para el objetivo). Que el tutorial guiado no se rompa si aparece un especial: se prueba.
- **Modo ligero:** apaga pulsos, animaciones infinitas y sombras. La marca del especial será fija (borde + icono), sin depender de nada de eso.
- **Rendimiento:** ninguna capa nueva a pantalla completa; la limpieza reutiliza la animación "pop" que ya tienen las fichas. Fila/columna entera = hasta 8-15 fichas animadas a la vez más sus partículas actuales; en modo ligero las partículas ya se quitan. Comportamiento en el Doogee: NO VERIFICADO hasta probar.

## 3) Aspecto

- Cohete: la ficha de siempre con borde dorado fijo y una flecha doble pequeña en una esquina (↔ limpia fila, ↕ limpia columna).
- Bomba: borde rojo-anaranjado fijo y 💥 pequeño en una esquina.
- La foto/emoji/imagen de tema sigue viéndose entera debajo (importante para el modo selfie).
- Al activarse: solo el "pop" existente en las fichas afectadas y la vibración ya existente. Sin destellos, sin imágenes nuevas, sin filtros.

## 4) Commits (todos con el interruptor apagado hasta el final)

- **A — Base + cohete (lógica).** `boardSpecials.ts`, pruebas unitarias, cambios de `Board.tsx`, flag apagado. Marca provisional mínima para poder verlo. Prueba 390×844: con el flag apagado el juego se comporta igual que hoy; encendido, 4 en línea crea cohete, se activa por match y por intercambio, y limpia fila/columna; recolección cuenta bien.
- **B — Bomba + cadenas.** Grupos de 5+, 3×3, cadena cohete→bomba, martillo y cambio de ficha sobre especiales. Prueba: L, T, esquinas, cadena, deshacer, baraje.
- **C — Aspecto.** Marca definitiva en `Tile.tsx` + CSS. Prueba: emoji, foto selfie, tema con imágenes y modo ligero; captura de cada uno.
- **D — Aviso de ayuda + interruptor en Admin + eventos.** Prueba: el aviso sale una sola vez por pieza; el interruptor enciende/apaga en ese dispositivo.
- **E — Encender para todos** (una línea), solo tras el OK de Ferran después de probar. Requiere AAB nuevo.

Cada commit: hash, archivos, restauración exacta y estado en origin/main.

## 5) Créditos (rango, basado en lo que han costado las tareas recientes de este chat: 2-9 por encargo)

| Commit | Estimación |
|---|---|
| A | 8-14 |
| B | 5-9 |
| C | 3-6 |
| D | 4-7 |
| E | 1-2 |
| **Total** | **21-38** |

Puede costar más si: el último movimiento/victoria se comporta mal con cascadas largas (A); el tutorial del nivel 1 se rompe; Ferran pide ajustar la puntuación o el aspecto tras verlo; hay que arreglar el "deshacer" que no devuelve puntos. Cada ronda de ajuste: 2-5 más.

## 6) Cómo probar sin AAB

1. Vista previa de Lovable (o la web publicada) en el móvil o el PC.
2. Abrir Admin → activar "Piezas especiales (prueba)" → jugar niveles 1-5 y uno de 31-50.
3. Probar también con foto selfie puesta y con "Forzar modo ligero".
4. Solo si convence: commit E y AAB. La web no dice cómo irá en el Doogee con anuncios; eso solo lo dirá el AAB.

## 7) No se toca

Billing, pagos, precios, productos, Cloud, funciones de servidor, tablas, scripts de compilación, `android/`, anuncios, `levels.ts`, estrellas, temas, mapa, guardado de compra pendiente, fórmula de puntos (salvo decisión de Ferran).

## Decisiones que necesito de Ferran

1. 5 en línea recta: ¿bomba (propuesto) o cohete?
2. Puntos de una activación: ¿como match grande (300, más fácil) o como match de 4 (80)?
3. ¿Dejo "deshacer" como está (devuelve tablero, no puntos)?
