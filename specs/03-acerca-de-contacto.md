# SPEC 03 — Página Acerca de y formulario de contacto con Resend

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-21
> **Objetivo:** Portar a `/acerca-de` la página de `references/templates/home-about/about.jsx` y hacer que su formulario de contacto envíe un correo real al equipo mediante Resend desde una Server Action.

## Por qué existe esta spec

SPEC 02 dejó fuera la página Acerca de. A diferencia de las pantallas anteriores (solo visuales), esta trae la primera integración real con un servicio externo: el formulario de contacto envía correo vía Resend. Eso obliga a fijar dónde vive la API key, cómo se valida en servidor, cómo se frena el spam y qué ve el usuario cuando algo falla, estado que la plantilla no contempla.

## Alcance

**Dentro:**

- Página **Acerca de** en `/acerca-de`, visualmente idéntica a `about.jsx`, en el mismo orden:
  1. Hero: kicker "▸ ACERCA DE", título "ACERCA DE ARCADE VAULT", párrafo de misión, fila de 3 highlights con icono pixel (HEART magenta, BROWSER cyan, PLANT green).
  2. Divisor animado (`.about-divider`) con 24 píxeles parpadeando, con `.reveal`.
  3. Sección contacto (con `.reveal`): intro (kicker "▸ CONTACTO", título "CONTÁCTANOS", subtítulo, 3 tips con LED) y formulario NOMBRE / CORREO ELECTRÓNICO / MENSAJE con botón "▶ ENVIAR MENSAJE".
- Estado **éxito**: terminal VAULT-OS de la plantilla con el nombre en mayúsculas y botón "ENVIAR OTRO MENSAJE" que limpia el formulario.
- Estado **error** (nuevo): misma terminal con líneas `[ERR]` en magenta y botón "REINTENTAR" que vuelve al formulario conservando lo escrito.
- Estado **enviando**: botón deshabilitado con texto "▶ TRANSMITIENDO…".
- Validación vacía en cliente con animación `shake` (como la plantilla), sin llamar al servidor.
- Server Action `sendContactMessage` que:
  - valida en servidor: campos obligatorios, formato de email, longitudes máximas;
  - descarta en silencio si el honeypot viene relleno (responde éxito, no envía);
  - aplica rate limit por IP en memoria (3 envíos / 10 min);
  - envía un correo de **texto plano** solo al equipo con Resend, `replyTo` = correo del usuario.
- Variables de entorno `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` en `.env.local` y documentadas en `.env.example`.
- Dependencia `resend`.
- Enlace **Acerca de** en el nav (escritorio y panel móvil) con estado activo.
- Port a `app/styles/arcade-vault.css` del bloque `/* ===== ABOUT PAGE ===== */` de `home-about/styles.css` (líneas ~1071–1146) más las reglas nuevas del estado de error.

**Fuera de alcance (para specs futuras):**

- Correo de confirmación (acuse) al usuario.
- Plantilla HTML / React Email para el correo.
- Rate limit distribuido (Upstash Redis u otro almacenamiento compartido).
- Zod u otra librería de validación.
- CAPTCHA / Turnstile.
- Guardar mensajes en base de datos o panel de administración.
- Enlace a Acerca de en el footer.
- Estilos de GAMEPAD, temas y score floaters de la plantilla.

## Modelo de datos

```ts
// lib/contact.ts (compartido cliente/servidor, sin secretos)
export const CONTACT_LIMITS = {
  name: 80,
  email: 254,
  msg: 2000,
} as const;

export interface ContactFields {
  name: string;
  email: string;
  msg: string;
}

export type ContactErrorCode =
  | 'VALIDATION' // falta un campo, email inválido o longitud excedida
  | 'RATE_LIMIT' // superó 3 envíos / 10 min
  | 'SEND_FAILED' // Resend devolvió error o lanzó excepción
  | 'CONFIG'; // falta alguna variable de entorno

export type ContactState =
  | { status: 'idle' }
  | { status: 'success'; name: string }
  | { status: 'error'; code: ContactErrorCode; fields: ContactFields };
```

```ts
// app/acerca-de/actions.ts
'use server';
export async function sendContactMessage(
  prev: ContactState,
  formData: FormData, // name, email, msg, website (honeypot)
): Promise<ContactState>;
```

