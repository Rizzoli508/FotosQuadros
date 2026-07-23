import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ANIMATION_STYLES } from "../lib/styles";

interface PhotosStatus {
  paid: boolean;
  photosReceived: number;
  photosNeeded: number;
  packageLabel: string;
  name: string;
}

type Step = "panel" | "upload" | "style" | "sent";

export default function UploadMorePhotos({ orderId }: { orderId: string }) {
  const [status, setStatus] = useState<PhotosStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("panel");

  const [image, setImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadStatus = async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/photos-status`);
      if (!res.ok) throw new Error("Pedido não encontrado.");
      setStatus(await res.json());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Erro ao carregar pedido.");
    }
  };

  useEffect(() => {
    loadStatus();
  }, [orderId]);

  const onFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const confirmPhoto = async () => {
    if (!image || !selectedStyle) return;
    setUploading(true);
    setUploadError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, styleId: selectedStyle }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Não foi possível enviar a foto.");
      }
      await loadStatus();
      setStep("sent");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Erro inesperado. Tente novamente.");
    } finally {
      setUploading(false);
    }
  };

  const backToPanel = () => {
    setImage(null);
    setSelectedStyle(null);
    setUploadError(null);
    setStep("panel");
  };

  if (loadError && !status) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center px-6 text-center">
        <div>
          <p className="font-display text-2xl text-forest mb-2">Ops!</p>
          <p className="text-black">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!status) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center">
        <p className="text-forest">Carregando...</p>
      </main>
    );
  }

  if (!status.paid) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center px-6 text-center">
        <div>
          <p className="font-display text-2xl text-forest mb-2">Pagamento pendente</p>
          <p className="text-black">
            Assim que o pagamento do seu pedido for confirmado, esse link libera o envio das fotos.
          </p>
        </div>
      </main>
    );
  }

  const missing = status.photosNeeded - status.photosReceived;
  const allComplete = missing <= 0;
  const slots = Array.from({ length: status.photosNeeded });
  const currentSlotNumber = status.photosReceived + 1;

  // ── Etapa: upload da foto — mesmo padrão visual do funil principal ──
  if (step === "upload") {
    return (
      <main className="min-h-screen bg-cream">
        <header className="px-6 py-5 border-b-2 border-forest bg-cream text-center relative">
          <button
            onClick={backToPanel}
            className="absolute left-6 top-1/2 -translate-y-1/2 text-sm text-forest font-medium"
          >
            ← Voltar
          </button>
          <span className="font-display text-xl font-semibold text-forest">revivafotos</span>
        </header>

        <div className="max-w-lg mx-auto px-6 py-12 text-center">
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-forest">
            Foto {currentSlotNumber} de {status.photosNeeded}
          </h1>
          <p className="mt-2 text-black">Envie a próxima foto do seu {status.packageLabel}.</p>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />

          {!image ? (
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
            </div>
          ) : (
            <>
              <div className="mt-8 rounded-xl2 border border-forest/15 bg-cream-dark px-6 py-8 flex flex-col items-center gap-3">
                <p className="font-semibold text-forest">Imagem selecionada</p>
                <div className="w-56 rounded-xl overflow-hidden bg-white shadow">
                  <img src={image} alt="Foto selecionada" className="w-full object-cover" />
                </div>
                <button onClick={() => setImage(null)} className="text-sm text-red-500">
                  Remover
                </button>
              </div>
              <button
                onClick={() => setStep("style")}
                className="mt-5 w-full rounded-full bg-forest text-cream font-semibold py-3.5 hover:bg-forest-light transition-colors"
              >
                Continuar
              </button>
            </>
          )}
        </div>
      </main>
    );
  }

  // ── Etapa: escolher a animação dessa foto ──
  if (step === "style") {
    return (
      <main className="min-h-screen bg-cream">
        <header className="px-6 py-5 border-b-2 border-forest bg-cream text-center relative">
          <button
            onClick={() => setStep("upload")}
            className="absolute left-6 top-1/2 -translate-y-1/2 text-sm text-forest font-medium"
          >
            ← Trocar foto
          </button>
          <span className="font-display text-xl font-semibold text-forest">revivafotos</span>
        </header>

        <main className="max-w-lg mx-auto px-6 py-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-forest/50">
            Foto {currentSlotNumber} de {status.photosNeeded}
          </p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-semibold text-forest">
            Como você quer dar vida a essa foto?
          </h1>

          <div className="mt-5 flex flex-col gap-2.5 text-left">
            {ANIMATION_STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedStyle(s.id)}
                className={`rounded-xl2 border px-5 py-2.5 text-left transition-colors ${
                  selectedStyle === s.id
                    ? "border-forest bg-cream-dark"
                    : "border-forest/15 bg-cream-dark hover:border-forest"
                }`}
              >
                <p className="text-forest font-medium">
                  {s.emoji} {s.title}
                </p>
                <p className="mt-0.5 text-xs text-black">{s.subtitle}</p>
              </button>
            ))}
          </div>

          {uploadError && (
            <p className="mt-4 text-sm font-semibold text-red-500 text-center">{uploadError}</p>
          )}

          <button
            onClick={confirmPhoto}
            disabled={!selectedStyle || uploading}
            className="mt-6 w-full rounded-full bg-gold text-forest text-lg font-bold py-4 hover:brightness-95 transition-all disabled:opacity-50"
          >
            {uploading ? "Enviando..." : "Confirmar esta foto"}
          </button>
        </main>
      </main>
    );
  }

  // ── Etapa: confirmação animada de que essa foto foi enviada com sucesso ──
  if (step === "sent") {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center px-6 text-center">
        <div className="max-w-md w-full">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-forest/10"
          >
            <span className="text-4xl text-forest">✓</span>
          </motion.div>
          <h1 className="mt-6 font-display text-2xl font-semibold text-forest">
            {allComplete ? "Última foto recebida!" : "Foto recebida!"}
          </h1>
          <p className="mt-2 text-black">
            {allComplete
              ? "Todas as fotos do seu pacote chegaram. Em alguns minutos você recebe os vídeos no seu WhatsApp."
              : "Em alguns minutos essa animação fica pronta. Continue enviando as próximas fotos quando quiser."}
          </p>
          <button
            onClick={() => {
              setImage(null);
              setSelectedStyle(null);
              setStep("panel");
            }}
            className="mt-8 w-full rounded-full bg-gold text-forest text-lg font-bold py-4 hover:brightness-95 transition-all"
          >
            OK
          </button>
        </div>
      </main>
    );
  }

  // ── Painel — visão geral dos slots do pacote ──
  return (
    <main className="min-h-screen bg-cream px-6 py-16">
      <div className="max-w-lg mx-auto text-center">
        <span className="font-display text-2xl font-semibold text-forest">revivafotos</span>

        {allComplete ? (
          <>
            <p className="mt-8 text-5xl">🎉</p>
            <h1 className="mt-4 font-display text-2xl font-semibold text-forest">
              Todas as fotos recebidas!
            </h1>
            <p className="mt-2 text-black">
              Seu {status.packageLabel} está sendo preparado com carinho. Assim que os vídeos ficarem
              prontos, mandamos tudo no seu WhatsApp.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-8 font-display text-2xl font-semibold text-forest">
              Olá, {status.name.split(" ")[0]}!
            </h1>
            <p className="mt-2 text-black">
              Seu {status.packageLabel} está confirmado. Envie cada foto e escolha a animação dela —
              pode ser diferente em cada uma.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {slots.map((_, i) => {
                const isFilled = i < status.photosReceived;
                const isNextEmpty = i === status.photosReceived;
                return (
                  <div
                    key={i}
                    className={`w-24 aspect-square rounded-xl2 border-2 flex flex-col items-center justify-center gap-1 ${
                      isFilled
                        ? "border-forest bg-forest text-cream"
                        : isNextEmpty
                          ? "border-forest/40 bg-white"
                          : "border-forest/10 bg-white/50 opacity-50"
                    }`}
                  >
                    <span
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        isFilled ? "bg-cream text-forest" : "bg-forest/10 text-forest/40"
                      }`}
                    >
                      {isFilled ? "✓" : i + 1}
                    </span>
                    <span className={`text-[11px] font-medium ${isFilled ? "text-cream" : "text-forest/50"}`}>
                      {isFilled ? "Enviada" : isNextEmpty ? "Sua vez" : "—"}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => setStep("upload")}
              className="mt-8 w-full rounded-full bg-gold text-forest text-lg font-bold py-4 hover:brightness-95 transition-all"
            >
              Enviar foto {currentSlotNumber}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
