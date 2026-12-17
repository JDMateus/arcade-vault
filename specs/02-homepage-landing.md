# SPEC 02 — Homepage (landing) de Arcade Vault

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-17
> **Objetivo:** Portar a `/` la landing de `references/templates/home-about/home.jsx` como página estática con datos mock, moviendo la Biblioteca a `/biblioteca`.

## Por qué existe esta spec

La plantilla `references/templates/home-about/` añade una landing ("Inicio") que pasa a ser la puerta de entrada del sitio. Hoy `/` lo ocupa la Biblioteca de SPEC 01. Esta spec fija el cambio de rutas, qué parte del CSS nuevo se porta y cómo se adapta el texto de la plantilla a nuestro catálogo real.

## Alcance

**Dentro:**

- Página **Inicio** en `/` con las seis secciones de `home.jsx`, en el mismo orden:
  1. Hero: siluetas pixel flotantes (8 SVG), eyebrow "▸ INSERTA UNA MONEDA\_", título en tres líneas, subtítulo, CTAs "▶ EXPLORAR JUEGOS" y "✦ CREAR CUENTA", indicador "DESLIZA ▼".
  2. `// 01` ¿POR QUÉ ARCADE VAULT?: 4 tarjetas de features con icono pixel.
  3. `// 02` JUEGOS DISPONIBLES AHORA: rail con los 6 primeros juegos de `GAMES` y botón "VER TODOS LOS JUEGOS →".
  4. Banda de stats: 3 bloques.
  5. `// 03` ACTIVIDAD EN VIVO: ticker "ÚLTIMAS PUNTUACIONES" (7 filas) y "TOP JUGADORES · HOY" (5 filas con barra) con enlace "VER SALÓN →".
  6. `// 04` PRECIOS: tarjeta "JUGADOR VAULT" con sello "FREE PLAY" y 3 preguntas FAQ.
  7. CTA final "¿LISTO PARA JUGAR?" con botón "INSERTAR MONEDA →".
- Animación de aparición al hacer scroll (`.reveal` → `.reveal.in`) con un componente cliente.
- Biblioteca movida de `/` a `/biblioteca`, sin cambios funcionales.
- Nav con enlaces **Inicio · Biblioteca · Salón de la Fama** (escritorio y panel móvil).
- `/acceso?modo=registro` abre la pestaña CREAR CUENTA.
- Port a `app/styles/arcade-vault.css` de los bloques CSS de la landing.
- Textos adaptados al catálogo real (ver Modelo de datos).

**Fuera de alcance (para specs futuras):**

- Página **Acerca de** y formulario de contacto (`about.jsx`), y su enlace en el nav.
- Estilos de GAMEPAD, variantes de tema, score floaters y ABOUT PAGE de `home-about/styles.css`.
- Datos reales en el ticker, top jugadores o stats: todo es mock fijo.
- Auto-scroll o actualización periódica del ticker.
- Cambios en el diseño de las pantallas de SPEC 01.
- Autenticación real (sigue siendo solo visual).

## Modelo de datos

Mock estático, tipado y separado del JSX.

```ts
// lib/home.ts
import type { GameColor } from './games';

export type FeatureIcon = 'GAMEPAD' | 'FREE' | 'TROPHY' | 'ROCKET';

export interface Feature {
  icon: FeatureIcon;
  title: string;
  desc: string;
  color: GameColor;
}
export interface HomeStat {
  n: string;
  u: string;
  s: string;
}
export interface TickerRow {
  player: string;
  game: string;
  score: number;
  ago: string;
  color: GameColor;
}
export interface TopPlayer {
  rank: number;
  player: string;
  score: number;
}
export interface Faq {
  q: string;
  a: string;
}

export const FEATURES: Feature[]; // 4, orden de la plantilla
export const HOME_STATS: HomeStat[]; // 3
export const TICKER: TickerRow[]; // 7, valores literales de la plantilla
export const TOP_TODAY: TopPlayer[]; // 5, valores literales de la plantilla
export const PRICING_PERKS: string[]; // 6 líneas "✔ …"
export const FAQS: Faq[]; // 3
```

Adaptaciones de texto respecto a la plantilla (el resto se copia literal):

- Feature "JUEGOS CLÁSICOS": `"Bloque Buster, Caída, Serpentina y muchos más. Los mejores arcades de todos los tiempos en un solo lugar."` (sin nombres de juegos de terceros).
- Primer stat: `{ n: "8", u: "JUEGOS", s: "Y CONTANDO" }`, igual a `GAMES.length`.

Convenciones:

- Puntuaciones con `toLocaleString("es-ES")`, renderizadas en servidor.
- Ancho de barra de `TOP_TODAY`: `100 - i * 16` % (como la plantilla).
- `modo` de `/acceso`: `"registro"` abre CREAR CUENTA; cualquier otro valor o ausencia abre INICIAR SESIÓN.

## Rutas y archivos

| Ruta          | Archivo                   | Cambio                         |
| ------------- | ------------------------- | ------------------------------ |
| `/`           | `app/page.tsx`            | Pasa a renderizar la landing   |
| `/biblioteca` | `app/biblioteca/page.tsx` | Nuevo: renderiza `<Library />` |
| `/acceso`     | `app/acceso/page.tsx`     | Lee `searchParams.modo`        |

