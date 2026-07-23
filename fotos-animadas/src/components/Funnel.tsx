import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Lock, ShieldCheck, CheckCircle, Check } from "lucide-react";
import { PACKAGES, formatBRL, perPhoto, COUPONS, applyCoupon } from "../lib/pricing";
import { ANIMATION_STYLES } from "../lib/styles";
import visaLogo from "../assets/visa.svg";
import mastercardLogo from "../assets/mastercard.svg";
import reviewRyan from "../assets/review-ryan.png";
import reviewMarcus from "../assets/review-marcus.png";
import reviewIsabel from "../assets/review-isabel.png";
import reviewMaya from "../assets/review-maya.png";
import reviewSofia from "../assets/review-sofia.png";
import reviewDavid from "../assets/review-david.png";
import depois1 from "../assets/depois/depois1.mp4";
import depois2 from "../assets/depois/depois2.mp4";
import depois3 from "../assets/depois/depois3.mp4";
import depois4 from "../assets/depois/depois4.mp4";
import depois5 from "../assets/depois/depois5.mp4";
import depois6 from "../assets/depois/depois6.mp4";
import antes1 from "../assets/antes/antes1.png";
import antes2 from "../assets/antes/antes2.png";
import antes3 from "../assets/antes/antes3.png";
import antes4 from "../assets/antes/antes4.png";
import antes5 from "../assets/antes/antes5.png";
import antes6 from "../assets/antes/antes6.png";

const marqueeVideos = [
  { antes: antes1, depois: depois1 },
  { antes: antes2, depois: depois2 },
  { antes: antes3, depois: depois3 },
  { antes: antes4, depois: depois4 },
  { antes: antes5, depois: depois5 },
  { antes: antes6, depois: depois6 },
];


const loadingSteps = [
  "Analisando sua foto",
  "Melhorando os detalhes",
  "Criando seu vídeo animado",
  "Toques finais",
];

const loadingReviews = [
  {
    name: "Ryan T.",
    city: "Porto Alegre, RS",
    text: "Muito fácil de usar, ótimos modelos, super rápido e o mais importante, resultados incríveis.",
    photo: reviewRyan,
  },
  {
    name: "Marcus D.",
    city: "Curitiba, PR",
    text: "Adorei o resultado da foto que usei. Vou aproveitar para criar mais momentos especiais.",
    photo: reviewMarcus,
  },
  {
    name: "Isabel R.",
    city: "Belo Horizonte, MG",
    text: "Fiquei tão surpresa quando vi meu primeiro momento criado. Me fez chorar. Recomendo muito!!",
    photo: reviewIsabel,
  },
];

const STAGE_MS = 5000; // cada etapa dura 5s — 4 etapas = 20s no total

type Step = "upload" | "style" | "loading" | "ready" | "checkout";

export default function Funnel({
  onExit,
  initialStep,
  promoCode,
}: {
  onExit: () => void;
  initialStep?: Step;
  promoCode?: string | null;
}) {
  const [step, setStep] = useState<Step>(initialStep ?? "upload");
  const [image, setImage] = useState<string | null>(null);
  const [styleId, setStyleId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const activeCoupon = promoCode ? COUPONS[promoCode.toUpperCase()] : undefined;

  const onFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const back = () => {
    if (step === "upload") onExit();
    else if (step === "style") setStep("upload");
    else onExit();
  };

  return (
    <div className="min-h-screen bg-cream">
      {/* Barra de aviso do cupom — visível em todas as etapas enquanto o link promocional estiver ativo */}
      {activeCoupon && (
        <div className="bg-gold text-forest text-center font-extrabold py-3 px-4 text-base sm:text-lg md:text-xl leading-snug">
          🎁 CUPOM DE DESCONTO: {activeCoupon.label}
        </div>
      )}

      {/* Cabeçalho do funil — a etapa de checkout tem seu próprio cabeçalho (timer + CTA) */}
      {step !== "checkout" && (
        <>
          <header className="relative flex items-center justify-between px-6 md:px-10 py-5 bg-cream">
            {step === "upload" || step === "style" ? (
              <button onClick={back} className="text-sm text-forest">
                Voltar
              </button>
            ) : (
              <span />
            )}
            <span className="absolute left-1/2 -translate-x-1/2 font-display text-2xl font-semibold text-forest">
              revivafotos
            </span>
            {(step === "upload" || step === "style") && (
              <span className="text-sm text-forest">
                <strong>{step === "upload" ? "1" : "2"}</strong> de 2
              </span>
            )}
          </header>
          {/* Barra de progresso */}
          <div className="h-1.5 bg-cream-dark">
            <div
              className="h-full bg-forest transition-all duration-500"
              style={{
                width:
                  step === "upload"
                    ? "0%"
                    : step === "style"
                      ? "50%"
                      : "100%",
              }}
            />
          </div>
        </>
      )}

      {step === "upload" && (
        <UploadStep
          image={image}
          fileRef={fileRef}
          onFile={onFile}
          onRemove={() => setImage(null)}
          onContinue={() => setStep("style")}
        />
      )}
      {step === "style" && (
        <StyleStep
          onPick={(id) => {
            setStyleId(id);
            setStep("loading");
          }}
        />
      )}
      {step === "loading" && (
        <LoadingStep onDone={() => setStep("ready")} />
      )}
      {step === "ready" && (
        <ReadyStep image={image} onUnlock={() => setStep("checkout")} />
      )}
      {step === "checkout" && (
        <CheckoutStep image={image} styleId={styleId} promoCode={promoCode ?? null} />
      )}
    </div>
  );
}

function UploadStep({
  image,
  fileRef,
  onFile,
  onRemove,
  onContinue,
}: {
  image: string | null;
  fileRef: React.RefObject<HTMLInputElement>;
  onFile: (f: File | undefined) => void;
  onRemove: () => void;
  onContinue: () => void;
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <main className="max-w-lg mx-auto px-6 py-12 text-center">
      <h1 className="font-display text-3xl md:text-4xl font-semibold text-forest">
        Comece com uma Foto que Você Ama
      </h1>
      <p className="mt-2 text-black">
        Envie uma memória especial para começar a mágica.
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      {!image ? (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              onFile(e.dataTransfer.files?.[0]);
            }}
            className={`mt-8 rounded-xl2 border ${
              dragging ? "border-forest" : "border-forest/15"
            } bg-cream-dark px-6 py-12 flex flex-col items-center gap-4`}
          >
            <svg
              className="w-12 h-12 text-forest"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="9" cy="9" r="1.6" />
              <path d="M4 17 L 10 11 L 15 16 L 18 13 L 21 16" />
            </svg>
            <p className="text-black">Arraste e solte sua foto aqui</p>
            <p className="text-forest/50 text-sm">ou</p>
            <button
              onClick={() => fileRef.current?.click()}
              className="rounded-full bg-forest text-cream font-medium px-7 py-2.5 hover:bg-forest-light transition-colors"
            >
              Escolher
            </button>
            <p className="text-xs text-forest/40">
              94% dos usuários enviam a imagem nesta etapa
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="mt-8 rounded-xl2 border border-forest/15 bg-cream-dark px-6 py-8 flex flex-col items-center gap-3">
            <p className="font-semibold text-forest">Imagem selecionada</p>
            <div className="w-56 rounded-xl overflow-hidden bg-white shadow">
              <img src={image} alt="Foto selecionada" className="w-full object-cover" />
            </div>
            <button onClick={onRemove} className="text-sm text-red-500">
              Remover
            </button>
          </div>
          <button
            onClick={onContinue}
            className="mt-5 w-full rounded-full bg-forest text-cream font-semibold py-3.5 hover:bg-forest-light transition-colors"
          >
            Continuar
          </button>
        </>
      )}

      <p className="mt-5 text-sm text-forest/50">
        Comece com uma imagem aqui.
        <br />
        Você poderá enviar várias outras logo em seguida.
      </p>
    </main>
  );
}

