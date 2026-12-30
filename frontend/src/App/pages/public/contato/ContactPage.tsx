import { LatestPosts } from '../blog/LatestPosts';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { PublicFooter } from '../../../../shared/components/PublicFooter/PublicFooter';
import { PublicMenu } from '../../../../shared/components/PublicMenu/PublicMenu';
import { ContactHeroSection } from './components/ContactHeroSection';
import { ContactDetailsSection } from './components/ContactDetailsSection';
import './contactPage.css';

export function ContactPage() {
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Contato | Psicóloga Tamara Delis';
    return () => { document.title = previousTitle; };
  }, []);

  useLayoutEffect(() => {
    const root = mainRef.current;
    if (!root || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const elements = root.querySelectorAll('.contact-reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('contact-pending');
          entry.target.classList.add('contact-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    elements.forEach((element) => {
      element.classList.add('contact-pending');
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={mainRef} className="contact-page relative left-1/2 flex min-h-dvh w-[100vw] -translate-x-1/2 flex-col text-left">
      <meta name="description" content="Entre em contato com a psicóloga Tamara Delis para saber mais sobre a psicoterapia e os atendimentos." />
      <div className="contact-hero-background">
        <PublicMenu dark />
        <ContactHeroSection />
      </div>
      <main><ContactDetailsSection /></main>
      <div className="contact-footer">
        <LatestPosts />
        <PublicFooter />
      </div>
    </div>
  );
}
