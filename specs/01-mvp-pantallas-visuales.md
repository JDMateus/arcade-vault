# SPEC 01 — MVP visual de Arcade Vault

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-12-17
> **Objetivo:** Portar a Next.js App Router las cinco pantallas de `references/templates/` (Biblioteca, Detalle, Reproductor, Acceso y Salón de la Fama) como interfaz estática con datos mock, sin juegos ni autenticación reales.

## Por qué existe esta spec

Las plantillas de `references/templates/` son un prototipo SPA (React 18 por CDN + Babel, router por hash, estado en `localStorage`). El proyecto real es Next.js 16 con App Router y Cache Components. Esta spec fija cómo se traduce ese prototipo: rutas reales, componentes de servidor por defecto y cliente solo donde hay interacción, y sin la lógica simulada (login, puntuación, guardado) que la plantilla incluía.

## Alcance

**Dentro:**

- Layout global con fondo (`.av-bg`, `.av-noise`), `Nav` y footer de la plantilla.
- `Nav` con logo, enlaces Biblioteca / Salón de la Fama con estado activo por ruta, contador estático `CRÉDITOS · 03`, botón "Iniciar Sesión" y menú móvil (hamburguesa + panel lateral).
- Pantalla **Biblioteca** en `/`: hero, buscador por nombre, chips de categoría, grid de tarjetas con efecto tilt y estado "NO HAY RESULTADOS".
- Pantalla **Detalle** en `/juegos/[id]`: portada CSS, tags, descripción, stat-strip, botones "JUGAR AHORA" y "VOLVER AL VAULT", leaderboard de 10 filas.
- Pantalla **Reproductor** en `/juegos/[id]/jugar`: HUD estático, CRT con arena decorativa CSS y barra inferior.
- Pantalla **Acceso** en `/acceso`: pestañas Iniciar sesión / Crear cuenta, formulario, invitado, botones sociales decorativos.
- Pantalla **Salón de la Fama** en `/salon`: pestañas por juego vía `?juego=`, podio top 3 y tabla de 12 filas.
- Página 404 temática en `app/not-found.tsx`.
- Datos mock tipados (juegos, categorías, generador de puntuaciones) portados de `data.jsx`.

**Fuera de alcance (para specs futuras):**

- Cualquier juego jugable o lógica de juego.
- Autenticación real o simulada: no se guarda usuario, el nav siempre muestra "Iniciar Sesión".
- Simulación de puntuación, temporizadores, overlay de pausa y modal "Fin del juego".
- Persistencia de puntuaciones (`av_scores`) y fila "TU MEJOR MARCA" del Salón.
- Backend, base de datos o API.
- Migración de los estilos a utilidades Tailwind.
- Funcionalidad de los botones sociales (Google / GitHub).

## Modelo de datos

Todo es mock estático en memoria, portado de `references/templates/data.jsx`.

```ts
// lib/games.ts
export type Category = 'ARCADE' | 'PUZZLE' | 'SHOOTER' | 'VERSUS';
export type GameColor = 'cyan' | 'magenta' | 'yellow' | 'green';

export interface Game {
  id: string; // slug usado en /juegos/[id]
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string; // clase CSS: "cover-bricks", "cover-tetro", …
  color: GameColor;
  best: number;
  plays: string; // "12.4K"
}

export const GAMES: Game[]; // los 8 juegos de data.jsx, mismo orden
export const CATS: readonly ['TODOS', ...Category[]];
export function getGame(id: string): Game | undefined;
```

```ts
// lib/scores.ts
export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string;
} // date "DD/MM/2026"

export function seededScores(seed: number, count?: number): ScoreRow[]; // algoritmo idéntico a data.jsx
```

Semillas (idénticas a la plantilla para reproducir los mismos datos):

- Detalle: `seededScores(id.length * 17 + 3, 10)`.
- Salón: `seededScores(id.length * 23 + 7, 12)`.

Convenciones:

- Números formateados con `toLocaleString("es-ES")`.
- Todo el texto visible en español, copiado literal de las plantillas.

## Rutas y archivos

| Ruta                 | Archivo                          | Pantalla         |
| -------------------- | -------------------------------- | ---------------- |
| `/`                  | `app/page.tsx`                   | Biblioteca       |
| `/juegos/[id]`       | `app/juegos/[id]/page.tsx`       | Detalle          |
| `/juegos/[id]/jugar` | `app/juegos/[id]/jugar/page.tsx` | Reproductor      |
| `/acceso`            | `app/acceso/page.tsx`            | Acceso           |
| `/salon`             | `app/salon/page.tsx`             | Salón de la Fama |
| (cualquier otra)     | `app/not-found.tsx`              | 404              |

