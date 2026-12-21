'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useState } from 'react';

export function Nav() {
  // Primer segmento de la URL: null en "/", "juegos", "salon", "acceso"…
  const segment = useSelectedLayoutSegment();
  const [open, setOpen] = useState(false);

  const section =
    segment === null ? 'inicio' : segment === 'juegos' ? 'biblioteca' : segment;
  const cls = (name: string) => (section === name ? 'active' : undefined);
  const close = () => setOpen(false);

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link href="/" className={cls('inicio')} onClick={close}>
            Inicio
          </Link>
          <Link
            href="/biblioteca"
            className={cls('biblioteca')}
            onClick={close}
          >
            Biblioteca
          </Link>
          <Link href="/salon" className={cls('salon')} onClick={close}>
            Salón de la Fama
          </Link>
          <Link href="/acerca-de" className={cls('acerca-de')} onClick={close}>
            Acerca de
          </Link>
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        <Link href="/acceso" className="btn auth-btn" onClick={close}>
          Iniciar Sesión
        </Link>
        <button
          type="button"
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Menú"
          aria-expanded={open}
        >
          ≡
        </button>
      </nav>

      <div
        className={'av-mobile-backdrop' + (open ? ' open' : '')}
        onClick={close}
      ></div>
      <aside
        className={'av-mobile-panel' + (open ? ' open' : '')}
        aria-hidden={!open}
        inert={!open}
      >
        <div
          className="pixel neon-cyan"
          style={{ fontSize: 11, marginBottom: 16 }}
        >
          MENÚ
        </div>
        <Link href="/" className={cls('inicio')} onClick={close}>
          Inicio
        </Link>
        <Link href="/biblioteca" className={cls('biblioteca')} onClick={close}>
          Biblioteca
        </Link>
        <Link href="/salon" className={cls('salon')} onClick={close}>
          Salón de la Fama
        </Link>
        <Link href="/acerca-de" className={cls('acerca-de')} onClick={close}>
          Acerca de
        </Link>
        <Link href="/acceso" className={cls('acceso')} onClick={close}>
          Iniciar Sesión
        </Link>
        <div style={{ flex: 1 }}></div>
        <div
          className="pixel"
          style={{
            fontSize: 9,
            color: 'var(--ink-faint)',
            letterSpacing: '0.16em',
          }}
        >
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