Componentes nuevos en `components/home/`:

- `home-silhouettes.tsx` — servidor. Los 8 SVG decorativos del hero.
- `feature-icon.tsx` — servidor. Iconos GAMEPAD / FREE / TROPHY / ROCKET.
- `mini-card.tsx` — servidor. `<Link href="/juegos/<id>">` con portada CSS, título y categoría.
- `reveal.tsx` — cliente. Envuelve una sección, observa con `IntersectionObserver` (umbral 0.12) y añade `in` al entrar; deja de observar tras la primera vez.

Archivos modificados:

- `components/nav.tsx` — enlace Inicio; Biblioteca a `/biblioteca`.
- `components/auth-form.tsx` — prop `initialTab`; tras enviar o "JUGAR COMO INVITADO" va a `/biblioteca`.
- `app/juegos/[id]/page.tsx` ("VOLVER AL VAULT"), `app/salon/page.tsx` ("VOLVER A LA BIBLIOTECA") y `app/not-found.tsx` ("VOLVER AL VAULT") — enlazan a `/biblioteca`.
- `app/styles/arcade-vault.css` — bloques `HOME PAGE` (incluye `.reveal`), `ACTIVITY` y `PRICING` de `home-about/styles.css`.

Enlaces de la landing:

| Elemento                                    | Destino                 |
| ------------------------------------------- | ----------------------- |
| EXPLORAR JUEGOS, VER TODOS, INSERTAR MONEDA | `/biblioteca`           |
| CREAR CUENTA, EMPEZAR GRATIS                | `/acceso?modo=registro` |
| Mini-card                                   | `/juegos/<id>`          |
| VER SALÓN →                                 | `/salon`                |

## Plan de implementación

1. Añadir a `app/styles/arcade-vault.css` los bloques `HOME PAGE`, `ACTIVITY` y `PRICING` de `references/templates/home-about/styles.css`. Añadir `@media (prefers-reduced-motion: reduce)` que deje `.reveal` visible sin transición. Verificar: `npm run build` sin errores; las pantallas de SPEC 01 no cambian.
2. Crear `app/biblioteca/page.tsx` con `<Library />`. Verificar: `/biblioteca` muestra las 8 tarjetas; `/` sigue funcionando.
3. Actualizar `components/nav.tsx`: enlaces Inicio (`/`, activo con segmento `null`), Biblioteca (`/biblioteca`, activo con `biblioteca` o `juegos`) y Salón, en escritorio y panel móvil. Cambiar a `/biblioteca` los enlaces de detalle, salón, 404 y la redirección de `auth-form.tsx`. Verificar: en `/biblioteca` y `/juegos/caida` el activo es Biblioteca.
4. Crear `lib/home.ts` con los tipos y constantes del Modelo de datos. Verificar: `npx tsc --noEmit` sin errores.
5. Crear `components/home/home-silhouettes.tsx`, `feature-icon.tsx` y `mini-card.tsx`. Reemplazar `app/page.tsx` por la landing con hero, features y rail de juegos. Verificar: `/` muestra el hero y 6 mini-cards; clic en una lleva a su detalle.
6. Añadir a `app/page.tsx` stats, actividad, precios y CTA final leyendo de `lib/home.ts`. Verificar: ticker de 7 filas y top de 5 filas con números en formato `es-ES`.
7. Crear `components/home/reveal.tsx` y envolver con él las secciones 2–7. Verificar: al hacer scroll cada sección aparece una vez; con JS deshabilitado no aplica (ver Riesgos).
8. Añadir prop `initialTab` a `AuthForm` y leer `searchParams.modo` en `app/acceso/page.tsx` (`export const instant = false`, como en SPEC 01). Verificar: `/acceso?modo=registro` muestra el campo "Correo electrónico".
9. Verificar: `npm run build` y `npm run lint` sin errores.

## Criterios de aceptación