Componentes en `components/`:

- `nav.tsx` — cliente (`usePathname`, estado del panel móvil).
- `footer.tsx` — servidor.
- `game-card.tsx` — cliente (tilt con `onMouseMove`).
- `library.tsx` — cliente (estado de búsqueda y categoría).
- `leaderboard.tsx` — servidor.
- `auth-form.tsx` — cliente (pestañas y redirección).
- `hall-tabs.tsx` — servidor o cliente según lo que exija `searchParams` bajo Cache Components; usa `<Link href="/salon?juego=…">`.

Estilos: se reutilizan las clases de `app/styles/arcade-vault.css` (port ya existente de `styles.css`). Los `style={{…}}` inline de las plantillas se mantienen o se pasan a utilidades Tailwind equivalentes.

## Plan de implementación

1. Crear `lib/games.ts` y `lib/scores.ts` con tipos y datos portados de `data.jsx`. Verificar: `npx tsc --noEmit` sin errores.
2. Crear `components/nav.tsx` y `components/footer.tsx`. Actualizar `app/layout.tsx` para renderizar `Nav`, `<main className="av-main">{children}</main>` y footer. Verificar: `npm run dev`, el nav se ve en `/` y el menú móvil abre/cierra bajo 840 px.
3. Reemplazar `app/page.tsx` por la Biblioteca usando `components/library.tsx` y `components/game-card.tsx`. Cada tarjeta y su botón JUGAR enlazan a `/juegos/[id]`. Verificar: buscar "ca" deja CAÍDA y ROCAS; chip SHOOTER deja 2 juegos.
4. Crear `app/juegos/[id]/page.tsx` y `components/leaderboard.tsx` con `generateStaticParams` sobre `GAMES` y `notFound()` si `getGame` devuelve `undefined`. Verificar: `/juegos/caida` muestra detalle y 10 filas.
5. Crear `app/not-found.tsx` temático con botón a `/`. Verificar: `/juegos/xyz` y `/nada` muestran la 404 temática.
6. Crear `app/juegos/[id]/jugar/page.tsx` con HUD estático (Jugador `INVITADO`, Puntuación `0`, Vidas `♥ ♥ ♥`, Nivel `01`), CRT y arena decorativa. PAUSA y FIN deshabilitados; SALIR enlaza a `/juegos/[id]`. Verificar: no hay temporizadores ni modal.
7. Crear `app/acceso/page.tsx` con `components/auth-form.tsx`. Las pestañas alternan el campo de correo; enviar el formulario y "JUGAR COMO INVITADO" redirigen a `/` sin guardar nada. Verificar: tras enviar, `localStorage` sigue vacío.
8. Crear `app/salon/page.tsx`: lee `searchParams.juego`, cae al primer juego si falta o es inválido, renderiza pestañas, podio y tabla. Envolver lo dinámico en `<Suspense>` si Cache Components lo exige. Verificar: `/salon?juego=rocas` marca la pestaña ROCAS activa.
9. Limpiar restos del scaffold: borrar `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` si ningún archivo los referencia. Verificar: `npm run build` y `npm run lint` sin errores.

## Criterios de aceptación

- [x] `npm run build` termina sin errores ni warnings de Cache Components.
- [x] `npm run lint` termina sin errores.
- [x] La consola del navegador no muestra errores ni warnings de hidratación en ninguna de las cinco rutas.
- [x] `/` muestra 8 tarjetas en el mismo orden que `data.jsx`.
- [x] Escribir "ca" en el buscador deja únicamente las tarjetas CAÍDA y ROCAS (filtro "contiene", como la plantilla).
- [x] El chip SHOOTER muestra exactamente INVASORES y ROCAS.
- [x] Una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [x] Clic en una tarjeta navega a `/juegos/<id>` de ese juego.
- [x] `/juegos/caida` muestra título, descripción larga, stat-strip y 10 filas de leaderboard.
- [x] "JUGAR AHORA" navega a `/juegos/<id>/jugar`; "VOLVER AL VAULT" navega a `/`.
- [x] El reproductor muestra HUD con valores fijos y la puntuación no cambia tras 5 segundos.
- [x] PAUSA y FIN no producen ningún cambio visual; SALIR navega a `/juegos/<id>`.
- [x] En `/acceso`, la pestaña CREAR CUENTA muestra el campo "Correo electrónico" e INICIAR SESIÓN lo oculta.
- [x] Enviar el formulario o pulsar "JUGAR COMO INVITADO" navega a `/` y no escribe nada en `localStorage`.
- [x] El nav muestra siempre "Iniciar Sesión" y enlaza a `/acceso`.
- [x] `/salon` sin parámetro selecciona BLOQUE BUSTER; `/salon?juego=rocas` selecciona ROCAS.
- [x] El podio muestra los puestos 1–3 y la tabla 12 filas para el juego seleccionado.
- [x] El enlace activo del nav es "Biblioteca" en `/`, `/juegos/*` y "Salón de la Fama" en `/salon`.
- [x] `/juegos/no-existe` y `/juegos/no-existe/jugar` muestran la 404 temática.
- [x] Bajo 840 px de ancho, los enlaces del nav se ocultan y la hamburguesa abre el panel móvil.
- [x] Comparadas lado a lado con `references/templates/Arcade Vault.html`, las cinco pantallas coinciden en textos, colores y disposición.

