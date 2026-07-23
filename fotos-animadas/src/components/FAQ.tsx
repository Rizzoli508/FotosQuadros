import { useState } from "react";

const faqs = [
  {
    q: "Preciso de algum conhecimento técnico para usar?",
    a: "Nem um pouco! Se você sabe enviar uma foto, já está pronto. Deixamos tudo super simples.",
  },
  {
    q: "Quanto tempo leva para criar o vídeo animado?",
    a: "Só alguns minutos! Fique tranquilo — a gente te avisa assim que estiver pronto.",
  },
  {
    q: "É pagamento único ou assinatura?",
    a: "Pagamento único via Pix. Você paga uma vez pelo pacote escolhido e pronto — sem assinatura, sem mensalidade, sem cobrança escondida.",
  },
  {
    q: "Posso escolher como a foto é animada?",
    a: "Sim! Você pode escolher entre vários estilos de animação para combinar com o clima e o momento que quer trazer à vida.",
  },
  {
    q: "Minha foto está segura e privada?",
    a: "Com certeza. Suas fotos ficam armazenadas com segurança em servidores criptografados. Só você tem acesso a elas.",
  },
  {
    q: "Posso baixar e compartilhar o vídeo animado?",
    a: "Claro! Você pode baixar sua animação e compartilhar quantas vezes quiser — memórias existem para serem compartilhadas.",
  },
  {
    q: "Posso usar fotos antigas ou digitalizadas?",
    a: "Sim! Fotos antigas de família, cópias digitalizadas — todas funcionam lindamente. Só garanta que a imagem esteja nítida o suficiente para ver o rosto.",
  },
  {
    q: "É compatível com meus dispositivos?",
    a: "Com certeza! Suas memórias animadas funcionam perfeitamente em qualquer celular, tablet ou computador — para você aproveitar onde estiver.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="px-6 md:px-16 pt-10 pb-16 text-center">
      <h2 className="font-display text-3xl md:text-4xl font-semibold text-forest max-w-xl mx-auto">
        Perguntas Comuns e Respostas Simples
      </h2>
      <p className="mt-2 text-black max-w-md mx-auto">
        Se ficar com qualquer dúvida, nosso suporte está sempre à disposição
        para te ajudar.
      </p>

      <div className="mt-10 max-w-2xl mx-auto text-left divide-y divide-forest/10 rounded-xl2 bg-white shadow-sm">
        {faqs.map((item, i) => (
          <div key={item.q}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="w-full flex items-center justify-between px-5 py-4 text-sm md:text-base"
            >
              <span className="font-medium text-forest">{item.q}</span>
              <span className="text-forest/40 text-lg">
                {open === i ? "−" : "+"}
              </span>
            </button>
            {open === i && (
              <p className="px-5 pb-4 text-sm text-black">{item.a}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
