import { FiArrowUpRight } from 'react-icons/fi';
import { useFeaturedLinks } from '../../../../shared/services/featuredLinks';

export function FeaturedLinks() {
  const { links } = useFeaturedLinks();
  if (!links?.length) return null;

  return (
    <section aria-labelledby="featured-links-title" className="bg-[#4d5841] py-14 text-left text-[#fff0de] md:py-20">
      <div className="about-links-inner">
        <div>
          <h3 id="featured-links-title" className="font-inria text-[33px] leading-tight font-bold">
            Links em destaque
          </h3>
          <p className="mt-4 text-base leading-relaxed">
            Reportagens e outros conteúdos que ajudam a refletir sobre
            saúde emocional, relacionamentos e os desafios do dia a dia.
          </p>
        </div>
        <ul className="min-w-0 space-y-4">
          {links.map(({ position, url, title }) => (
            <li key={position}>
              <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${title} (abre em nova aba)`}
                className="group flex items-center justify-between gap-5 rounded-2xl bg-[#fff0de] p-5 text-[#713a20] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fff0de] sm:p-7">
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="block text-sm">{new URL(url).hostname.replace(/^www\./, '')}</span>
                  <span className="mt-1 block font-semibold sm:text-lg">{title}</span>
                </span>
                <FiArrowUpRight aria-hidden="true" className="size-10 shrink-0 rounded-full border p-2 group-hover:bg-[#713a20] group-hover:text-white" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
