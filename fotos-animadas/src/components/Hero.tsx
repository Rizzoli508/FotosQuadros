import collageAntes from "../assets/collage-antes.png";
import heroDepois from "../assets/hero-depois.mp4";

function PlaceholderTile({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-forest/10 text-[11px] text-forest/50 text-center px-2">
      {label}
    </div>
  );
}

export default function Hero() {
  return (
    <section>
      <div className="px-6 md:px-16 pt-2 pb-10">
        <div className="grid md:grid-cols-2 gap-10 items-center max-w-6xl mx-auto">
          {/* Coluna esquerda */}
          <div className="min-w-0">
            {/* Linha de avaliação (valores placeholder — substituir por avaliações reais antes de anunciar) */}
            <div className="flex items-center gap-2 mb-4 text-sm text-forest/80">
              <span className="font-medium">Excelente</span>
              <span className="flex gap-0.5 text-gold text-lg leading-none">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i}>★</span>
                ))}
              </span>
              <span>
                <strong>4,8/5</strong> de{" "}
                <a href="#" className="underline font-medium">
                  1000+ avaliações
                </a>
              </span>
            </div>

            <h1 className="font-display text-5xl md:text-6xl font-semibold leading-tight text-forest">
              Dê Vida às Suas Memórias
            </h1>

            <p className="mt-5 text-base md:text-lg text-black max-w-md">
              Transforme suas fotos queridas em histórias vivas — um jeito
              delicado de reviver os momentos que mais importam.
            </p>

            {/* No mobile o CTA aparece só depois da imagem; no desktop fica aqui */}
            <div className="hidden md:block mt-7 text-left">
              <a
                href="#criar"
                className="inline-block rounded-full bg-forest text-cream font-medium px-6 py-3.5 hover:bg-forest-light transition-colors"
              >
                Experimente Agora – Dê Vida à Sua Primeira Foto
              </a>
            </div>

            <p className="mt-4 flex items-center gap-2 text-sm text-black whitespace-nowrap">
              <span>✓</span> 100% seguro e privado — suas memórias são suas
            </p>
          </div>

          {/* Coluna direita — colagem sobrepondo o vídeo, como na referência */}
          <div className="relative h-[440px] md:h-[480px] max-w-[540px] mx-auto w-full">
            {/* Cartão do vídeo (maior, atrás, à direita) */}
            <div className="absolute right-0 top-24 md:top-16 bottom-0 w-[70%] md:w-[62%] rounded-xl2 overflow-hidden shadow-xl bg-forest/10 flex flex-col">
              <div className="flex-1 relative">
                <video
                  src={heroDepois}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
              <div className="bg-forest text-cream text-center text-xs font-semibold py-2.5">
                Lindamente trazida à vida ✨
              </div>
            </div>

            {/* Cartão da colagem (menor, na frente, canto superior esquerdo) */}
            <div className="absolute left-0 top-0 w-[42%] md:w-[46%] z-10">
              <div className="rounded-t-xl2 overflow-hidden shadow-lg bg-white aspect-square md:aspect-auto md:h-56">
                <img
                  src={collageAntes}
                  alt="Colagem de fotos antigas de família"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="bg-gold text-forest text-center text-xs font-semibold py-2 rounded-b-xl2 shadow-lg">
                Uma foto preciosa...
              </div>
            </div>

            {/* Seta amarela curva da colagem para o vídeo */}
            <svg
              className="absolute left-[8%] md:left-[19%] top-[61%] md:top-[57%] w-16 md:w-20 h-14 md:h-16 z-10"
              viewBox="0 0 80 60"
              fill="none"
            >
              <path
                d="M8 8 C 20 40, 44 52, 66 44"
                stroke="#F2C744"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M52 38 L 68 44 L 58 56"
                stroke="#F2C744"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>

          {/* CTA — só no mobile, aparece depois da colagem/vídeo */}
          <div className="md:hidden text-center">
            <a
              href="#criar"
              className="inline-block rounded-full bg-forest text-cream font-medium px-6 py-3.5 hover:bg-forest-light transition-colors"
            >
              Experimente Agora – Dê Vida à Sua Primeira Foto
            </a>
          </div>
        </div>
      </div>

      {/* Faixa verde de selos, largura total, como na referência */}
      <div className="bg-forest px-6 py-8 lg:py-4">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center gap-y-6 lg:gap-y-2 lg:gap-x-12 text-sm text-cream">
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-gold text-base">⚡</span> Leva só um minuto
            para começar
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-base">✓</span> Nenhuma habilidade técnica
            necessária
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-base">♡</span> Feito com amor para os
            momentos mais preciosos
          </span>
        </div>
      </div>
    </section>
  );
}
