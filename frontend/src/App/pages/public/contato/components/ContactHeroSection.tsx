import { WHATSAPP_URL } from '../../../../../shared/data/contact';

export function ContactHeroSection() {
  return (
    <section className="contact-hero">
      <div className="contact-hero-copy contact-reveal">
        <h1 className="font-inria">Vamos conversar?</h1>
        <p>Se você está pensando em começar uma psicoterapia, o primeiro contato pode ser simplesmente para tirar suas dúvidas. Não é necessário saber exatamente o que dizer.</p>
        <p>Você pode entrar em contato para saber sobre horários, modalidade de atendimento e funcionamento da psicoterapia.</p>
        <a href={WHATSAPP_URL}>Agendar atendimento</a>
      </div>
    </section>
  );
}
