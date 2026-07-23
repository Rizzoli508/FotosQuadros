import antes1 from "../assets/antes/antes1.png";
import antes2 from "../assets/antes/antes2.png";
import antes3 from "../assets/antes/antes3.png";
import antes4 from "../assets/antes/antes4.png";
import antes5 from "../assets/antes/antes5.png";
import antes6 from "../assets/antes/antes6.png";
import depois1 from "../assets/depois/depois1.mp4";
import depois2 from "../assets/depois/depois2.mp4";
import depois3 from "../assets/depois/depois3.mp4";
import depois4 from "../assets/depois/depois4.mp4";
import depois5 from "../assets/depois/depois5.mp4";
import depois6 from "../assets/depois/depois6.mp4";
import trustedIcon from "../assets/trusted.png";

/* TESTE INTERNO — depoimentos fictícios só para validar o layout.
   Trocar pelos depoimentos REAIS de clientes antes de rodar tráfego pago
   ou publicar em produção (depoimento inventado é propaganda enganosa). */
const testimonials = [
  {
    name: "Amanda R.",
    city: "Curitiba, PR",
    text: "Ver meu marido e meu filho andando de bicicleta de novo, em movimento, me emocionou até as lágrimas. Pareceu tão real — como se eu estivesse ali de novo.",
    antes: antes1,
    depois: depois1,
  },
  {
    name: "Bruno T.",
    city: "Belo Horizonte, MG",
    text: "Esses vídeos são incrivelmente realistas, um trabalho incrível.",
    antes: antes2,
    depois: depois2,
  },
  {
    name: "Camila S.",
    city: "Fortaleza, CE",
    text: "Estou adorando o app, várias fotos cheias de significado ganhando vida.",
    antes: antes3,
    depois: depois3,
  },
  {
    name: "Renata C.",
    city: "Porto Alegre, RS",
    text: "Foi um momento mágico ver nossa mãe de novo. Que presente maravilhoso!",
    antes: antes4,
    depois: depois4,
  },
  {
    name: "Juliana W.",
    city: "Recife, PE",
    text: "Meus pais na casa dos vinte anos — se movendo, sorrindo, andando. Pareceu que eu viajei no tempo só para vê-los.",
    antes: antes5,
    depois: depois5,
  },
  {
    name: "Beatriz A.",
    city: "Salvador, BA",
    text: "Aquele abraço apertado, o sorriso sonolento dele — revivi um dos momentos mais preciosos da minha vida. Vou guardar isso para sempre.",
    antes: antes6,
    depois: depois6,
  },
];

function TestimonialCard({ t }: { t: (typeof testimonials)[number] }) {
  return (
    <div className="bg-cream-dark rounded-xl2 p-5 text-left">
      {/* Mini colagem: antes e depois com a MESMA proporção (quadrada),
          tamanhos diferentes — como na referência */}
      <div className="relative mb-4 aspect-[10/9]">
        <div className="absolute left-0 top-0 w-[38%] aspect-square rounded-xl overflow-hidden bg-forest/15 z-0">
          <img
            src={t.antes}
            alt="Foto antiga enviada pelo cliente"
            className="h-full w-full object-cover"
          />
        </div>
        <svg
          className="absolute left-2 top-[46%] w-8 h-11 z-10"
          viewBox="0 0 30 40"
          fill="none"
        >
          <path
            d="M6 4 C 10 18, 14 26, 20 32"
            stroke="#173A2E"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M11 28 L 21 33 L 20 22"
            stroke="#173A2E"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
        <div className="absolute right-0 bottom-0 w-[72%] aspect-square rounded-xl overflow-hidden bg-forest/10 z-[5]">
          <video
            src={t.depois}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Nome + estrelas */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-forest">{t.name}</p>
          <p className="text-[11px] text-forest/50">{t.city}</p>
        </div>
        <span className="flex gap-0.5 text-gold text-lg leading-none mt-0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i}>★</span>
          ))}
        </span>
      </div>

      {/* Depoimento */}
      <p className="mt-2 text-sm italic text-black leading-relaxed">
        "{t.text}"
      </p>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-forest">
        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-sky-500 text-white text-[8px]">
          ✓
        </span>
        Usuário verificado
      </p>
    </div>
  );
}

export default function Examples() {
  return (
    <section className="px-6 md:px-16 pt-10 pb-10 text-center">
      <h2 className="font-display text-3xl md:text-4xl font-semibold text-forest max-w-2xl mx-auto">
        Veja a Mágica das Memórias em Movimento
      </h2>
      <p className="mt-3 text-black max-w-xl mx-auto">
        Fotos queridas ganhando vida com movimentos suaves e realistas — agora
        é a sua vez.
      </p>

      {/* Selo de confiança (número placeholder — preencher com dado real) */}
      <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-4 py-1.5">
        <img src={trustedIcon} alt="" className="h-6" />
        <span className="text-[11px] font-semibold text-forest">
          Confiado por mais de 10.000+ usuários.
        </span>
      </div>

      <div className="mt-10 grid sm:grid-cols-2 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
        {testimonials.map((t, i) => (
          <TestimonialCard key={i} t={t} />
        ))}
      </div>

      <a
        href="#criar"
        className="mt-10 inline-block rounded-full bg-forest text-cream font-medium px-6 py-3.5 hover:bg-forest-light transition-colors"
      >
        Experimente Agora – Dê Vida à Sua Primeira Foto
      </a>
    </section>
  );
}
