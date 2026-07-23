/* Preços centralizados — ajustar aqui durante o teste de tráfego pago.
   anchorCents = preço "cheio" (âncora, sempre riscado).
   launchCents = preço de lançamento, válido enquanto o timer não expira (valores originais aprovados).
   expiredCents = preço depois que o timer zera (desconto menor, mas ainda real). */
export const PACKAGES = [
  {
    id: "single",
    label: "1 Foto Animada",
    description: "1 vídeo em alta qualidade",
    photoCount: 1,
    anchorCents: 4990,
    launchCents: 100, // TESTE — voltar pra 2990 antes de lançar
    expiredCents: 3990,
    badge: null as string | null,
    highlight: false,
  },
  {
    id: "trio",
    label: "3 Fotos Animadas",
    description: "3 vídeos em alta qualidade",
    photoCount: 3,
    anchorCents: 14970,
    launchCents: 100, // TESTE — voltar pra 5990 antes de lançar
    expiredCents: 7990,
    badge: "MAIS POPULAR",
    highlight: true,
  },
  {
    id: "album",
    label: "Álbum da Família — 6 Fotos",
    description: "6 vídeos em alta qualidade",
    photoCount: 6,
    anchorCents: 29940,
    launchCents: 100, // TESTE — voltar pra 9990 antes de lançar
    expiredCents: 12990,
    badge: "MELHOR VALOR",
    highlight: false,
  },
];

/* Cupons válidos — chave é o código (maiúsculo), valor é o desconto extra em cima do preço
   de lançamento. Usado tanto no front (exibição) quanto no back (cálculo real da cobrança). */
export const COUPONS: Record<string, { discountPercent: number; label: string }> = {
  REVIVA50: { discountPercent: 50, label: "50% OFF" },
};

export function applyCoupon(cents: number, couponCode?: string | null): number {
  const coupon = couponCode ? COUPONS[couponCode.toUpperCase()] : undefined;
  if (!coupon) return cents;
  return Math.round(cents * (1 - coupon.discountPercent / 100));
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function perPhoto(cents: number, photoCount: number): string {
  return formatBRL(Math.round(cents / photoCount));
}
