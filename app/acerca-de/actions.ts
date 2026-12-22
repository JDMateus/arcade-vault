'use server';

import { headers } from 'next/headers';
import { Resend } from 'resend';
import {
  CONTACT_LIMITS,
  type ContactFields,
  type ContactState,
} from '@/lib/contact';
import { rateLimit } from '@/lib/rate-limit';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const read = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

function isValid({ name, email, msg }: ContactFields): boolean {
  if (!name || !email || !msg) return false;
  if (name.length > CONTACT_LIMITS.name) return false;
  if (email.length > CONTACT_LIMITS.email) return false;
  if (msg.length > CONTACT_LIMITS.msg) return false;
  return EMAIL_RE.test(email);
}

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const fields: ContactFields = {
    name: read(formData, 'name'),
    email: read(formData, 'email'),
    msg: read(formData, 'msg'),
  };

  // Honeypot: un bot lo rellenó. Éxito falso, no se envía nada.
  if (read(formData, 'website')) {
    return { status: 'success', name: fields.name || 'jugador' };
  }

  if (!isValid(fields)) return { status: 'error', code: 'VALIDATION', fields };

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error(
      '[contacto] Faltan RESEND_API_KEY, CONTACT_TO_EMAIL o CONTACT_FROM_EMAIL',
    );
    return { status: 'error', code: 'CONFIG', fields };
  }

  const ip =
    (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  if (!rateLimit(ip)) return { status: 'error', code: 'RATE_LIMIT', fields };

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      replyTo: fields.email,
      subject: `[Arcade Vault] Mensaje de ${fields.name}`,
      text: `Nombre: ${fields.name}\nCorreo: ${fields.email}\n\n${fields.msg}`,
    });
    if (error) {
      console.error('[contacto] Resend devolvió error:', error);
      return { status: 'error', code: 'SEND_FAILED', fields };
    }
  } catch (err) {
    console.error('[contacto] Fallo al enviar con Resend:', err);
    return { status: 'error', code: 'SEND_FAILED', fields };
  }

  return { status: 'success', name: fields.name };
}
