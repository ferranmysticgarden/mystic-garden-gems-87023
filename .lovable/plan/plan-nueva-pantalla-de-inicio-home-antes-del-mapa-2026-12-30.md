# Plan: nueva pantalla de inicio (HOME) antes del mapa

Nada se ejecuta hasta el OK de Ferran. El plan de piezas especiales queda aparcado y guardado en las notas del proyecto. Todo lo de abajo está leído en el código actual, salvo donde pone NO VERIFICADO.

## 1) Cómo está hoy

**Pantallas** (`src/pages/Index.tsx`, una sola variable): `menu` (el mapa, es la inicial), `game`, `levels`, `shop`, `customize`, `howtoplay`.

**Botón Atrás de Android** (`useBackButton`): en tienda, niveles y partida vuelve al mapa; en cualquier otra (mapa, y también **personalizar y cómo jugar**) abre la ventana de salir (`ExitConfirmModal`). Lo de personalizar/cómo jugar parece un descuido existente.

**Pantalla del mapa hoy, de arriba abajo:** nombre de usuario o "Invitado" + "Guardar"; sonido y música; Ajustes; puerta de salir → vidas y gemas (`GameHeader`, las gemas abren la tienda) → hucha (solo con 5+ niveles) → banner de evento → promoción "Pon tus fotos" → mapa de nodos (con el hada Luna junto al nivel actual) → "Cómo jugar" y "Google" (invitado) o "Tienda" (con cuenta) → rango del jugador (5+ niveles).
Flotando: columna lateral derecha (pase, racha, misiones, cofre, tienda) y botón de vídeo +10 gemas, ambos solo con 5+ niveles; esquinas ocultas de admin.
Ventanas automáticas (ruleta, calendario de racha, regalo de primera sesión, ofertas): varias solo saltan si la pantalla es `menu`.

**No existe hoy un botón JUGAR:** hay una función `handlePlayClick` preparada (entra al nivel actual o abre "sin vidas") que no usa ningún botón. Se entra tocando un nodo.

**Ajustes que existen** (`SettingsModal`): idioma (es/en/pt), sonido y música, notificaciones, invitar amigos. Cuenta/cerrar sesión dentro de Ajustes: no hay; qué ofrece exactamente la ventana de salir: NO VERIFICADO.

## 2) Propuesta de HOME (390×844, sin scroll)

```text
[Invitado · Guardar]      [🔊][🎵][⚙️]
        ❤️ vidas      💎 gemas
   Logo "Mystic Garden"  +  hada Luna
      "¡Hola! Vamos por el nivel 7"

        [      ▶  JUGAR      ]
          Nivel 7 · Jardín Encantado

   [🗺️ Niveles]        [📸 Tus fotos]
   [❓ Cómo se juega]  [🛍️ Tienda]
            (margen inferior seguro)
```

- **En HOME:** cabecera, vidas/gemas, logo, Luna con saludo, JUGAR, 4 accesos, Ajustes arriba.
- **Se quedan en el mapa:** nodos, hucha, banner de evento, columna lateral, botón de vídeo +10 gemas, rango, botón Google. Así HOME queda limpia y no cambia nada de anuncios ni ofertas.
- **JUGAR:** usa la función existente. 0 niveles → nivel 1 directo. Con progreso → entra directo al nivel actual (no hay hoy "ficha de nivel" previa; no la invento). Sin vidas → la ventana "sin vidas" de siempre.
- **Niveles** → el mapa actual. **Cómo se juega** → pantalla actual. **Tienda** → tienda actual (con su bloqueo actual si lo hay). **Tus fotos** → personalizar. **Ajustes** → ventana actual.
- **Atrás:** desde el mapa → HOME; desde HOME → ventana de salir. Propongo además que personalizar y cómo jugar vuelvan a HOME (hoy abren "salir"); solo con OK.

**Decisión técnica clave:** HOME no será una pantalla nueva en la lista, sino una "vista" dentro de `menu` (HOME o mapa). Así todo lo que hoy depende de "estar en el menú" (racha, ruleta, regalo de primera sesión, ofertas, música) sigue funcionando igual.

## 3) Gráficos y personaje

**Ya tenemos:** hada Luna en 5 poses (`public/luna/`: saludando 200 KB, volando 166 KB, señalando 206 KB, triste 264 KB, grande 560 KB); fondo del bosque (`public/mystic-forest-bg.jpg`, 171 KB) y el fondo animado común de la app; icono de la app (20 KB); iconos de línea ya usados en todo el juego. Si el fondo común usa esa imagen del bosque: NO VERIFICADO.
**Usaría:** Luna "saludando" (ya existe, no la grande), el fondo que ya hay, y el título con texto + degradado (sin imagen).
**Nuevo opcional:** un logotipo dibujado. Se puede generar y comprimir a menos de 80 KB; no es necesario para la primera versión.
**Rendimiento:** una sola imagen nueva en pantalla, sin capas a pantalla completa, sin sombras ni filtros nuevos, pulso del botón solo con `transform` y apagado en modo ligero. Comportamiento real en el Doogee: NO VERIFICADO hasta el AAB.
**Saludo de Luna:** una burbuja fija junto a ella (no ventana emergente), con 3-4 frases según situación (primera vez, con progreso, sin vidas, racha por reclamar), en es/en/pt.

