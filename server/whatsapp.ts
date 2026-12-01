/**
 * whatsapp.ts
 * Envio de mensagens via Z-API, no mesmo padrão do RevivaFotos:
 *  - confere a resposta do Z-API (antes o erro passava em silêncio);
 *  - tenta de novo quando a falha é temporária (rede, 5xx, 429);
 *  - diz claramente quando o WhatsApp da instância está desconectado.
 */

export class WhatsappError extends Error {
  status?: number;
  notConnected: boolean;
  constructor(message: string, opts: { status?: number; notConnected?: boolean } = {}) {
    super(message);
    this.name = 'WhatsappError';
    this.status = opts.status;
    this.notConnected = !!opts.notConnected;
  }
}

export function normalizePhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.startsWith('55') ? digits : `55${digits}`;
}

function zapiConfig() {
  const { ZAPI_INSTANCE_ID, ZAPI_TOKEN, ZAPI_CLIENT_TOKEN, ZAPI_BASE_URL } = process.env;
  if (!ZAPI_INSTANCE_ID || !ZAPI_TOKEN || !ZAPI_CLIENT_TOKEN) {
    throw new WhatsappError('Z-API não configurado (ZAPI_INSTANCE_ID/ZAPI_TOKEN/ZAPI_CLIENT_TOKEN).');
  }
  const root = (ZAPI_BASE_URL || 'https://api.z-api.io').replace(/\/$/, '');
  return {
    base: `${root}/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}`,
    headers: { 'Content-Type': 'application/json', 'Client-Token': ZAPI_CLIENT_TOKEN },
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const NOT_CONNECTED_RE = /not connected|nao conectad|não conectad|disconnected|NOT_CONNECTED/i;

/** POST no Z-API com checagem de resposta e retentativa (2s, depois 6s). */
async function zapiPost(path: string, body: unknown, timeoutMs: number, attempts = 3): Promise<any> {
  const { base, headers } = zapiConfig();
  const waits = [2000, 6000];
  let lastErr: WhatsappError | null = null;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    let retryable = true;
    try {
      const res = await fetch(`${base}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text().catch(() => '');
      let json: any = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* resposta não-JSON */ }

      const notConnected = NOT_CONNECTED_RE.test(text);
      // Z-API às vezes responde 200 com { error: ... } — também é falha.
      if (res.ok && !(json && json.error)) return json ?? {};

      retryable = !notConnected && (res.status >= 500 || res.status === 429);
      lastErr = new WhatsappError(
        notConnected
          ? 'WhatsApp da instância Z-API desconectado — reconecte pelo QR Code no painel.'
          : `Z-API recusou ${path} (${res.status}): ${text.slice(0, 200)}`,
        { status: res.status, notConnected },
      );
    } catch (e: any) {
      lastErr = new WhatsappError(`Falha de rede ao chamar o Z-API (${path}): ${e?.message || e}`);
    }
    if (!retryable || attempt === attempts) break;
    await sleep(waits[attempt - 1] ?? 6000);
  }
  throw lastErr ?? new WhatsappError('Falha desconhecida no Z-API.');
}

export async function sendText(phone: string, message: string): Promise<void> {
  await zapiPost('/send-text', { phone: normalizePhone(phone), message }, 15_000);
}

/** `image` pode ser URL pública, data URL ou base64 puro (vira data URL JPEG). */
export async function sendImage(
  phone: string,
  image: string,
  opts: { caption?: string; viewOnce?: boolean } = {},
): Promise<void> {
  const normalized = /^(data:|https?:)/i.test(image) ? image : `data:image/jpeg;base64,${image}`;
  const body: Record<string, unknown> = { phone: normalizePhone(phone), image: normalized };
  if (opts.caption) body.caption = opts.caption;
  if (opts.viewOnce) body.viewOnce = true;
  await zapiPost('/send-image', body, 30_000);
}

/**
 * Mensagem com botão "copiar código" (send-button-otp da Z-API): o botão copia `code` para a área de
 * transferência — usado para o Pix copia e cola. Se a Z-API/WhatsApp não aceitar botões, lança erro
 * e quem chama deve mandar o código como texto normal.
 */
export async function sendCopyCodeButton(
  phone: string,
  message: string,
  code: string,
  buttonText = 'Copiar código Pix',
): Promise<void> {
  await zapiPost('/send-button-otp', { phone: normalizePhone(phone), message, code, buttonText }, 15_000, 1);
}

/** Número do próprio WhatsApp conectado na Z-API (o mesmo que envia os retratos). Cacheado. */
let ownPhoneCache: string | null = null;
export async function getOwnPhone(): Promise<string | null> {
  if (ownPhoneCache) return ownPhoneCache;
  try {
    const { base, headers } = zapiConfig();
    const res = await fetch(`${base}/device`, { headers, signal: AbortSignal.timeout(10_000) });
    const json: any = await res.json().catch(() => ({}));
    if (json?.phone) ownPhoneCache = String(json.phone).replace(/\D/g, '');
  } catch {}
  return ownPhoneCache;
}

/** Consulta (sem enviar nada) se o WhatsApp da instância está conectado. */
export async function getWhatsappStatus(): Promise<{ connected: boolean; detail?: string }> {
  try {
    const { base, headers } = zapiConfig();
    const res = await fetch(`${base}/status`, { headers, signal: AbortSignal.timeout(10_000) });
    const json: any = await res.json().catch(() => ({}));
    if (json?.connected === true) return { connected: true };
    return { connected: false, detail: json?.error || `HTTP ${res.status}` };
  } catch (e: any) {
    return { connected: false, detail: e?.message || String(e) };
  }
}
