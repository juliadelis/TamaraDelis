import { FiMail, FiMapPin } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import { WHATSAPP_URL } from '../../../../../shared/data/contact';

const address = 'R. Aristides Lobo, 224 - Centro, Itapetininga - SP';
const mapUrl = `https://www.google.com/maps?output=embed&q=${encodeURIComponent(address)}&z=16&hl=pt-BR`;

const contacts = [
  { label: 'WhatsApp', value: '+55 (15) 99669-8484', icon: FaWhatsapp, href: WHATSAPP_URL },
  { label: 'E-mail', value: 'tamaravdelis@gmail.com', icon: FiMail, href: 'mailto:tamaravdelis@gmail.com' },
  {
    label: 'Endereço',
    value: (
      <>
        R. Aristides Lobo, 224 -<br />Centro, Itapetininga - SP
        <span className="mt-3 block border-t border-[#713a20]/30 pt-3">
          Rua Esmeraldo Tarquinio - Campolim/Sorocaba.
        </span>
      </>
    ),
    icon: FiMapPin,
    href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
  },
];

export function ContactDetailsSection() {
  return (
    <section className="contact-details" aria-label="Informações de contato">
      <div className="contact-details-inner">
        <div className="contact-cards">
          {contacts.map(({ label, value, icon: Icon, href }) => (
            <a className="contact-card contact-reveal" href={href} key={label} target={label === 'Endereço' ? '_blank' : undefined} rel={label === 'Endereço' ? 'noreferrer' : undefined}>
              <span className="contact-card-icon"><Icon aria-hidden="true" /></span>
              <span className="contact-card-copy"><span>{label}</span><strong>{value}</strong></span>
            </a>
          ))}
        </div>
        <div className="contact-map contact-reveal">
          <iframe title="Mapa do consultório em Itapetininga" src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      </div>
    </section>
  );
}
