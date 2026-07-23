/**
 * whatsapp.ts
 * Envio de mensagens via Z-API (mesma instância/conta usada no Retravium).
 */
function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function zapiConfig() {
  const { ZAPI_INSTANCE_ID, ZAPI_TOKEN, ZAPI_CLIENT_TOKEN } = process.env;
  if (!ZAPI_INSTANCE_ID || !ZAPI_TOKEN || !ZAPI_CLIENT_TOKEN) {
    throw new Error("Credenciais do Z-API não configuradas (ZAPI_INSTANCE_ID/ZAPI_TOKEN/ZAPI_CLIENT_TOKEN).");
  }
  return {
    base: `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}`,
    headers: { "Content-Type": "application/json", "Client-Token": ZAPI_CLIENT_TOKEN },
  };
}

export async function sendWhatsappText(phone: string, message: string): Promise<void> {
  const { base, headers } = zapiConfig();
  await fetch(`${base}/send-text`, {
    method: "POST",
    headers,
    body: JSON.stringify({ phone: normalizePhone(phone), message }),
    signal: AbortSignal.timeout(15_000),
  });
}

/** videoUrl precisa ser uma URL pública (Z-API não aceita vídeo em base64 direto). */
export async function sendWhatsappVideo(phone: string, videoUrl: string, caption: string): Promise<void> {
  const { base, headers } = zapiConfig();
  await fetch(`${base}/send-video`, {
    method: "POST",
    headers,
    body: JSON.stringify({ phone: normalizePhone(phone), video: videoUrl, caption }),
    signal: AbortSignal.timeout(30_000),
  });
}