function StyleStep({ onPick }: { onPick: (styleId: string) => void }) {
  return (
    <main className="max-w-lg mx-auto px-6 py-6 text-center">
      <h1 className="font-display text-2xl md:text-3xl font-semibold text-forest">
        Como você quer dar vida à sua primeira foto?
      </h1>

      <div className="mt-5 flex flex-col gap-2.5 text-left">
        {ANIMATION_STYLES.map((s) => (
          <button
            key={s.id}
            onClick={() => onPick(s.id)}
            className="rounded-xl2 border border-forest/15 bg-cream-dark px-5 py-2.5 text-left hover:border-forest transition-colors"
          >
            <p className="text-forest font-medium">
              {s.emoji} {s.title}
            </p>
            <p className="mt-0.5 text-xs text-black">{s.subtitle}</p>
          </button>
        ))}
      </div>
    </main>
  );
}

const TOTAL_MS = STAGE_MS * 4; // 20s no total

function LoadingStep({ onDone }: { onDone: () => void }) {
  // etapas (checklist + depoimento) trocam a cada 5s, em 4 passos fixos
  const [stage, setStage] = useState(0);
  // a barra em si avança em muitos saltos pequenos e irregulares — nunca
  // uma transição contínua/suave — mas termina junto com as etapas, em 20s
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (stage >= loadingSteps.length) {
      const t = setTimeout(onDone, 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStage((s) => s + 1), STAGE_MS);
    return () => clearTimeout(t);
  }, [stage, onDone]);

  useEffect(() => {
    const start = performance.now();
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - start;
      const linear = Math.min(100, (elapsed / TOTAL_MS) * 100);
      // ruído pequeno pra não parecer uma rampa contínua, mas sem nunca voltar atrás
      const jitter = linear + (Math.random() * 3 - 1);
      setProgress((prev) => Math.max(prev, Math.min(100, Math.round(jitter))));

      if (elapsed < TOTAL_MS) {
        setTimeout(tick, 250 + Math.random() * 300);
      } else {
        setProgress(100);
      }
    };
    tick();

    return () => {
      cancelled = true;
    };
  }, []);

  const review = loadingReviews[Math.min(stage, loadingReviews.length - 1)];

  return (
    <main className="max-w-lg mx-auto px-6 py-12 text-center">
      {/* Depoimento (placeholder — substituir por avaliações reais) — troca a cada 5s */}
      <div className="rounded-xl2 bg-cream-dark p-5 flex gap-4 text-left items-stretch">
        <div className="w-24 self-stretch rounded-xl shrink-0 overflow-hidden">
          <img src={review.photo} alt={review.name} className="w-full h-full object-cover object-top" />
        </div>
        <div key={stage} className="flex-1 animate-review-swap">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-base font-semibold text-forest">
                {review.name}
              </p>
              <p className="text-xs text-forest/50">{review.city}</p>
            </div>
            <span className="flex gap-0.5 text-gold text-sm leading-none">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i}>★</span>
              ))}
            </span>
          </div>
          <p className="mt-2 text-sm italic text-black">
            {review.text}
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-forest">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-white text-[9px]">
              ✓
            </span>
            Usuário verificado
          </p>
        </div>
      </div>

      <h1 className="mt-14 font-display text-2xl md:text-3xl font-semibold text-forest">
        Estamos dando vida à sua memória...
      </h1>
      <p className="mt-3 text-black">
        Leva só um instante. Relaxe e prepare-se para algo especial.
      </p>

      {/* Barra em saltos (sem transição suave) — pula 25% a cada 5s */}
      <div className="mt-5 h-2 rounded-full bg-forest/20 overflow-hidden">
        <div className="h-full bg-forest" style={{ width: `${progress}%` }} />
      </div>

      <ul className="mt-8 space-y-2 text-sm">
        {loadingSteps.map((label, i) => (
          <li
            key={label}
            className={i < stage ? "text-forest font-medium" : "text-forest/40"}
          >
            {i < stage && "✓ "}
            {label}
          </li>
        ))}
      </ul>
    </main>
  );
}