```ts
// lib/rate-limit.ts (solo servidor)
// Ventana fija en memoria por proceso.
const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(
  key: string,
  max = 3,
  windowMs = 10 * 60_000,
): boolean; // true = permitido
```

Correo enviado al equipo:

```
from:    CONTACT_FROM_EMAIL
to:      CONTACT_TO_EMAIL
replyTo: <email del usuario>
subject: [Arcade Vault] Mensaje de {name}
text:    Nombre: {name}\nCorreo: {email}\n\n{msg}
```

Líneas de la terminal de error por código:

| Código        | Línea final `[ERR]`                                     |
| ------------- | ------------------------------------------------------- |
| `VALIDATION`  | DATOS INVÁLIDOS. REVISA NOMBRE, CORREO Y MENSAJE.       |
| `RATE_LIMIT`  | DEMASIADOS MENSAJES. INTÉNTALO EN UNOS MINUTOS.         |
| `SEND_FAILED` | NO SE PUDO TRANSMITIR EL MENSAJE. INTÉNTALO DE NUEVO.   |
| `CONFIG`      | SERVIDOR DE CORREO NO CONFIGURADO. INTÉNTALO MÁS TARDE. |

Convenciones:

- IP del cliente: primer valor de `x-forwarded-for` vía `headers()`; si falta, `"unknown"`.
- Honeypot: input `name="website"`, oculto con CSS, `tabIndex={-1}`, `autoComplete="off"`, `aria-hidden`.
- Los textos de la página se copian literalmente de `about.jsx`.

## Plan de implementación

1. **Ruta y nav.** Crear `app/acerca-de/page.tsx` con el hero (kicker, título, misión) y añadir el enlace "Acerca de" en `components/nav.tsx` (escritorio y móvil). Prueba: `/acerca-de` carga y el enlace queda activo.
2. **CSS.** Portar a `app/styles/arcade-vault.css` el bloque ABOUT PAGE de la plantilla (incluye `.contact-form textarea`, `@keyframes shake`, `pxblink`, `.terminal-success`, `.term-*`). Antes, `grep` para evitar colisiones (`.kicker`, `.highlight`, `blink`); prefijar si hay choque.
3. **Highlights y divisor.** Crear `components/about/highlight-icon.tsx` (SVG HEART/BROWSER/PLANT) y renderizar la fila de highlights y el divisor envuelto en `<Reveal>` de SPEC 02.
4. **Formulario visual.** Crear `components/about/contact-section.tsx` (intro + tips) y `components/about/contact-form.tsx` (cliente) con los 3 campos, honeypot, validación vacía + `shake`, y las terminales de éxito y error renderizadas desde un `ContactState` local. Sin servidor aún: el submit simula éxito.
5. **Tipos y límites.** Crear `lib/contact.ts` con `CONTACT_LIMITS`, `ContactFields`, `ContactState`, y aplicar `maxLength` en los inputs.
6. **Rate limit.** Crear `lib/rate-limit.ts` con `rateLimit()` en memoria.
7. **Resend y entorno.** `npm install resend`; crear `.env.example` con las 3 variables (sin valores reales); confirmar que `.env*.local` está en `.gitignore`.
8. **Server Action.** Crear `app/acerca-de/actions.ts` con `sendContactMessage`: honeypot → validación → config → rate limit → `resend.emails.send` → `ContactState`. Errores de Resend se registran con `console.error` sin exponer detalles al cliente.
9. **Conectar.** En `contact-form.tsx` usar `useActionState(sendContactMessage, { status: 'idle' })` y `pending` para el estado "TRANSMITIENDO…"; "REINTENTAR" vuelve al formulario con `fields`; "ENVIAR OTRO MENSAJE" lo limpia.

## Criterios de aceptación

