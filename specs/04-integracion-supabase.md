# SPEC 04 — Integración base de Supabase con Next.js

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 03
> **Fecha:** 2026-12-22
> **Objetivo:** Conectar la app de Next.js con el proyecto de Supabase mediante clientes de navegador y servidor, y comprobar la conexión con un endpoint `/api/salud`.

## Por qué existe esta spec

Autenticación, catálogo y puntuaciones necesitarán Supabase, pero cada una tiene decisiones propias. Esta spec fija solo la base común: qué paquetes se usan, dónde viven los clientes, qué variables hacen falta y qué ocurre cuando algo falla. El proyecto de Supabase está vacío y sigue vacío al terminar.

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local`, documentadas en `.env.example`.
- `lib/supabase/env.ts`: lectura de las dos variables y error tipado si falta alguna.
- `lib/supabase/client.ts`: cliente para Client Components.
- `lib/supabase/server.ts`: cliente para Server Components, Server Actions y Route Handlers, con las cookies de la petición.
- `GET /api/salud`: comprueba desde el servidor la conexión con Supabase y responde en JSON.

**Fuera de alcance (para specs futuras):**

- Autenticación: registro, login, logout, OAuth y cambios en `/acceso` o en el nav.
- `proxy.ts` para refrescar la sesión (irá en la spec de autenticación).
- Tablas, migraciones, políticas RLS y tipos generados de la base de datos.
- Estrategia de migraciones (CLI, stack local o MCP).
- Mover `lib/games.ts` o `lib/scores.ts` a Supabase.
- Cliente admin con clave secreta.
- Realtime, Storage y Edge Functions.
- Interfaz para errores de Supabase: ninguna página lo usa todavía.

## Modelo de datos

No se crea ninguna estructura en la base de datos. Solo aparecen estos tipos y firmas:

```ts
// lib/supabase/env.ts
export class SupabaseConfigError extends Error {}

// Lanza SupabaseConfigError si falta alguna variable o está vacía.
export function getSupabaseEnv(): { url: string; publishableKey: string };
```

```ts
// lib/supabase/client.ts → createBrowserClient de @supabase/ssr
export function createClient(): SupabaseClient;

// lib/supabase/server.ts → createServerClient de @supabase/ssr
export async function createClient(): Promise<SupabaseClient>;
```

```ts
// app/api/salud/route.ts
type HealthResponse =
  | { status: 'ok' }
  | { status: 'error'; code: 'CONFIG' | 'UNREACHABLE' };
