const stats = [
  {
    number: "3.000+",
    label: "Usuários Felizes",
    pill: "Pessoas reais transformando fotos preciosas em memórias em movimento todos os dias.",
  },
  {
    number: "300+",
    label: "Vídeos de IA Criados por Dia",
    pill: "Cada um criado com cuidado e emoção realista.",
  },
  {
    number: "98%",
    label: "Satisfação dos Usuários",
    pill: "Confiado e amado por famílias ao redor do mundo.",
  },
];

export default function WhyUs() {
  return (
    <section className="bg-forest px-6 md:px-16 pt-10 pb-10">
      <div className="max-w-5xl mx-auto">
        <h2 className="font-display text-4xl md:text-5xl font-semibold text-cream text-center">
          Resultados Que Você Pode Sentir
        </h2>
        <p className="mt-2 text-cream/70 text-center">
          Resultados poderosos, reações emocionadas e ajuda sempre por perto.
        </p>

        <div className="mt-10 grid sm:grid-cols-3 gap-6">
          {stats.map((s) => (
            <div
              key={s.label}
              className="border border-cream/40 rounded-xl2 px-6 py-10 text-center"
            >
              <p className="font-display text-4xl md:text-5xl font-bold text-gold">
                {s.number}
              </p>
              <p className="mt-2 text-sm font-bold uppercase tracking-wide text-gold">
                {s.label}
              </p>
              <p className="mt-4 inline-block rounded-lg bg-forest-light text-cream/90 text-sm leading-relaxed px-4 py-3">
                {s.pill}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