function ReadyStep({
  image,
  onUnlock,
}: {
  image: string | null;
  onUnlock: () => void;
}) {
  return (
    <main className="max-w-lg mx-auto px-6 py-12 text-center">
      <h1 className="font-display text-2xl md:text-3xl font-semibold text-forest">
        ✓ Seu Primeiro Momento Vivo Está Pronto!
      </h1>
      <p className="mt-3 text-black">
        Demos vida à sua foto — cheia de movimento, emoção e mágica.
      </p>

      <div className="mt-10 flex justify-center">
        {image ? (
          <img
            src={image}
            alt="Prévia borrada"
            className="w-64 rounded-xl blur-md select-none pointer-events-none"
          />
        ) : (
          <div className="w-64 h-40 rounded-xl bg-forest/10 blur-sm" />
        )}
      </div>

      <button
        onClick={onUnlock}
        className="mt-10 w-full rounded-full bg-forest text-cream font-semibold py-3.5 hover:bg-forest-light transition-colors"
      >
        Ver seu momento vivo
      </button>
    </main>
  );
}

/* O que está incluído — traduzido da referência (4 itens) + entrega no WhatsApp */
const included = [
  {
    title: "Foto Transformada em Vídeo",
    text: "Transforme uma única imagem em uma memória em movimento, cheia de expressão",
  },
  {
    title: "Compartilhe com Quem Você Ama",
    text: "Baixe e compartilhe uma animação em alta qualidade feita a partir da sua foto",
  },
  {
    title: "Vários Estilos de Animação",
    text: "Escolha entre gestos como acenar, abraçar, beijar, caminhar e muito mais",
  },
  {
    title: "Receba no WhatsApp",
    text: "Seu vídeo pronto chega direto no seu WhatsApp — é só baixar e compartilhar",
  },
];

const checkoutReviews = [
  {
    name: "Maya J.",
    city: "São Paulo, SP",
    text: "É absolutamente incrível! Eu nunca esperei que ficasse tão real! Estou completamente impressionada!",
    photo: reviewMaya,
  },
  {
    name: "Sofia B.",
    city: "Rio de Janeiro, RJ",
    text: "Animei uma foto da minha avó que já faleceu. Senti como se ela tivesse sorrido para mim mais uma vez.",
    photo: reviewSofia,
  },
  {
    name: "David K.",
    city: "Salvador, BA",
    text: "Fiquei muito impressionado com uma das imagens que fizemos com um \"movimento surpresa\" no RevivaFotos. Já estou ansioso para criar mais!",
    photo: reviewDavid,
  },
];

/* Selo de método de pagamento no estilo "cartão" da referência */
function PayBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center justify-center h-9 min-w-[52px] px-3 rounded-xl bg-[#EEEBE3]">
      {children}
    </span>
  );
}

function PixIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className}>
      <rect x="9" y="9" width="14" height="14" rx="3.5" transform="rotate(45 16 16)" fill="#32BCAD" />
    </svg>
  );
}

const LAUNCH_OFFER_MS = 15 * 60 * 1000; // 15 minutos — timer real, não decorativo