```

Respuestas de `GET /api/salud`:

| Situación                                               | HTTP | Cuerpo                                        |
| ------------------------------------------------------- | ---- | --------------------------------------------- |
| Supabase Auth responde 2xx                              | 200  | `{ "status": "ok" }`                          |
| Falta una variable, o Supabase responde 401 o 403       | 503  | `{ "status": "error", "code": "CONFIG" }`      |
| Fallo de red, timeout de 5 s o cualquier otra respuesta | 503  | `{ "status": "error", "code": "UNREACHABLE" }` |

Convenciones:

- La comprobación es un `fetch` a `{url}/auth/v1/health` con la cabecera `apikey`. No necesita tablas.
- Las variables se leen con su nombre literal (`process.env.NEXT_PUBLIC_SUPABASE_URL`). Next.js no sustituye accesos dinámicos en el bundle del navegador.
- Las variables se validan al llamar a `getSupabaseEnv()`, nunca al importar el módulo.
- El cliente de servidor se crea en cada petición y no se guarda en una variable global.
- El detalle de los errores se registra con `console.error` en el servidor, sin claves, y no se envía en la respuesta.

## Plan de implementación

1. **Dependencias.** Ejecutar `npm install @supabase/supabase-js @supabase/ssr`. Prueba: `npm run build` termina sin errores.
2. **Entorno.** Añadir las dos variables a `.env.example`, con un comentario que indique de dónde se obtienen, y rellenarlas en `.env.local` sin tocar las existentes.
3. **Lectura de variables.** Crear `lib/supabase/env.ts` con `SupabaseConfigError` y `getSupabaseEnv()`.
4. **Cliente de navegador.** Crear `lib/supabase/client.ts` con `createBrowserClient`.
5. **Cliente de servidor.** Leer antes la guía de `cookies()` en `node_modules/next/dist/docs/`. Crear `lib/supabase/server.ts` con `createServerClient` y los métodos `getAll` y `setAll`. `setAll` ignora el error al escribir cookies desde un Server Component, como en la guía oficial de Supabase.
6. **Endpoint.** Leer antes la guía de Route Handlers con Cache Components. Crear `app/api/salud/route.ts`: esperar `connection()` fuera de cualquier `try/catch`, leer las variables, hacer la comprobación y responder según la tabla. Prueba: `curl -i localhost:3000/api/salud` devuelve 200.

## Criterios de aceptación

- [x] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr`.
- [x] Con las variables correctas, `GET /api/salud` devuelve 200 y `{ "status": "ok" }`.
- [x] Sin `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, devuelve 503 con código `CONFIG`.
- [x] Con una clave publicable inválida, devuelve 503 con código `CONFIG`.
- [x] Con una URL que apunta a un host inexistente, devuelve 503 con código `UNREACHABLE`.
- [x] La respuesta de `/api/salud` nunca contiene la URL, la clave ni el mensaje de error original.
- [x] Tras `npm run build` y `npm run start`, cambiar de red disponible a sin red cambia la respuesta de `/api/salud` sin recompilar.
- [x] Sin las variables de Supabase, `npm run build` termina y `/`, `/biblioteca`, `/salon`, `/acceso` y `/acerca-de` cargan con normalidad.
- [x] `createClient()` de `lib/supabase/client.ts`, llamado temporalmente desde un Client Component, no lanza errores en la consola del navegador. La llamada se retira después.
- [x] `createClient()` de `lib/supabase/server.ts`, llamado temporalmente desde un Route Handler, no lanza errores. La llamada se retira después.
- [x] `.env.example` documenta las dos variables sin valores reales y `.env.local` no está versionado.
- [x] `SUPABASE_DB_PASSWORD` no se lee en ningún archivo de `app/`, `components/` ni `lib/`.
- [x] El proyecto de Supabase sigue sin tablas en `public` y sin migraciones.
- [x] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** solo la conexión base. Autenticación, catálogo y puntuaciones van en specs propias.
- **Sí:** `@supabase/ssr` desde el principio. Es el paquete oficial para sesiones con cookies y evita rehacer los clientes en la spec de autenticación.
- **Sí:** clientes de navegador y servidor separados. Cada uno gestiona las cookies de forma distinta.
- **No:** cliente admin con clave secreta. Salta RLS y hoy nada lo necesita.
- **Sí:** clave publicable (`sb_publishable_…`). Es la que usa la guía oficial actual.
- **No:** clave `anon` heredada.
- **No:** `proxy.ts`. Sin sesiones se ejecutaría en cada petición sin beneficio.
- **No:** definir la estrategia de migraciones. No hay esquema todavía, y se decide en la primera spec que cree tablas.
- **Sí:** `/api/salud` permanente. Sirve para verificar ahora y para monitorizar después.
- **No:** página temporal de prueba. Es código que habría que borrar.
- **Sí:** error solo donde se usa Supabase, igual que `CONFIG` en SPEC 03.
- **No:** fallar al arrancar si faltan variables. Bloquearía páginas que no usan Supabase.
- **No:** volver a los datos mock cuando Supabase falla. Ocultaría errores reales.
- **Sí:** un 401 o 403 cuenta como `CONFIG`. La causa es la clave, no la red.
- **Sí:** `fetch` directo al endpoint de Auth. Sin tablas ni sesión, los métodos del cliente no garantizan una petición de red.

## Riesgos

| Riesgo                                                                             | Mitigación                                                                                                        |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Next.js prerenderiza el endpoint y congela su resultado en el build                | `await connection()` al inicio, fuera de `try/catch`. Hay un criterio que lo comprueba.                           |
| Las variables `NEXT_PUBLIC_*` se fijan al compilar                                 | Definirlas antes de `npm run build`. Al probar su ausencia o un valor distinto, reiniciar `dev` o recompilar.     |
| La clave publicable es visible en el navegador                                     | Es su diseño. Las specs que creen tablas deben activar RLS en todas.                                              |
| `/api/salud` es público y cada llamada genera una petición a Supabase              | Aceptado: solo revela un estado y tiene timeout de 5 s. Si hay abuso, se limita en otra spec.                     |
| `SUPABASE_DB_PASSWORD` ya existe en `.env.local`                                   | No se usa ni recibe el prefijo `NEXT_PUBLIC_`.                                                                    |
| `/api/salud` comprueba Auth, no la base de datos                                   | Aceptado mientras no haya tablas. La primera spec con datos puede ampliar la comprobación.                       |

## Lo que **no** entra en esta spec

- Autenticación, sesiones y `proxy.ts`.
- Tablas, migraciones, RLS y tipos generados.
- Catálogo o puntuaciones en Supabase.
- Cliente admin con clave secreta.
- Realtime, Storage y Edge Functions.

Cada uno, si llega, va en su propia spec.
