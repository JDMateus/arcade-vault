import { ContactForm } from '@/components/about/contact-form';

export function ContactSection() {
  return (
    <section className="about-contact">
      <div className="contact-grid">
        <div className="contact-intro">
          <div className="kicker pixel neon-cyan">▸ CONTACTO</div>
          <h2 className="contact-title">CONTÁCTANOS</h2>
          <p className="contact-sub">
            ¿Tienes alguna sugerencia, quieres proponer un juego, o simplemente
            quieres saludar? Escríbenos.
          </p>
          <div className="contact-tips">
            <div className="tip">
              <span className="tip-led"></span>RESPUESTA EN 24-48H
            </div>
            <div className="tip">
              <span className="tip-led y"></span>SUGERENCIAS BIENVENIDAS
            </div>
            <div className="tip">
              <span className="tip-led m"></span>SIN SPAM, JAMÁS
            </div>
          </div>
        </div>

        <ContactForm />
      </div>
    </section>
  );
}
