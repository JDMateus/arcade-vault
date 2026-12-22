import Link from 'next/link';

export default function NotFound() {
  return (
    <section
      className="av-hero fade-in"
      style={{ paddingTop: 96, paddingBottom: 96 }}
    >
      <h1 className="flicker">404</h1>
      <div className="sub">
        ESTE NIVEL NO EXISTE <span className="blink">_</span>
      </div>
      <p
        style={{
          margin: '24px auto 32px',
          maxWidth: '48ch',
          color: 'var(--ink-dim)',
        }}
      >
        La página que buscas no está en el vault. Vuelve a la biblioteca y elige
        otro juego.
      </p>
      <Link href="/biblioteca" className="btn lg">
        VOLVER AL VAULT
      </Link>
    </section>
  );
}