## Decisiones

- **Sí:** rutas del App Router (`/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/acceso`, `/salon`). URLs reales y navegación nativa con `<Link>`.
- **No:** SPA con router por hash como `app.jsx`. Ignora el App Router y rompe el enlazado directo.
- **Sí:** reutilizar las clases de `app/styles/arcade-vault.css`. Máxima fidelidad al diseño con el menor trabajo.
- **No:** reescribir los estilos en Tailwind. Mucho esfuerzo y riesgo de desviarse del diseño.
- **Sí:** acceso solo visual que redirige a `/`. El MVP es la parte visual; la autenticación va en otra spec.
- **No:** mock de usuario en `localStorage` (`av_user`). Introduce estado que una spec de auth tendría que deshacer.
- **Sí:** reproductor estático sin temporizador ni modal. No hay juego, así que simular puntuación no aporta.
- **No:** simulación de puntuación, overlay de pausa y modal "Fin del juego". Se diseñarán junto con el primer juego real.
- **Sí:** PAUSA y FIN deshabilitados, solo SALIR navega. Evita botones que parecen funcionar y no lo hacen.
- **Sí:** juego seleccionado del Salón en `?juego=`. Enlazable y renderizable en servidor.
- **No:** `useState` para las pestañas del Salón. La URL no reflejaría la selección.
- **Sí:** búsqueda y categoría de la Biblioteca en estado de cliente, como la plantilla. El filtrado es instantáneo sobre 8 elementos.
- **Sí:** `notFound()` con `app/not-found.tsx` temático y `generateStaticParams` para los 8 juegos.
- **Sí:** semillas de `seededScores` idénticas a la plantilla. Permite comparar pantallas lado a lado.
- **Sí:** fuentes vía `next/font` (ya configurado en `app/layout.tsx`) en lugar del `<link>` a Google Fonts de la plantilla.
- **Sí:** enlace activo del nav con `useSelectedLayoutSegment()` (primer segmento de la URL). Directo y no necesita `<Suspense>`.
- **No:** `a:active` en CSS. Es el estado de "pulsado", no la página actual.
- **Sí:** `export const instant = false` en `/juegos/[id]`, `/juegos/[id]/jugar` y `/salon`, leyendo `params`/`searchParams` directamente. Menos código y más legible.
- **No:** `<Suspense>` y carcasas de carga para datos mock síncronos. No aportan nada en este MVP.

## Riesgos

| Riesgo                                                                                      | Mitigación                                                                                                   |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `searchParams` en `/salon` es dato dinámico y Cache Components exige un límite `<Suspense>` | Leer la doc en `node_modules/next/dist/docs/` antes del paso 8 y envolver la parte dinámica en `<Suspense>`. |
| Desajuste de hidratación por `toLocaleString("es-ES")` entre servidor y cliente             | Formatear en componentes de servidor o fijar el locale explícito en ambos lados.                             |
| Animaciones CSS de la plantilla (`fade-in`, `rise`) no se reinician al cambiar de ruta      | Aceptable para el MVP; si molesta, usar `key` por ruta en el contenedor.                                     |
| Clases de `arcade-vault.css` sobreescritas por utilidades Tailwind                          | El CSS vive en la capa `components`; usar utilidades solo donde se quiera sobreescribir.                     |

## Lo que **no** entra en esta spec

- Juegos jugables.
- Autenticación (real o mock) y estado de usuario.
- Simulación de partida, pausa y modal de fin de juego.
- Guardado y lectura de puntuaciones.
- Backend o API.
- Botones sociales funcionales.

Cada uno, si llega, va en su propia spec.
