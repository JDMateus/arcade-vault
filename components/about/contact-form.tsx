'use client';

import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
} from 'react';
import { sendContactMessage } from '@/app/acerca-de/actions';
import {
  CONTACT_ERROR_LINES,
  CONTACT_LIMITS,
  type ContactFields,
  type ContactState,
} from '@/lib/contact';

const EMPTY: ContactFields = { name: '', email: '', msg: '' };
const INITIAL: ContactState = { status: 'idle' };

export function ContactForm() {
  const [state, formAction, pending] = useActionState(
    sendContactMessage,
    INITIAL,
  );
  const [form, setForm] = useState<ContactFields>(EMPTY);
  const [shake, setShake] = useState(false);
  // Resultado que el usuario ya cerró (REINTENTAR / ENVIAR OTRO): vuelve el formulario.
  const [dismissed, setDismissed] = useState<ContactState>(INITIAL);

  const result = state !== dismissed && !pending ? state : INITIAL;

  const onSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    if (!form.name.trim() || !form.email.trim() || !form.msg.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  const reset = (fields: ContactFields) => {
    setForm(fields);
    setDismissed(state);
  };

  return (
    <form
      className={'contact-form' + (shake ? ' shake' : '')}
      onSubmit={onSubmit}
      noValidate
    >
      {result.status === 'idle' && (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              value={form.name}
              maxLength={CONTACT_LIMITS.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="px_kai"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={form.email}
              maxLength={CONTACT_LIMITS.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea
              id="contact-msg"
              name="msg"
              rows={5}
              value={form.msg}
              maxLength={CONTACT_LIMITS.msg}
              onChange={(e) => setForm({ ...form, msg: e.target.value })}
              placeholder="Cuéntanos qué tienes en mente…"
            ></textarea>
          </div>
          {/* Honeypot: invisible para personas; si llega relleno, es un bot. */}
          <div className="contact-hp" aria-hidden="true">
            <label htmlFor="contact-website">WEBSITE</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
          <button
            className="btn xl press"
            type="submit"
            disabled={pending}
            style={{ width: '100%' }}
          >
            {pending ? '▶ TRANSMITIENDO…' : '▶  ENVIAR MENSAJE'}
          </button>
        </>
      )}

      {result.status === 'success' && (
        <div className="terminal-success" role="status">
          <TermBar />
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{' '}
              {result.name.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button
                className="btn ghost"
                type="button"
                onClick={() => reset(EMPTY)}
              >
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}

      {result.status === 'error' && (
        <div className="terminal-success terminal-error" role="alert">
          <TermBar />
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line err">
              [ERR] Transmisión abortada ({result.code}).
            </div>
            <div className="line err final">
              &gt; [ERR] {CONTACT_ERROR_LINES[result.code]}
              <span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button
                className="btn magenta"
                type="button"
                onClick={() => reset(result.fields)}
              >
                REINTENTAR
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

function TermBar() {
  return (
    <div className="term-bar">
      <span className="dot r"></span>
      <span className="dot y"></span>
      <span className="dot g"></span>
      <span className="term-title">VAULT-OS // TERMINAL</span>
    </div>
  );
}
