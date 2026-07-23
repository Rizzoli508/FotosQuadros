import step1Img from "../assets/step1.png";
import step2Img from "../assets/step2.png";
import step3Img from "../assets/step3.png";

const steps = [
  {
    tag: "PASSO 1",
    title: "Envie uma Foto",
    text: "Simples assim — sem complicação.",
    image: step1Img,
  },
  {
    tag: "PASSO 2",
    title: "Escolha o Estilo de Animação",
    text: "Escolha como sua foto se move — zoom suave, movimento gentil ou narrativa emocional.",
    image: step2Img,
  },
  {
    tag: "PASSO 3",
    title: "Baixe e Compartilhe",
    text: "Salve sua memória animada e compartilhe com quem você ama.",
    image: step3Img,
  },
];

/* Seta curva verde (aponta para baixo-direita) */
function CurvedArrow({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg className={className} style={style} viewBox="0 0 100 70" fill="none">
      <path
        d="M8 10 C 40 2, 75 18, 88 52"
        stroke="#173A2E"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M74 44 L 89 55 L 94 37"
        stroke="#173A2E"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function StepCard({ step }: { step: (typeof steps)[number] }) {
  return (
    <div className="relative bg-white rounded-xl2 px-4 pb-4 pt-7 md:px-6 md:pb-6 md:pt-9 text-center shadow-sm max-w-[340px] md:max-w-none mx-auto">
      {/* Badge cavalgando a borda superior do card */}
      <span className="absolute -top-3 md:-top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gold px-3 md:px-4 py-1 md:py-1.5 text-xs md:text-sm font-extrabold text-forest tracking-wide">
        {step.tag}
      </span>
      <h3 className="font-display text-xl md:text-2xl font-semibold text-forest">
        {step.title}
      </h3>
      <p className="mt-1 md:mt-2 text-xs md:text-sm text-black">{step.text}</p>
      <div className="mt-2.5 md:mt-4 aspect-[4/5] rounded-lg overflow-hidden bg-forest/5">
        <img
          src={step.image}
          alt={step.title}
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section className="bg-cream-dark px-6 md:px-16 py-10 text-center">
      <h2 className="font-display text-4xl md:text-5xl font-semibold text-forest">
        Como Funciona?
      </h2>
      <p className="mt-2 text-black">
        Porque algo tão significativo nunca deveria ser complicado.
      </p>

      {/* Desktop: cards escalonados + setas conectando */}
      <div className="relative mt-14 max-w-5xl mx-auto">
        <div className="hidden md:grid md:grid-cols-3 gap-8 items-start">
          <StepCard step={steps[0]} />
          <div className="mt-12">
            <StepCard step={steps[1]} />
          </div>
          <div className="mt-10">
            <StepCard step={steps[2]} />
          </div>
        </div>

        {/* Setas — só desktop */}
        <CurvedArrow
          className="hidden md:block absolute z-10"
          style={{
            left: "27%",
            top: "0.8%",
            width: 112,
            height: 112 * 0.667,
            transform: "rotate(-10deg)",
          }}
        />
        <CurvedArrow
          className="hidden md:block absolute z-10"
          style={{
            left: "63.5%",
            top: "91%",
            width: 112,
            height: 112 * 0.667,
            transform: "rotate(10deg) scaleY(-1)",
          }}
        />

        {/* Mobile: cards empilhados com setas entre eles */}
        <div className="md:hidden flex flex-col">
          <StepCard step={steps[0]} />
          <CurvedArrow className="w-12 h-9 self-end mr-6 -my-2.5 rotate-[65deg] z-10" />
          <StepCard step={steps[1]} />
          <CurvedArrow className="w-12 h-9 self-start ml-6 -my-2.5 -rotate-[65deg] -scale-x-100 z-10" />
          <StepCard step={steps[2]} />
        </div>
      </div>
    </section>
  );
}