- [ ] `/acerca-de` muestra hero, 3 highlights, divisor y sección de contacto con los textos de `about.jsx`.
- [ ] El nav (escritorio y móvil) muestra "Acerca de" y queda con clase `active` en `/acerca-de`.
- [ ] Enviar con algún campo vacío dispara `shake` y no ejecuta la Server Action (ninguna petición en Network).
- [ ] Con datos válidos y variables configuradas, llega un correo de texto plano a `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de {nombre}` y `Reply-To` igual al correo introducido.
- [ ] Tras un envío exitoso se ve la terminal con "GRACIAS, {NOMBRE EN MAYÚSCULAS}." y "ENVIAR OTRO MENSAJE" deja el formulario vacío.
- [ ] Mientras envía, el botón está deshabilitado y dice "▶ TRANSMITIENDO…".
- [ ] El 4.º envío desde la misma IP en menos de 10 min muestra la terminal de error `RATE_LIMIT` y no envía correo.
- [ ] Un envío con el campo `website` relleno muestra éxito y no envía correo.
- [ ] Un email inválido o un mensaje de más de 2000 caracteres enviado saltándose el cliente devuelve error `VALIDATION`.
- [ ] Con `RESEND_API_KEY` ausente se muestra error `CONFIG` y la página no se rompe.
- [ ] Con una API key inválida se muestra error `SEND_FAILED`; "REINTENTAR" conserva nombre, correo y mensaje.
- [ ] `RESEND_API_KEY` no aparece en ningún bundle de cliente (`grep` en `.next/static`).
- [ ] `.env.example` existe con las 3 variables y `.env.local` no está versionado.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** ruta `/acerca-de`. Consistente con `/biblioteca`, `/salon`, `/acceso`.
- **No:** `/about`. Rompe la convención en español.
- **Sí:** Server Action con `useActionState`. La API key queda en servidor y no hay endpoint público extra.
- **No:** Route Handler `POST /api/contacto`. Más código y una superficie pública adicional sin beneficio.
- **Sí:** solo correo al equipo con `replyTo` del usuario. Responder es un clic.
- **No:** acuse al usuario. Duplica envíos y abre la puerta a usar el formulario para enviar correos a terceros.
- **Sí:** texto plano. Cero dependencias más allá de `resend`.
- **No:** React Email. Sobra para un correo interno.
- **Sí:** validación en servidor manual, honeypot y rate limit.
- **No:** Zod. Tres campos no justifican una dependencia.
- **Sí:** rate limit en memoria (3 / 10 min por IP). Sin servicios externos.
- **No:** Upstash Redis. Se reconsidera en otra spec si hay abuso real.
- **Sí:** honeypot responde éxito falso. No da pistas al bot.
- **Sí:** terminal de error con `[ERR]` y "REINTENTAR". Mantiene la estética VAULT-OS de la plantilla.
- **No:** mensaje de error bajo el botón. Menos coherente con el estado de éxito.
- **Sí:** estado "TRANSMITIENDO…" en el botón. La plantilla no lo tiene, pero el envío real tarda y evita dobles clics.

## Riesgos

| Riesgo                                                                                      | Mitigación                                                                                             |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| El rate limit en memoria no se comparte entre instancias serverless y se pierde al redeploy | Aceptado: es protección básica. El honeypot cubre bots simples. Redis queda para otra spec.            |
| `x-forwarded-for` puede falsificarse o faltar en local                                      | Fallback `"unknown"` (todos comparten cubo en local). En producción se confía en el proxy del hosting. |
| Resend exige dominio verificado para `from`; sin él solo envía al correo de la cuenta       | Usar `onboarding@resend.dev` en desarrollo y documentarlo en `.env.example`.                           |
| Leer `headers()` vuelve dinámica la acción                                                  | Solo afecta a la Server Action, no al render de la página, que sigue estática.                         |
| Colisión de clases CSS nuevas con las existentes (`.highlight`, `.kicker`, `blink`)         | `grep` antes del paso 2; prefijar con `about-` si choca.                                               |
| Sin JS, las secciones `.reveal` quedan invisibles                                           | Se reutiliza `<Reveal>` de SPEC 02; mismo comportamiento y limitación que la landing.                  |

## Lo que **no** entra en esta spec

- Acuse de recibo al usuario.
- Correo HTML / React Email.
- Rate limit distribuido, CAPTCHA o Turnstile.
- Zod.
- Persistencia de mensajes o panel de administración.
- Enlace en el footer.

Cada uno, si llega, va en su propia spec.
