/**
 * capi.ts — avisa a Meta (API de Conversões) de cada venda confirmada, direto do servidor.
 *
 * Por quê: o evento Purchase do navegador só dispara se a pessoa ainda estiver com o site aberto
 * quando o Pix cai. Quem paga e fecha a página não era contado (01/12/2026: Meta viu 3 de 5 vendas),
 * e a campanha otimizava com dados errados.
 *
 * Deduplicação: o navegador manda o mesmo event_id ("purchase-{pedido}"), então a Meta conta uma vez só.
 * Variáveis: META_PIXEL_ID (padrão: pixel "retravium" 2250865435718591) e META_CAPI_TOKEN
 * (gerado no Gerenciador de Eventos → pixel retravium → Configurações → API de Conversões).
 */
import crypto from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'retravium-orders';
const sha = (v: string) => crypto.createHash('sha256').update(v.trim().toLowerCase()).digest('hex');

export type CapiContext = {
  fbp?: string; fbc?: string; ip?: string; ua?: string; sourceUrl?: string;
  email?: string; phone?: string; name?: string;
};

export function setupCapi(supabase: SupabaseClient) {
  const PB = () => supabase.storage.from(BUCKET);

  /** Guarda os dados de rastreio do pedido (no momento do checkout) para usar quando o pagamento confirmar. */
  async function saveContext(orderId: number, c: CapiContext) {
    await PB().upload(`capi/${orderId}.json`, Buffer.from(JSON.stringify(c)), { contentType: 'application/json', upsert: true, cacheControl: '0' }).catch(() => {});
  }

  async function sendPurchase(orderId: number, value: number, contentName: string) {
    const pixel = process.env.META_PIXEL_ID || '2250865435718591';
    const token = process.env.META_CAPI_TOKEN;
    if (!token) { console.log(`[CAPI] META_CAPI_TOKEN não configurado — compra ${orderId} não enviada pelo servidor.`); return; }
    let c: CapiContext = {};
    try {
      const { data } = await PB().download(`capi/${orderId}.json`);
      if (data) c = JSON.parse(await data.text());
    } catch {}
    const digits = (c.phone || '').replace(/\D/g, '');
    const phone = digits ? (digits.startsWith('55') ? digits : `55${digits}`) : '';
    const [fn, ...rest] = (c.name || '').trim().split(/\s+/);
    const ln = rest.length ? rest[rest.length - 1] : '';
    const user_data: Record<string, unknown> = { external_id: [sha(String(orderId))] };
    if (c.email && !/@cliente\.retravium\.com$/i.test(c.email)) user_data.em = [sha(c.email)];
    if (phone) user_data.ph = [sha(phone)];
    if (fn) user_data.fn = [sha(fn)];
    if (ln) user_data.ln = [sha(ln)];
    if (c.fbp) user_data.fbp = c.fbp;
    if (c.fbc) user_data.fbc = c.fbc;
    if (c.ip) user_data.client_ip_address = c.ip;
    if (c.ua) user_data.client_user_agent = c.ua;
    user_data.country = [sha('br')];

    const body = {
      data: [{
        event_name: 'Purchase',
        event_time: Math.floor(Date.now() / 1000),
        event_id: `purchase-${orderId}`,
        action_source: 'website',
        event_source_url: c.sourceUrl || 'https://retravium.com/',
        user_data,
        custom_data: { value, currency: 'BRL', content_name: contentName, content_type: 'product', order_id: String(orderId) },
      }],
      ...(process.env.META_CAPI_TEST_CODE ? { test_event_code: process.env.META_CAPI_TEST_CODE } : {}),
    };
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000),
      });
      const j: any = await r.json().catch(() => ({}));
      if (j?.events_received) console.log(`[CAPI] Compra ${orderId} enviada à Meta (R$ ${value}).`);
      else console.error(`[CAPI] Meta recusou a compra ${orderId}: ${JSON.stringify(j?.error || j).slice(0, 300)}`);
    } catch (e: any) {
      console.error(`[CAPI] Erro ao enviar compra ${orderId}:`, e.message);
    }
  }

  return { saveContext, sendPurchase };
}

/** Lê do pedido HTTP os dados que a Meta usa para casar a venda com o clique no anúncio. */
export function contextFromRequest(req: any): CapiContext {
  const b = req.body || {};
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const clip = (v: unknown, n = 300) => (typeof v === 'string' && v ? v.slice(0, n) : undefined);
  return {
    fbp: clip(b.fbp, 120), fbc: clip(b.fbc, 300), sourceUrl: clip(b.sourceUrl, 300),
    ip: fwd || req.ip, ua: clip(req.headers['user-agent'], 500),
    email: clip(b.email, 200), phone: clip(b.phone, 40), name: clip(b.name, 120),
  };
}