function useLaunchOfferTimer() {
  const [msLeft, setMsLeft] = useState(0);

  // Reinicia do zero sempre que essa etapa é montada (não persiste entre visitas)
  useEffect(() => {
    const expiresAt = Date.now() + LAUNCH_OFFER_MS;

    const tick = () => setMsLeft(Math.max(0, expiresAt - Date.now()));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const totalSeconds = Math.ceil(msLeft / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return { expired: msLeft <= 0, minutes, seconds };
}

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatCpf(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function CheckoutStep({
  image,
  styleId,
  promoCode,
}: {
  image: string | null;
  styleId: string | null;
  promoCode: string | null;
}) {
  const [selected, setSelected] = useState(
    PACKAGES.find((p) => p.highlight)?.id ?? PACKAGES[0].id,
  );
  const pkg = PACKAGES.find((p) => p.id === selected)!;
  const { expired, minutes, seconds } = useLaunchOfferTimer();
  const activeCoupon = promoCode ? COUPONS[promoCode.toUpperCase()] : undefined;
  const priceOf = (p: (typeof PACKAGES)[number]) =>
    applyCoupon(expired ? p.expiredCents : p.launchCents, promoCode);
  const pricingRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  // Modal de checkout — abre ao clicar no CTA, com etapas "Identificação" → "Pagamento"
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPage, setModalPage] = useState<1 | 2>(1);

  // Dados do cliente — necessários pro Appmax (cliente/Pix) e pra saber pra qual WhatsApp enviar o vídeo
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pix, setPix] = useState<{
    orderId: string;
    qrCode: string;
    pixCopyPaste: string;
    expiresAt: string | null;
  } | null>(null);
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pixSecondsLeft, setPixSecondsLeft] = useState<number | null>(null);

  // Método de pagamento e dados do cartão
  const [payMethod, setPayMethod] = useState<"PIX" | "CREDIT_CARD">("PIX");
  const [cardForm, setCardForm] = useState({
    holderName: "",
    number: "",
    expiryMonth: "",
    expiryYear: "",
    ccv: "",
  });

  // Countdown de expiração do Pix — calculado a partir do horário real devolvido pela Appmax
  useEffect(() => {
    if (!pix?.expiresAt || paid) return;
    const expiresAtMs = new Date(pix.expiresAt).getTime();
    if (Number.isNaN(expiresAtMs)) return;
    const tick = () => setPixSecondsLeft(Math.max(0, Math.round((expiresAtMs - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [pix, paid]);

  const formatCountdown = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyCta(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Faz polling do status do pagamento assim que o Pix é gerado
  useEffect(() => {
    if (!pix || paid) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${pix.orderId}/status`);
        const data = await res.json();
        if (data.status === "paid") {
          setPaid(true);
          clearInterval(interval);
        }
      } catch {
        // ignora falha pontual de rede, tenta de novo no próximo tick
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [pix, paid]);

  const handlePixCheckout = async () => {
    if (pix) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, ""),
          cpf: cpf.replace(/\D/g, ""),
          packageId: selected,
          styleId,
          image,
          promoCode,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Não foi possível gerar o Pix. Tente novamente.");
      }
      const data = await res.json();
      setPix({
        orderId: data.orderId,
        qrCode: data.qrCode,
        pixCopyPaste: data.pixCopyPaste,
        expiresAt: data.expiresAt ?? null,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erro inesperado. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCardCheckout = async () => {
    const cardDigits = cardForm.number.replace(/\D/g, "");
    if (!cardForm.holderName.trim()) return setFormError("Informe o nome impresso no cartão.");
    if (cardDigits.length < 13) return setFormError("Número do cartão inválido.");
    if (!cardForm.expiryMonth || !cardForm.expiryYear) return setFormError("Informe a validade do cartão.");
    if (cardForm.ccv.length < 3) return setFormError("CVV inválido.");
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, ""),
          cpf: cpf.replace(/\D/g, ""),
          packageId: selected,
          styleId,
          image,
          promoCode,
          card: { ...cardForm, number: cardDigits },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Cartão recusado. Verifique os dados.");
      }
      setPaid(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erro inesperado. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  // "Tela de resultado" = Pix aguardando/pago OU cartão aprovado — esconde stepper/resumo/form
  const onResultScreen = paid || !!pix;

  return (
    <>
      {/* Cabeçalho da etapa de checkout: logo sozinha na 1ª linha,
          timer + CTA na 2ª linha, linha verde só depois de tudo — como na referência */}
      <header className="px-4 sm:px-6 md:px-10 pt-5 pb-4 md:pb-5 border-b-2 border-forest bg-cream">
        <span className="block text-center font-display text-2xl sm:text-3xl font-semibold text-forest">
          revivafotos
        </span>
        <div className="mt-4 flex items-center justify-center gap-4 sm:gap-8">
          <button
            onClick={() =>
              pricingRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              })
            }
            className="rounded-full bg-forest text-cream text-sm sm:text-lg font-semibold px-3.5 sm:px-5 py-2 sm:py-2.5 whitespace-nowrap hover:bg-forest-light transition-colors"
          >
            {expired ? "Ver Preços" : "Oferta Especial"}
          </button>
          <div className="text-left min-w-0">
            {expired ? (
              <p className="text-sm sm:text-lg font-semibold text-forest/50 whitespace-nowrap">
                Oferta expirada
              </p>
            ) : (
              <>
                <p className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-forest leading-none tabular-nums whitespace-nowrap">
                  {minutes} : {seconds}
                </p>
                <div className="flex gap-2 sm:gap-4 text-[9px] sm:text-xs font-semibold uppercase text-forest/50 mt-1 whitespace-nowrap">
                  <span>Minutos</span>
                  <span>Segundos</span>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-lg md:max-w-2xl mx-auto px-6 py-10 text-center">
      {/* Continuidade: a prévia borrada esperando o desbloqueio */}
      <div className="flex justify-center">
        {image ? (
          <img
            src={image}
            alt="Prévia borrada"
            className="w-40 rounded-xl blur-md select-none pointer-events-none"
          />
        ) : (
          <div className="w-40 h-28 rounded-xl bg-forest/10 blur-sm" />
        )}
      </div>

      <h1 className="mt-6 font-display text-2xl md:text-3xl font-semibold text-forest">
        Desbloqueie Seu Momento Vivo — Agora
      </h1>

      {/* O que está incluído */}
      <h2 className="mt-8 font-display text-xl font-semibold text-forest">
        O que está incluído?
      </h2>
      <ul className="mt-4 space-y-3 text-left">
        {included.map((item) => (
          <li key={item.title} className="flex gap-2.5">
            <span className="text-forest font-bold">✓</span>
            <div>
              <p className="text-sm font-semibold text-forest">{item.title}</p>
              <p className="text-xs text-black">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>

      {/* Cupom estilo "ticket" — timer real (15min), preços sobem quando expira */}
      <div className="relative mt-8 rounded-2xl bg-cream-dark px-5 pt-4 pb-4 text-left overflow-hidden">
        {/* Título: ícone de ticket + frase em uma linha */}
        <p className="flex items-center gap-2.5 text-[15px] font-bold text-[#1c1c1c] whitespace-nowrap">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1c1c1c]">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
              <path
                d="M4 9 V6.5 A1.5 1.5 0 0 1 5.5 5 H18.5 A1.5 1.5 0 0 1 20 6.5 V9 a2 2 0 0 0 0 6 v2.5 A1.5 1.5 0 0 1 18.5 19 H5.5 A1.5 1.5 0 0 1 4 17.5 V15 a2 2 0 0 0 0-6 Z"
                fill="white"
              />
              <path
                d="M9.2 14.8 L14.8 9.2"
                stroke="#1c1c1c"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="9.6" cy="9.8" r="1.1" fill="#1c1c1c" />
              <circle cx="14.4" cy="14.2" r="1.1" fill="#1c1c1c" />
            </svg>
          </span>
          {activeCoupon ? `Cupom ${activeCoupon.label} aplicado!` : "Seu código promocional foi aplicado!"}
        </p>

        {/* Divisor com os recortes de ticket nas laterais */}
        <div className="relative mt-3 mb-4">
          <div className="border-t border-forest/40" />
          <span className="absolute -left-[30px] top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-cream" />
          <span className="absolute -right-[30px] top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-cream" />
        </div>

        {/* Código + timer em uma linha */}
        <div className="flex items-stretch gap-3">
          <div className="flex-1 flex items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 text-sm text-[#6b6b6b]">
            <span>✓</span>
            {promoCode ? promoCode.toUpperCase() : "reviva_1340"}
          </div>
          {expired ? (
            <div className="flex items-center rounded-lg bg-[#e3e0d8] px-5 text-sm font-semibold text-[#8a8a8a]">
              Expirado
            </div>
          ) : (
            <div className="rounded-lg bg-forest text-cream px-4 py-1.5 text-center min-w-[96px]">
              <p className="font-bold text-xl leading-none tabular-nums">
                {minutes} : {seconds}
              </p>
              <p className="text-[8px] font-semibold uppercase tracking-wider mt-1">
                Minutos&nbsp;&nbsp;Segundos
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Pacotes — compra única, com ancoragem e preço por foto */}
      <div ref={pricingRef} className="mt-8 flex flex-col gap-3 text-left">
        {PACKAGES.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelected(p.id)}
            className={`relative rounded-xl2 border-2 bg-white px-5 py-4 text-left transition-colors ${
              selected === p.id ? "border-red-400" : "border-forest/10"
            }`}
          >
            {p.badge && (
              <span
                className={`absolute -top-3 right-4 rounded-full px-3 py-0.5 text-[10px] font-bold ${
                  p.highlight
                    ? "bg-gold text-forest"
                    : "bg-red-400 text-white"
                }`}
              >
                {p.badge}
              </span>
            )}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full border-2 text-[10px] ${
                    selected === p.id
                      ? "border-red-400 bg-red-400 text-white"
                      : "border-forest/20 bg-white"
                  }`}
                >
                  {selected === p.id && "✓"}
                </span>
                <div>
                  <p className="font-bold text-forest">{p.label}</p>
                  <p className="text-[11px] text-forest/50">{p.description}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-forest/40 line-through">
                  {formatBRL(p.anchorCents)}
                </p>
                <p className="text-lg font-bold text-forest">
                  {formatBRL(priceOf(p))}
                </p>
                {p.photoCount > 1 && (
                  <p className="text-[11px] text-forest/50">
                    {perPhoto(priceOf(p), p.photoCount)} por foto
                  </p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* CTA — abre o modal de checkout (identificação → pagamento), como no padrão de referência */}
      <button
        ref={ctaRef}
        onClick={() => setModalOpen(true)}
        className="mt-6 w-full rounded-full bg-gold text-forest text-lg font-bold py-4 hover:brightness-95 transition-all"
      >
        ESCOLHER MEU PLANO
      </button>

      {/* CTA fixo — aparece quando o botão original sai de vista, rolando com a tela */}
      {showStickyCta && (
        <div className="fixed bottom-4 left-0 right-0 z-50 px-4">
          <button
            onClick={() => setModalOpen(true)}
            className="mx-auto block w-full max-w-lg rounded-full bg-gold text-forest text-lg font-bold py-4 shadow-lg hover:brightness-95 transition-all"
          >
            ESCOLHER MEU PLANO
          </button>
        </div>
      )}

      {/* Garantia — estilo da referência (7 dias em vez de 30) */}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-forest">
        <span className="text-green-600">✓</span>
        Compra segura e 7 dias de garantia de reembolso
      </p>

      {/* Métodos de pagamento — cartões no estilo da referência, Pix primeiro */}
      <div className="mt-4 flex justify-center items-center gap-2.5">
        <PayBadge>
          {/* Pix */}
          <svg viewBox="0 0 32 32" className="h-5 w-5">
            <rect
              x="9"
              y="9"
              width="14"
              height="14"
              rx="3.5"
              transform="rotate(45 16 16)"
              fill="#32BCAD"
            />
          </svg>
          <span className="ml-1 text-sm font-bold text-[#32BCAD]">Pix</span>
        </PayBadge>
        {/* Visa e Mastercard — SVGs oficiais, já vêm com o fundo do cartão embutido */}
        <img src={visaLogo} alt="Visa" className="h-9" />
        <img src={mastercardLogo} alt="Mastercard" className="h-9" />
      </div>

      {/* Carrossel automático — largura total no desktop (quebra o max-w-lg do main) */}
      <div className="mt-14 md:mt-24 -mx-6 md:mx-0 md:relative md:left-1/2 md:w-screen md:-translate-x-1/2">
        <h2 className="font-display text-2xl md:text-4xl font-semibold text-forest px-6">
          Veja como suas memórias podem ganhar vida
          <br className="hidden sm:block" /> — a poucos cliques de distância
        </h2>
        <div className="mt-8 md:mt-10 overflow-hidden">
          <div className="flex w-max gap-4 md:gap-6 animate-marquee">
            {[...Array(2)].map((_, dup) =>
              marqueeVideos.map((item, i) => (
                <div
                  key={`${dup}-${i}`}
                  className="relative w-56 sm:w-72 lg:w-96 aspect-square rounded-2xl overflow-hidden bg-forest/10 shadow-lg shrink-0"
                >
                  <video
                    src={item.depois}
                    className="w-full h-full object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                  />
                </div>
              )),
            )}
          </div>
        </div>
      </div>

      {/* Seção de reviews — "What Our Users Say About Their Magical Moments" */}
      <div className="mt-14 md:mt-24">
        <h2 className="font-display text-2xl md:text-4xl font-semibold text-forest">
          O Que Nossos Usuários Dizem Sobre Seus Momentos Mágicos
        </h2>
        <div className="mt-6 flex flex-col gap-4">
          {checkoutReviews.map((r, i) => (
            <div
              key={i}
              className="rounded-xl2 bg-cream-dark p-5 flex gap-4 text-left items-stretch"
            >
              <div className="w-24 self-stretch rounded-xl shrink-0 overflow-hidden">
                <img src={r.photo} alt={r.name} className="w-full h-full object-cover object-top" />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-base font-semibold text-forest">
                      {r.name}
                    </p>
                    <p className="text-xs text-forest/50">{r.city}</p>
                  </div>
                  <span className="flex gap-0.5 text-gold text-sm leading-none">
                    {[0, 1, 2, 3, 4].map((s) => (
                      <span key={s}>★</span>
                    ))}
                  </span>
                </div>
                <p className="mt-2 text-sm italic text-black">
                  {r.text}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-forest">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-white text-[9px]">
                    ✓
                  </span>
                  Usuário verificado
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      </main>

      {/* ── Modal de checkout — Identificação → Pagamento, no padrão de referência ── */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
            style={{ background: "rgba(0,0,0,0.55)" }}
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              transition={{ duration: 0.32, ease: "easeOut" }}
              className="bg-white w-full sm:max-w-xl sm:rounded-2xl rounded-t-3xl shadow-2xl max-h-[95vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Barra superior */}
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-forest/10 flex-shrink-0">
                <div className="flex items-center gap-3">
                  {!onResultScreen && modalPage === 2 ? (
                    <button
                      onClick={() => setModalPage(1)}
                      className="flex items-center gap-1 text-sm text-forest/60 hover:text-forest transition-colors font-medium"
                    >
                      ← Voltar
                    </button>
                  ) : (
                    <span className="font-display text-xl font-semibold text-forest">revivafotos</span>
                  )}
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="text-forest/40 hover:text-forest transition-colors p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Stepper */}
              {!onResultScreen && (
                <div className="px-6 pt-5 pb-2 flex-shrink-0">
                  <div className="relative flex justify-between items-start">
                    <div className="absolute top-4 left-4 right-4 h-0.5 bg-forest/10 rounded-full" />
                    <div
                      className="absolute top-4 left-4 h-0.5 rounded-full bg-forest transition-all duration-500"
                      style={{ width: modalPage === 2 ? "calc(100% - 2rem)" : "0%" }}
                    />
                    {["Identificação", "Pagamento"].map((label, i) => {
                      const stepNum = i + 1;
                      const isDone = modalPage > stepNum;
                      const isCurrent = modalPage === stepNum;
                      return (
                        <div key={label} className="flex flex-col items-center gap-2 relative z-10">
                          <div
                            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold transition-all duration-300 ${
                              isDone || isCurrent
                                ? "bg-forest text-cream"
                                : "bg-cream-dark text-forest/30"
                            }`}
                          >
                            {isDone ? "✓" : stepNum}
                          </div>
                          <span
                            className={`text-[11px] sm:text-sm font-semibold text-center leading-tight ${
                              isCurrent ? "text-forest" : isDone ? "text-forest" : "text-forest/30"
                            }`}
                          >
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Resumo do pedido */}
              {!onResultScreen && (
                <div className="mx-5 mt-3 mb-1 flex-shrink-0">
                  <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-cream-dark border border-forest/10">
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 bg-forest/10">
                      <span className="text-lg">🎬</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-forest/60 leading-relaxed">{pkg.label}</p>
                      <p className="text-sm sm:text-lg font-bold text-forest mt-1">{formatBRL(priceOf(pkg))}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Conteúdo scrollável */}
              <div className="flex-1 overflow-y-auto">
                <div className="px-5 py-5">
                  {/* Etapa 1 — Identificação */}
                  {!onResultScreen && modalPage === 1 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-lg sm:text-2xl font-display font-semibold text-forest">
                          Identifique-se
                        </h2>
                        <p className="text-sm sm:text-base text-forest/40 mt-0.5">
                          Seus dados para emissão do pedido
                        </p>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm sm:text-base font-medium text-forest mb-1.5">
                            Nome completo
                          </label>
                          <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="João Silva"
                            className="w-full border border-forest/15 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none focus:border-forest transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-sm sm:text-base font-medium text-forest mb-1.5">CPF</label>
                          <input
                            value={cpf}
                            onChange={(e) => setCpf(formatCpf(e.target.value))}
                            placeholder="000.000.000-00"
                            inputMode="numeric"
                            className="w-full border border-forest/15 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none focus:border-forest transition-all"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <label className="block text-sm sm:text-base font-medium text-forest">WhatsApp</label>
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-forest/10 text-forest">
                              📲 Você receberá o vídeo aqui
                            </span>
                          </div>
                          <input
                            value={phone}
                            onChange={(e) => setPhone(formatPhone(e.target.value))}
                            type="tel"
                            placeholder="(11) 99999-9999"
                            className="w-full border border-forest/15 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none focus:border-forest transition-all"
                          />
                        </div>
                      </div>
                      {formError && <p className="text-sm font-semibold text-red-500">{formError}</p>}
                    </div>
                  )}

                  {/* Etapa 2 — Pagamento */}
                  {!onResultScreen && modalPage === 2 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-lg sm:text-2xl font-display font-semibold text-forest">Pagamento</h2>
                        <p className="text-sm sm:text-base text-forest/40 mt-0.5">Escolha como prefere pagar</p>
                      </div>

                      {/* Tabs Pix / Cartão */}
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-forest/5">
                        {(["PIX", "CREDIT_CARD"] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setPayMethod(m)}
                            className={`flex items-center justify-center gap-2 py-3 rounded-lg text-base font-semibold transition-all duration-200 ${
                              payMethod === m ? "bg-white shadow-sm text-forest" : "text-forest/40 hover:text-forest/70"
                            }`}
                          >
                            {m === "PIX" ? <PixIcon className="h-5 w-5" /> : <span className="text-lg">💳</span>}
                            {m === "PIX" ? "Pix" : "Crédito"}
                          </button>
                        ))}
                      </div>

                      {payMethod === "PIX" && (
                        <div className="rounded-xl p-4 bg-cream-dark border border-forest/10">
                          <div className="flex items-start gap-3 mb-3">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-forest/10">
                              <PixIcon className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-semibold text-forest text-sm">Pix — Instantâneo</p>
                              <p className="text-xs text-forest/50 mt-0.5">QR Code gerado na próxima tela.</p>
                            </div>
                          </div>
                          <div className="space-y-2">
                            {["Funciona em qualquer banco 24h/7", "Aprovação em segundos", "Sem taxas adicionais"].map(
                              (t) => (
                                <div key={t} className="flex items-center gap-2">
                                  <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 bg-forest">
                                    <Check className="w-2.5 h-2.5 text-white" />
                                  </div>
                                  <span className="text-xs text-forest/70">{t}</span>
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      )}

                      {payMethod === "CREDIT_CARD" && (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-forest mb-1.5">Nome no cartão</label>
                            <input
                              value={cardForm.holderName}
                              onChange={(e) => setCardForm((f) => ({ ...f, holderName: e.target.value.toUpperCase() }))}
                              placeholder="JOÃO SILVA"
                              className="w-full border border-forest/15 rounded-xl px-4 py-3.5 text-base outline-none focus:border-forest transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-forest mb-1.5">Número do cartão</label>
                            <input
                              value={cardForm.number}
                              onChange={(e) => setCardForm((f) => ({ ...f, number: formatCardNumber(e.target.value) }))}
                              placeholder="0000 0000 0000 0000"
                              inputMode="numeric"
                              className="w-full border border-forest/15 rounded-xl px-4 py-3.5 text-base outline-none focus:border-forest transition-all"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <label className="block text-sm font-medium text-forest mb-1.5">Mês</label>
                              <input
                                value={cardForm.expiryMonth}
                                onChange={(e) =>
                                  setCardForm((f) => ({ ...f, expiryMonth: e.target.value.replace(/\D/g, "").slice(0, 2) }))
                                }
                                placeholder="MM"
                                inputMode="numeric"
                                className="w-full border border-forest/15 rounded-xl px-4 py-3.5 text-base outline-none focus:border-forest transition-all"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-forest mb-1.5">Ano</label>
                              <input
                                value={cardForm.expiryYear}
                                onChange={(e) =>
                                  setCardForm((f) => ({ ...f, expiryYear: e.target.value.replace(/\D/g, "").slice(0, 4) }))
                                }
                                placeholder="AAAA"
                                inputMode="numeric"
                                className="w-full border border-forest/15 rounded-xl px-4 py-3.5 text-base outline-none focus:border-forest transition-all"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-forest mb-1.5">CVV</label>
                              <input
                                value={cardForm.ccv}
                                onChange={(e) => setCardForm((f) => ({ ...f, ccv: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                                placeholder="123"
                                inputMode="numeric"
                                className="w-full border border-forest/15 rounded-xl px-4 py-3.5 text-base outline-none focus:border-forest transition-all"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {formError && <p className="text-sm font-semibold text-red-500">{formError}</p>}
                    </div>
                  )}

                  {/* Painel Pix */}
                  {pix && !paid && (
                    <div className="space-y-4">
                      {pixSecondsLeft !== null && (
                        <div
                          className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                            pixSecondsLeft > 300
                              ? "bg-forest/5 border border-forest/15"
                              : "bg-red-50 border border-red-200"
                          }`}
                        >
                          <span
                            className={`text-sm font-semibold ${pixSecondsLeft > 300 ? "text-forest" : "text-red-600"}`}
                          >
                            ⏱ Expira em
                          </span>
                          <span
                            className={`font-bold text-lg tabular-nums ${
                              pixSecondsLeft > 300 ? "text-forest" : "text-red-600"
                            }`}
                          >
                            {formatCountdown(pixSecondsLeft)}
                          </span>
                        </div>
                      )}

                      <div className="text-center">
                        <p className="font-display text-lg text-forest">Escaneie o QR Code</p>
                        <p className="text-sm text-forest/40 mt-0.5">ou copie o código abaixo</p>
                      </div>

                      <div className="flex justify-center">
                        <div className="w-52 h-52 p-3 bg-white border border-forest/15 rounded-2xl shadow-sm">
                          <img
                            src={`data:image/png;base64,${pix.qrCode}`}
                            alt="QR Code Pix"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl bg-cream-dark p-3 border border-forest/10">
                        <p className="text-xs font-mono text-forest/50 break-all leading-relaxed line-clamp-3">
                          {pix.pixCopyPaste}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(pix.pixCopyPaste);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 3000);
                        }}
                        className={`w-full py-4 rounded-2xl font-bold text-base transition-all duration-300 shadow-md ${
                          copied ? "bg-green-500 text-white" : "bg-gold text-forest hover:brightness-95"
                        }`}
                      >
                        {copied ? "✅ Copiado!" : "📋 Copiar código Pix"}
                      </button>

                      <div className="rounded-xl p-4 space-y-2.5 bg-cream-dark border border-forest/10">
                        <p className="text-xs font-bold uppercase tracking-wider text-forest/50 mb-1">Como pagar</p>
                        {["Abra o app do seu banco", "Vá em Pix → Pagar com código", "Cole o código e confirme"].map(
                          (step, i) => (
                            <div key={step} className="flex items-center gap-3">
                              <div className="w-5 h-5 rounded-full text-white text-xs font-bold flex items-center justify-center flex-shrink-0 bg-forest">
                                {i + 1}
                              </div>
                              <p className="text-sm text-forest/70">{step}</p>
                            </div>
                          ),
                        )}
                      </div>

                      <button
                        onClick={() => setPix(null)}
                        className="w-full text-center text-sm text-forest/40 hover:text-forest transition-colors py-1"
                      >
                        ← Voltar
                      </button>
                    </div>
                  )}

                  {/* Sucesso */}
                  {paid && (
                    <div className="flex flex-col items-center gap-5 py-8 text-center">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 15 }}
                        className="w-20 h-20 rounded-full flex items-center justify-center bg-forest/10"
                      >
                        <Check className="w-10 h-10 text-forest" />
                      </motion.div>
                      <div>
                        <p className="font-display text-2xl text-forest mb-2">Pagamento Aprovado! 🎉</p>
                        <p className="text-sm leading-relaxed text-forest/60">
                          Seu vídeo está sendo criado e chega automaticamente no seu WhatsApp em instantes.
                        </p>
                      </div>
                      <button
                        onClick={() => setModalOpen(false)}
                        className="w-full py-3 rounded-2xl font-bold text-sm text-forest/60 border border-forest/15"
                      >
                        Fechar
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Rodapé fixo — CTA */}
              {!onResultScreen && (
                <div className="flex-shrink-0 px-5 pt-3 pb-6 border-t border-forest/10 space-y-3 bg-white">
                  <button
                    onClick={() => {
                      if (modalPage === 1) {
                        if (!name.trim()) return setFormError("Informe seu nome completo.");
                        const cpfDigits = cpf.replace(/\D/g, "");
                        if (cpfDigits.length !== 11) return setFormError("CPF inválido — deve ter 11 dígitos.");
                        const phoneDigits = phone.replace(/\D/g, "");
                        if (phoneDigits.length < 10) return setFormError("WhatsApp inválido — informe DDD + número.");
                        setFormError(null);
                        setModalPage(2);
                      } else if (payMethod === "PIX") {
                        handlePixCheckout();
                      } else {
                        handleCardCheckout();
                      }
                    }}
                    disabled={submitting}
                    className="w-full py-4 sm:py-5 rounded-2xl font-bold text-base sm:text-lg text-forest transition-all duration-200 disabled:opacity-60 shadow-md bg-gold hover:brightness-95"
                  >
                    {submitting ? (
                      "⏳ Processando..."
                    ) : modalPage === 1 ? (
                      "Continuar →"
                    ) : payMethod === "PIX" ? (
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <PixIcon className="h-4 w-4" />
                        Gerar QR Code Pix
                      </span>
                    ) : (
                      `💳 Pagar ${formatBRL(priceOf(pkg))}`
                    )}
                  </button>
                  <div className="flex items-center justify-center gap-4 text-forest/40">
                    <div className="flex items-center gap-1">
                      <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="text-xs sm:text-sm">SSL Seguro</span>
                    </div>
                    <div className="w-px h-3 bg-forest/15" />
                    <div className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="text-xs sm:text-sm">Antifraude</span>
                    </div>
                    <div className="w-px h-3 bg-forest/15" />
                    <div className="flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="text-xs sm:text-sm">100% Seguro</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
