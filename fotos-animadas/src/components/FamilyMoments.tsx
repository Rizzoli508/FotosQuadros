import family1 from "../assets/family1.png";
import family2 from "../assets/family2.png";
import family3 from "../assets/family3.png";

/* As imagens já vêm com o círculo de fundo embutido — só posicionar. */
const moments = [
  {
    title: "Dê Vida às Memórias da Sua Família",
    text: "Veja suas fotos mais queridas ganharem vida suavemente e contarem as histórias por trás de cada sorriso, risada e momento especial.",
    image: family1,
  },
  {
    title: "Celebre os Momentos Que Nos Formam",
    text: "Reviva as memórias preciosas que definem sua jornada, vendo a alegria e o significado em cada momento capturado.",
    image: family2,
  },
  {
    title: "Preserve Sua História para o Futuro",
    text: "Crie lindas lembranças animadas a partir das suas fotos — para que a história da sua família continue viva, em movimento e vibrante por muitos anos.",
    image: family3,
  },
];

export default function FamilyMoments() {
  return (
    <section className="bg-cream-dark px-6 md:px-16 pt-10 pb-10 border-b border-forest/10">
      <div className="grid sm:grid-cols-3 gap-10 max-w-5xl mx-auto text-center">
        {moments.map((m) => (
          <div key={m.title}>
            <img
              src={m.image}
              alt={m.title}
              className="mx-auto w-60 h-56 md:w-72 md:h-64 object-contain"
            />
            <h3 className="mt-5 font-display text-xl md:text-2xl font-semibold text-forest">
              {m.title}
            </h3>
            <p className="mt-2 text-sm text-black">{m.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