- [x] `npm run build` termina sin errores ni warnings de Cache Components.
- [x] `npm run lint` termina sin errores.
- [x] La consola del navegador no muestra errores ni warnings de hidratación en `/`, `/biblioteca` y `/acceso?modo=registro`.
- [x] `/` muestra la landing con las siete secciones en el orden del Alcance.
- [x] El hero muestra 8 siluetas animadas y las tres líneas "EL ARCADE / CLÁSICO ESTÁ / DE VUELTA".
- [x] La sección `// 01` muestra 4 tarjetas y la de "JUEGOS CLÁSICOS" no menciona Arkanoid, Tetris ni Snake.
- [x] El primer stat muestra "8 JUEGOS".
- [x] El rail muestra exactamente BLOQUE BUSTER, CAÍDA, SERPENTINA, GLOTÓN, INVASORES y ROCAS, en ese orden.
- [x] Clic en una mini-card navega a `/juegos/<id>` de ese juego.
- [x] EXPLORAR JUEGOS, VER TODOS LOS JUEGOS e INSERTAR MONEDA navegan a `/biblioteca`.
- [x] CREAR CUENTA y EMPEZAR GRATIS navegan a `/acceso?modo=registro` y la pestaña CREAR CUENTA aparece activa.
- [x] `/acceso` sin parámetro abre en INICIAR SESIÓN.
- [x] VER SALÓN → navega a `/salon`.
- [x] El ticker muestra 7 filas y la primera es `NEONFOX ▸ Caída +184.220 hace 2 min`.
- [x] El top muestra 5 filas; la primera es `#01 NEONFOX 312.840` con barra al 100 %.
- [x] Las secciones 2–7 empiezan ocultas y aparecen al entrar en pantalla.
- [x] Con `prefers-reduced-motion: reduce` todas las secciones se ven sin animación.
- [x] `/biblioteca` funciona igual que la Biblioteca de SPEC 01 (búsqueda "ca" → CAÍDA y ROCAS; chip SHOOTER → INVASORES y ROCAS).
- [x] El nav muestra Inicio, Biblioteca y Salón de la Fama; no muestra "Acerca de".
- [x] Enlace activo: Inicio en `/`; Biblioteca en `/biblioteca` y `/juegos/*`; Salón en `/salon`.
- [x] VOLVER AL VAULT (detalle y 404) y VOLVER A LA BIBLIOTECA (salón) navegan a `/biblioteca`.
- [x] Enviar el formulario de acceso o JUGAR COMO INVITADO navega a `/biblioteca`.
- [x] Bajo 840 px el panel móvil lista Inicio, Biblioteca, Salón de la Fama e Iniciar Sesión.
- [x] Comparada lado a lado con `references/templates/home-about/arcade-vault-standalone.html`, la landing coincide en colores y disposición (salvo los textos adaptados).

## Decisiones

- **Sí:** landing en `/` y Biblioteca en `/biblioteca`. Igual que la plantilla: la landing es la entrada.
- **No:** landing en `/inicio`. La página de entrada seguiría siendo la Biblioteca.
- **Sí:** los "volver" de detalle, salón y 404, y la redirección del acceso van a `/biblioteca`. Conservan su intención original ("volver a la biblioteca").
- **No:** página Acerca de en esta spec. Tiene formulario y estados propios; va en su propia spec.
- **No:** enlace "Acerca de" en el nav. Evita un enlace a la 404 hasta que exista la página.
- **Sí:** portar solo los bloques HOME PAGE, ACTIVITY y PRICING al CSS existente. No se carga CSS que nada usa.
- **No:** reemplazar `arcade-vault.css` por el `styles.css` nuevo. Arrastra gamepad, temas y about sin uso.
- **No:** archivo `home.css` aparte. Un solo archivo de tema, como en SPEC 01.
- **Sí:** textos adaptados a nuestro catálogo ("Bloque Buster, Caída, Serpentina", "8 JUEGOS"). Sin marcas de terceros ni cifras falsas.
- **No:** copiar literal "Arkanoid, Tetris, Snake" y "12+".
- **Sí:** `<Reveal>` cliente con `IntersectionObserver`; el resto de la landing es componente de servidor. Mínimo JS en cliente.
- **No:** animación solo CSS con `animation-timeline: view()`. Soporte desigual entre navegadores.
- **No:** quitar la animación. Pierde fidelidad con la plantilla.
- **Sí:** respetar `prefers-reduced-motion`. Accesibilidad sin coste.
- **Sí:** datos mock en `lib/home.ts` tipado. Separado del JSX, como `lib/games.ts`; fácil de sustituir por datos reales.
- **Sí:** CTAs de cuenta a `/acceso?modo=registro` con pestaña preseleccionada vía prop `initialTab`. Enlazable y sin `useSearchParams` en cliente.
- **No:** `useSearchParams` dentro de `AuthForm`. Bajo Cache Components exige un `<Suspense>` adicional.
- **Sí:** nav "Inicio · Biblioteca · Salón de la Fama".
- **Sí:** mini-cards como `<Link>` en vez de `div` con `onClick`. Navegación nativa y accesible.

## Riesgos

| Riesgo                                                                                            | Mitigación                                                                                          |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Sin JS, las secciones `.reveal` quedan con `opacity: 0` y la landing se ve vacía                  | `<Reveal>` añade la clase `reveal` solo tras montar en cliente, o se usa `<noscript>` con override. |
| Los bloques CSS nuevos chocan con clases existentes (`.kicker`, `@keyframes float`, `bounce`)     | Revisar con `grep` antes del paso 1; renombrar con prefijo `home-` si hay colisión.                 |
| `.home-hero` usa `min-height: calc(100vh - 60px)` y en móvil la barra del navegador corta el hero | Aceptable; si molesta, usar `100svh`.                                                               |
| Leer `searchParams` en `/acceso` vuelve dinámica la ruta                                          | `export const instant = false`, mismo patrón que `/salon` en SPEC 01.                               |

## Lo que **no** entra en esta spec

- Página Acerca de y formulario de contacto.
- Gamepad, temas y estilos no usados por la landing.
- Datos reales o en vivo en ticker, top y stats.
- Autenticación real.

Cada uno, si llega, va en su propia spec.