## 4) Mundos/islas (solo propuesta, fase posterior)

Hoy: `src/data/worlds.ts` define 4 mundos (1-15 Jardín Encantado, 16-30 Bosque Místico, 31-45 Cielo Estelar, 46+ Reino Dorado). `levels.ts` tiene 50 niveles normales y 5 bonus (ids 110, …). El mapa dibuja un nodo por cada entrada (55) numerados 1-55, así que los nodos 51-55 no son niveles reales. Hay temas que se desbloquean en los niveles 65, 80 y 100, inalcanzables.
Propuesta: pantalla con 4 tarjetas-isla (emoji, nombre, progreso "7/15", candado), y al tocar una, solo sus niveles; Luna explica cada mundo.
Riesgos: toca el mapa (zona delicada: ya hubo un fallo de niveles que se rebloqueaban); los bonus y los nodos 51-55 hay que resolverlos antes; el Reino Dorado solo tiene 5 niveles; cambia qué ve el jugador al terminar un mundo.

## 5) Commits

- **A — Esqueleto + interruptor.** HOME mínima dentro de `menu`, apagada por defecto; interruptor en Admin "Nueva pantalla de inicio (prueba)" solo en ese dispositivo. Prueba: apagado = todo idéntico a hoy; encendido = se ve HOME.
- **B — JUGAR y navegación.** JUGAR (nuevo, con progreso, sin vidas), los 4 accesos, Ajustes, Atrás. Prueba de cada camino, incluida vuelta tras ganar/perder/abandonar.
- **C — Aspecto.** Disposición definitiva, botón grande, margen inferior seguro. Capturas 390×844 normal y modo ligero.
- **D — Luna y textos** es/en/pt. Prueba de cada frase y en los 3 idiomas.
- **E — Activar para todos** (una línea), tras OK. Requiere AAB nuevo (es pantalla de arranque).

Archivos previstos: `Index.tsx`, `src/components/menu/HomeScreen.tsx` (nuevo), `featureFlags.ts`, `Admin.tsx`, `index.css`, `src/locales/*.json`. Cada commit: hash, archivos, restauración y estado en origin/main.

## 6) Créditos (según lo que han costado los últimos encargos de este chat: 2-9 cada uno)

| Commit | Estimación |
|---|---|
| A | 4-7 |
| B | 4-8 |
| C | 4-8 |
| D | 3-6 |
| E | 1-2 |
| **Total** | **16-31** |

Puede costar más: `Index.tsx` es muy grande (1.685 líneas) y con muchas ventanas automáticas; si alguna se cruza con HOME hay que ajustar (2-4 por caso). Rondas de retoque visual: 2-4 cada una. Logotipo generado: 2-3.

## 7) Cómo probar sin AAB

Vista previa de Lovable o web publicada → Admin → activar "Nueva pantalla de inicio (prueba)" → probar como jugador nuevo (borrando datos del navegador) y con progreso, con y sin "Forzar modo ligero". El margen inferior real y el rendimiento en el Doogee solo los dirá el AAB.

## 8) Riesgos

- **Atrás:** hoy "volver al menú" es volver al mapa; hay que decidir en cada vuelta (ganar, perder, abandonar, cerrar tienda) si se va a HOME o al mapa. Propuesta: tras partida → mapa (como hoy); arranque y Atrás desde el mapa → HOME.
- **Login con Google / enlaces de entrada:** `useDeepLinks` solo cierra el navegador y crea la sesión, no cambia de pantalla; al volver se verá HOME. Vuelta de un pago con Stripe: entra directo a la partida, no pasa por HOME (no se toca).
- **Tutorial inicial:** existe una ventana de bienvenida (`Tutorial`) que salta la primera vez sobre el menú; saldría encima de HOME. Hay que decidir si se mantiene, o si la sustituye el saludo de Luna (propongo mantenerla en la prueba y decidir al verla). Tutorial guiado del nivel 1: no se toca.
- **Racha, ruleta, regalo de primera sesión, ofertas:** seguirán saltando igual, ahora posiblemente sobre HOME. Los nuevos (<5 niveles) ya no las ven.
- **Vídeo +10 gemas del menú:** se queda en el mapa; quien solo use JUGAR lo verá menos. Sin cambios de lógica.
- **Pantallas de derrota:** dentro de la partida, no se tocan.
- **Un toque más para ver el mapa** para jugadores antiguos.
- **Arranque:** al ser la primera pantalla, cualquier fallo afecta a todos → apagado por defecto y AAB propio.

## 9) No se toca

Billing, pagos, precios, productos, Cloud, funciones de servidor, tablas, scripts de compilación, `android/`, lógica de anuncios, niveles, estrellas, temas, el mapa actual por dentro, partida y derrota.

## Decisiones que necesito de Ferran

1. JUGAR con progreso: ¿entrar directo al nivel actual (propuesto)?
2. Al terminar una partida: ¿volver al mapa (propuesto) o a HOME?
3. ¿Arreglo que Atrás en personalizar/cómo jugar vuelva en vez de abrir "salir"?
