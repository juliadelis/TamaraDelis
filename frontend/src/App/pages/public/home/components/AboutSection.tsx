export function AboutSection() {
  return (
    <section id="sobre-mim" className="bg-[#fff0de] px-6 py-14 text-left text-[#4d5841] lg:px-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-[minmax(0,700px)_minmax(32%,1fr)] lg:gap-16">
        <div id="psicoterapia" className="home-enter min-w-0 scroll-mt-8">
          <h2 className="font-inria text-[33px] leading-tight font-bold md:text-[50px]">
            Sobre meu trabalho
          </h2>
          <p className="mt-3 font-inria text-[24px] leading-tight md:text-[30px]">
            Sou Tamara Delis, psicóloga clínica, com atuação em psicoterapia psicanalítica.
          </p>
          <div className="mt-6 space-y-3 text-[18px] leading-[1.6]">
            <p>
              Realizo atendimento psicológico presencial em Itapetininga e Sorocaba, além de
              atendimento online, com segurança e ética. Este é um espaço de escuta, reflexão e
              compreensão para adultos, adolescentes e casais.
            </p>
            <p>
              A psicoterapia pode ser procurada diante de ansiedade, angústia, conflitos nos
              relacionamentos, separações, mudanças importantes ou pelo desejo de compreender
              melhor a si mesma(o).
            </p>
            <p>
              Cada processo psicoterapêutico é singular e construído a partir da história e das
              necessidades de cada pessoa.
            </p>
          </div>
          <a
            href="#contato"
            className="mt-8 inline-block rounded-full bg-[#8b4513] px-6 py-3 font-bold text-white transition-colors hover:bg-[#6b3410] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#713a20]"
          >
            Entrar em contato
          </a>
        </div>
        <img
          src="/img/psico/psicoterapia_cover.png"
          alt="Aquarela com mãos tecendo fios coloridos, o símbolo da psicologia e um bebê"
          loading="lazy"
          decoding="async"
          width={4195}
          height={2341}
          className="home-enter home-enter-delay-1 mx-auto aspect-[3/4] h-auto w-full max-w-[300px] object-cover object-[79%_center] md:max-w-[480px]"
        />
      </div>
    </section>
  );
}
