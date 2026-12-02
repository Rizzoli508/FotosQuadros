import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

async function persistDelivery(orderId: number, imageBase64: string, phone: string, name: string, isPhysical: boolean) {
  try {
    const clean = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
    const imgBuffer = Buffer.from(clean, 'base64');
    const meta = Buffer.from(JSON.stringify({ phone, name, isPhysical }));
    await Promise.all([
      supabase.storage.from('portraits').upload(`deliveries/${orderId}.jpg`, imgBuffer, { contentType: 'image/jpeg', upsert: true }),
      supabase.storage.from('portraits').upload(`deliveries/${orderId}.json`, meta, { contentType: 'application/json', upsert: true, cacheControl: '0' }),
    ]);
    console.log(`[Delivery] Persistido no Supabase — orderId=${orderId}`);
  } catch (e: any) {
    console.error(`[Delivery] Erro ao persistir no Supabase:`, e.message);
  }
}

async function loadDeliveryFromSupabase(orderId: number): Promise<{ imageBase64: string; phone: string; name: string; isPhysical: boolean } | null> {
  try {
    const [imgRes, metaRes] = await Promise.all([
      supabase.storage.from('portraits').download(`deliveries/${orderId}.jpg`),
      supabase.storage.from('portraits').download(`deliveries/${orderId}.json`),
    ]);
    if (imgRes.error || metaRes.error || !imgRes.data || !metaRes.data) return null;
    const imageBase64 = Buffer.from(await imgRes.data.arrayBuffer()).toString('base64');
    const { phone, name, isPhysical } = JSON.parse(await metaRes.data.text());
    console.log(`[Delivery] Recuperado do Supabase — orderId=${orderId}`);
    return { imageBase64, phone, name, isPhysical: !!isPhysical };
  } catch {
    return null;
  }
}
import {
  appmaxGetOrCreateCustomer,
  appmaxCreateOrder,
  appmaxCreatePix,
  appmaxCreateBoleto,
  appmaxCreateCreditCard,
  appmaxGetOrderStatus,
} from "./appmax";
import {
  savePortrait,
  getPortrait,
  getPortraitPath,
  markPortraitSending,
  markPortraitSent,
  markPortraitSendFailed,
  cleanupOldPortraits,
  ensureBucket,
} from "./portraits";
import { generatePortraitOpenAI, generatePortraitCustom } from "./generate-openai";
import { appendOrderToSheet, ensureSheetHeaders } from "./sheets";
import { setupFunnel } from "./funnel";
import { setupSupport } from "./support";
import { setupCapi, contextFromRequest } from "./capi";
import { sendText, sendImage, sendCopyCodeButton, getWhatsappStatus, getOwnPhone, normalizePhone } from "./whatsapp";
import { randomBytes, timingSafeEqual } from "crypto";
import { PROMPTS } from "./generate";

const portraitCaption = (name?: string) =>
  `Olá ${name || ''}! 🎨\n\nSeu retrato está pronto! ✨\n\nQualquer dúvida é só falar aqui. 😊`.replace('Olá !', 'Olá!');

// Contato do pedido — guardado no Supabase para sobreviver a reinícios do servidor
type OrderContact = {
  orderId: number;
  phone: string;
  name: string;
  description: string;
  amount: number;
  createdAt: number;
  confirmedAt?: number; // preenchido quando o pagamento já foi tratado (evita mensagem em dobro)
};

// Preços atuais: 19 / 29 / 49 · RETRA30: 13 / 20 / 34 · VOLTA20: 15 / 23 / 39 (os antigos continuam aceitos por links já enviados)
const VALID_PRICES = new Set([19, 29, 49, 13, 20, 34, 15, 23, 39, 1, 69, 48, 55, 39, 49, 79, 89, 99, 119, 139, 159, 199, 219, 329, 349, 599, 9, 14, 27, 31, 63]);

function validatePrice(amount: number): boolean {
  return VALID_PRICES.has(Number(amount));
}

// R$ 1 só vale nos endereços de teste (localhost e *.up.railway.app) — no domínio real seria uma brecha.
function priceAllowedHere(amount: number, hostname: string): boolean {
  if (Number(amount) !== 1) return true;
  if (process.env.TEST_PRICES === '1') return true; // ⚠️ teste em produção: liga/desliga pela variável no Railway
  return /^(localhost|127\.0\.0\.1)$/.test(hostname) || hostname.endsWith('.up.railway.app');
}

// Quantos retratos o pedido dá direito. O valor decide; no teste de R$ 1 vale o que a descrição diz.
function creditsFor(amount: number, description: string): number {
  const a = Number(amount);
  if (a === 49 || a === 34 || a === 39 || a === 69 || a === 48 || a === 55 || a === 79 || a === 63) return 6; // cheio, RETRA30, VOLTA20 (+ preços antigos)
  if (a === 29 || a === 20 || a === 23 || a === 27 || a === 31) return 3;
  if (a === 1) {
    const m = /(\d)\s*retratos/i.exec(description || '');
    return m ? Math.min(6, Math.max(1, parseInt(m[1], 10))) : 1;
  }
  return 1;
}

// Retratos extras do pacote viram "unidades" de geração com id = pedido*100 + n (n = 1..5).
const EXTRA_BASE = 1e10;
const baseOrderId = (id: number) => (id >= EXTRA_BASE ? Math.floor(id / 100) : id);
const extraUnitId = (orderId: number, n: number) => orderId * 100 + n;
const publicBaseUrl = (req?: { protocol: string; get: (h: string) => string | undefined }) =>
  (process.env.PUBLIC_BASE_URL || (req ? `${req.protocol}://${req.get('host')}` : 'https://retravium.com')).replace(/\/$/, '');

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const funnel = setupFunnel(app, supabase);
  const capi = setupCapi(supabase);

  app.post(api.orders.create.path, async (req, res) => {
    try {
      const input = api.orders.create.input.parse(req.body);
      const order = await storage.createOrder(input);
      res.status(201).json(order);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // ── Lembretes de recompra — declarado aqui para estar disponível em todos os handlers ──
  const pendingReminders = new Map<number, {
    phone: string;
    name: string;
    pixCopyPaste: string;
    imageBase64?: string;
    sent: boolean;
  }>();

  // ── Entregas via webhook (pessoa recebe sem precisar estar no site) ─────────
  const deliveries = new Map<number, {
    imageBase64: string;
    phone: string;
    name: string;
    isPhysical: boolean;
    sent: boolean;
    createdAt: number;
  }>();

  setInterval(() => {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000; // 2 horas
    for (const [id, d] of deliveries) {
      if (d.createdAt < cutoff) deliveries.delete(id);
    }
  }, 30 * 60 * 1000);

  // Registra retrato + contato para entrega automática via webhook
  app.post('/api/deliveries/:orderId', async (req, res) => {
    const orderId = parseInt(req.params.orderId);
    const { imageBase64, phone, name, isPhysical } = req.body;
    if (!orderId || !imageBase64 || !phone) {
      return res.status(400).json({ message: 'orderId, imageBase64 e phone são obrigatórios.' });
    }
    deliveries.set(orderId, { imageBase64, phone, name: name || '', isPhysical: !!isPhysical, sent: false, createdAt: Date.now() });
    // Persiste no Supabase ANTES de responder — garante que sobrevive a restarts
    await persistDelivery(orderId, imageBase64, phone, name || '', !!isPhysical);
    // Guarda retrato no lembrete de recompra (se existir) para envio em visu única
    const reminder = pendingReminders.get(orderId);
    if (reminder) reminder.imageBase64 = imageBase64;
    return res.json({ ok: true });
  });

  // ── Contato do pedido (Supabase) ─────────────────────────────────────────────
  // Cópia em memória: o Storage às vezes devolve a versão antiga logo depois de sobrescrever
  const contactCache = new Map<number, OrderContact>();
  const phoneChanges = new Map<number, number>();

  async function saveOrderContact(c: OrderContact) {
    contactCache.set(c.orderId, c);
    if (c.phone) indexPhone(c.phone, c.orderId).catch(() => {});
    try {
      await supabase.storage.from('portraits').upload(
        `orders/${c.orderId}.json`,
        Buffer.from(JSON.stringify(c)),
        { contentType: 'application/json', upsert: true, cacheControl: '0' },
      );
    } catch (e: any) {
      console.error(`[Pedido] Erro ao salvar contato — orderId=${c.orderId}:`, e.message);
    }
  }

  // Índice telefone → pedidos (usado pelo atendente do WhatsApp para achar o pedido de quem manda mensagem)
  async function indexPhone(phone: string, orderId: number) {
    const p = `support/phones/${normalizePhone(phone)}.json`;
    let ids: number[] = [];
    try { const { data } = await supabase.storage.from(PRIVATE_BUCKET).download(p); if (data) ids = JSON.parse(await data.text()); } catch {}
    if (!ids.includes(orderId)) ids.push(orderId);
    await supabase.storage.from(PRIVATE_BUCKET).upload(p, Buffer.from(JSON.stringify(ids.slice(-20))), { contentType: 'application/json', upsert: true, cacheControl: '0' });
  }
  async function findOrdersByPhone(phone: string) {
    const norm = normalizePhone(phone);
    let ids: number[] = [];
    try { const { data } = await supabase.storage.from(PRIVATE_BUCKET).download(`support/phones/${norm}.json`); if (data) ids = JSON.parse(await data.text()); } catch {}
    if (!ids.length) {
      // Pedidos de antes do índice: procura entre os mais recentes
      const { data: files } = await supabase.storage.from('portraits').list('orders', { limit: 150, sortBy: { column: 'created_at', order: 'desc' } });
      const found: number[] = [];
      for (let i = 0; i < (files || []).length; i += 15) {
        await Promise.all((files || []).slice(i, i + 15).map(async (f) => {
          const id = parseInt(f.name, 10);
          if (!id) return;
          const c = await loadOrderContact(id);
          if (c?.phone && normalizePhone(c.phone) === norm) found.push(id);
        }));
      }
      ids = found;
      for (const id of found) indexPhone(norm, id).catch(() => {});
    }
    const out = [];
    for (const id of ids) { const c = await loadOrderContact(id); if (c) out.push(c); }
    return out.sort((a, b) => b.createdAt - a.createdAt);
  }

  async function loadOrderContact(orderId: number): Promise<OrderContact | null> {
    const cached = contactCache.get(orderId);
    if (cached) return cached;
    try {
      const { data, error } = await supabase.storage.from('portraits').download(`orders/${orderId}.json`);
      if (error || !data) return null;
      return JSON.parse(await data.text()) as OrderContact;
    } catch {
      return null;
    }
  }

  async function getDelivery(orderId: number) {
    let d = deliveries.get(orderId);
    if (!d) {
      const saved = await loadDeliveryFromSupabase(orderId);
      if (saved) {
        d = { ...saved, sent: false, createdAt: Date.now() };
        deliveries.set(orderId, d);
      }
    }
    return d;
  }

  // Envia o retrato registrado para o pedido. Se o Z-API falhar, tenta de novo em 2, 5 e 10 min.
  async function deliverPortrait(
    orderId: number,
    delivery: NonNullable<ReturnType<typeof deliveries.get>>,
    phone: string,
    name: string,
    attempt = 1,
  ): Promise<void> {
    if (delivery.sent) return;
    delivery.sent = true; // trava contra envio duplo enquanto envia
    try {
      await sendImage(phone, delivery.imageBase64, { caption: portraitCaption(name) });
      console.log(`[Entrega] Retrato enviado — orderId=${orderId}`);
      scheduleUpsell(phone, name);
    } catch (e: any) {
      delivery.sent = false; // libera nova tentativa
      const waits = [2, 5, 10].map((m) => m * 60_000);
      console.error(`[Entrega] Falha ao enviar (tentativa ${attempt}) — orderId=${orderId}: ${e.message}`);
      if (attempt <= waits.length) {
        setTimeout(() => { deliverPortrait(orderId, delivery, phone, name, attempt + 1).catch(() => {}); }, waits[attempt - 1]);
      } else {
        console.error(`[Entrega] Desisti — orderId=${orderId}. Reenvie manualmente.`);
      }
    }
  }

  // Pagamento aprovado: tratado UMA vez só, venha o aviso do webhook, da consulta do site ou do cartão.
  const paidInFlight = new Map<number, Promise<void>>();
  function handlePaid(orderId: number): Promise<void> {
    const running = paidInFlight.get(orderId);
    if (running) return running;
    // Mantém o pedido "tratado" na memória por 24h: se o Supabase estiver fora do ar e não der para
    // gravar o `confirmedAt`, um aviso atrasado da AppMax ainda não gera segunda confirmação.
    const p = handlePaidOnce(orderId);
    paidInFlight.set(orderId, p);
    setTimeout(() => paidInFlight.delete(orderId), 24 * 60 * 60 * 1000);
    return p;
  }

  async function handlePaidOnce(orderId: number): Promise<void> {
    // Trava criada uma única vez: vale entre reinícios e instâncias e não depende de reler arquivos.
    if (!(await claim(`paid-${orderId}`))) return;
    const contact = await loadOrderContact(orderId);
    deleteReminderFromSupabase(orderId); // cliente pagou: sem lembrete de Pix
    funnel.sidForOrder(orderId).then((sid) => { if (sid) funnel.record({ sid, step: 'pagou' }); });
    // Venda confirmada → Meta (API de Conversões), mesmo que a pessoa já tenha fechado o site
    if (contact && Number(contact.amount) > 1) capi.sendPurchase(orderId, Number(contact.amount), contact.description || '').catch(() => {});

    const delivery = await getDelivery(orderId);
    const phone = contact?.phone || delivery?.phone;
    const name = contact?.name || delivery?.name || '';
    if (!phone) {
      console.warn(`[Pago] orderId=${orderId} sem telefone registrado — nada a enviar.`);
      return;
    }

    const firstName = name.trim().split(' ')[0];
    // Pacote com mais de 1 retrato: manda o link pessoal para criar os outros (igual ao RevivaFotos)
    const genMeta = await loadGenMeta(orderId);
    const extras = Math.max(0, (genMeta?.credits || 1) - 1);
    const extraText = extras > 0 && genMeta
      ? `\n\nSeu pacote ainda tem *${extras} retrato${extras > 1 ? 's' : ''}* pra você criar. Escolha as fotos e o estilo por aqui, quando quiser:\n${publicBaseUrl()}/#proximo?orderId=${orderId}&token=${genMeta.token}`
      : '';
    // Confirmação na hora — não espera o retrato para avisar o cliente
    await sendText(
      phone,
      `Pagamento confirmado${firstName ? `, ${firstName}` : ''}! ✨\n\nSeu retrato está sendo preparado e chega aqui no WhatsApp em instantes.${extraText}`,
    ).catch((e) => console.error(`[Pago] Erro ao enviar confirmação — orderId=${orderId}:`, e.message));

    // Se o retrato já existe no servidor, entrega agora; senão o site entrega quando a geração terminar.
    if (delivery && !delivery.sent) {
      await deliverPortrait(orderId, delivery, phone, name);
    } else if (!delivery && (await loadGenMeta(orderId))) {
      // Nenhum retrato pronto, mas o pedido de geração foi guardado: gera no servidor e entrega.
      runGeneration(orderId).catch((e) => console.error(`[Geração] ${orderId}:`, e.message));
    }
  }

  // ── Geração do retrato no SERVIDOR ─────────────────────────────────────────────
  // O cliente manda a foto e o estilo junto com o pedido de pagamento. Quando a AppMax confirma o
  // pagamento (Pix ou cartão), o servidor gera o retrato e entrega no WhatsApp sozinho — mesmo que a
  // pessoa tenha fechado o site. As fotos ficam num bucket PRIVADO e são apagadas depois da geração.
  const PRIVATE_BUCKET = 'retravium-orders';
  const GEN_MAX_ATTEMPTS = 6;
  type GenMeta = {
    orderId: number;
    moldId: string;
    subStyle: string;
    finish: string;
    imageCount: number;
    token: string;
    status: 'queued' | 'generating' | 'generated' | 'delivered' | 'failed' | 'abandoned';
    attempts: number;
    createdAt: number;
    updatedAt: number;
    deliveredAt?: number;
    lastError?: string;
    notifiedDelay?: boolean;
    credits?: number; // quantos retratos o pedido dá direito (só no pedido principal)
  };
  const genMetaCache = new Map<number, GenMeta>();
  const PB = () => supabase.storage.from(PRIVATE_BUCKET);

  async function ensurePrivateBucket() {
    try {
      const { data } = await supabase.storage.listBuckets();
      if (!data?.some((b) => b.name === PRIVATE_BUCKET)) {
        await supabase.storage.createBucket(PRIVATE_BUCKET, { public: false });
        console.log(`[Supabase] Bucket privado "${PRIVATE_BUCKET}" criado.`);
      }
    } catch (e: any) {
      console.error('[Supabase] Erro ao garantir o bucket privado:', e.message);
    }
  }

  // O Supabase Storage às vezes devolve a versão ANTIGA de um arquivo sobrescrito por mais de um
  // minuto. Por isso nada aqui depende de "sobrescrever e reler": cada mudança de estado vira um
  // arquivo NOVO (nome com a hora) e o estado atual é o mais recente da listagem, que é consistente.
  async function saveGenMeta(m: GenMeta) {
    m.updatedAt = Date.now();
    genMetaCache.set(m.orderId, m);
    const name = `generations/${m.orderId}/state-${String(m.updatedAt).padStart(14, '0')}.json`;
    const r = await PB().upload(name, Buffer.from(JSON.stringify(m)), { contentType: 'application/json', upsert: false });
    if (r.error) console.error(`[Geração] Erro ao salvar estado do pedido ${m.orderId}:`, r.error.message);
    else pruneOldStates(m.orderId, name); // fire-and-forget
  }

  async function pruneOldStates(orderId: number, keep: string) {
    try {
      const { data } = await PB().list(`generations/${orderId}`, { limit: 100 });
      const old = (data || []).filter((f) => f.name.startsWith('state-') && `generations/${orderId}/${f.name}` !== keep).map((f) => `generations/${orderId}/${f.name}`);
      if (old.length > 3) await PB().remove(old.sort().slice(0, old.length - 3));
    } catch { /* ignora */ }
  }

  async function loadGenMeta(orderId: number): Promise<GenMeta | null> {
    const cached = genMetaCache.get(orderId);
    if (cached) return cached;
    try {
      const { data: files, error } = await PB().list(`generations/${orderId}`, { limit: 100 });
      if (error || !files) return null;
      const latest = files.filter((f) => f.name.startsWith('state-')).map((f) => f.name).sort().pop();
      if (!latest) return null;
      const { data, error: e2 } = await PB().download(`generations/${orderId}/${latest}`);
      if (e2 || !data) return null;
      const m = JSON.parse(await data.text()) as GenMeta;
      genMetaCache.set(orderId, m);
      return m;
    } catch {
      return null;
    }
  }

  // "Reivindica" uma ação: cria um arquivo uma única vez (nunca sobrescreve). Se já existir, outra
  // execução (ou o processo antes de um reinício) já cuidou — devolve false. Se o Storage falhar,
  // devolve true (melhor enviar do que perder), e as travas em memória evitam o repeteco no processo.
  async function claim(key: string): Promise<boolean> {
    try {
      const r = await supabase.storage.from('portraits').upload(`claims/${key}`, Buffer.from(String(Date.now())), {
        contentType: 'text/plain', upsert: false,
      });
      if (!r.error) return true;
      const msg = `${(r.error as any).statusCode || ''} ${r.error.message}`.toLowerCase();
      if (msg.includes('exist') || msg.includes('duplicate') || msg.includes('409')) return false;
      console.error(`[Claim] ${key}:`, r.error.message);
      return true;
    } catch {
      return true;
    }
  }

  async function isClaimed(key: string): Promise<boolean> {
    try {
      const { data } = await supabase.storage.from('portraits').list('claims', { search: key, limit: 5 });
      return !!data?.some((f) => f.name === key);
    } catch {
      return false;
    }
  }

  function validGeneration(g: any): { moldId: string; subStyle: string; finish: string; images: string[] } | null {
    if (!g || typeof g !== 'object') return null;
    const { moldId, subStyle, finish, images } = g;
    if (typeof moldId !== 'string' || !PROMPTS[moldId]) return null;
    const sub = PROMPTS[moldId][subStyle] ? subStyle : Object.keys(PROMPTS[moldId])[0];
    const fin = finish === 'color' ? 'color' : 'pb';
    if (!PROMPTS[moldId][sub]?.[fin]) return null;
    if (!Array.isArray(images) || images.length < 1 || images.length > 6) return null;
    let total = 0;
    for (const im of images) {
      if (typeof im !== 'string' || !/^data:image\/[a-z+.-]+;base64,/i.test(im)) return null;
      total += im.length;
    }
    if (total > 14_000_000) return null;
    return { moldId, subStyle: sub, finish: fin, images };
  }

  // Guarda fotos + estilo do pedido. Devolve o token do pedido (ou null se não conseguiu guardar —
  // nesse caso o site cai no modo antigo e gera pelo navegador).
  async function saveGeneration(orderId: number, raw: unknown, credits = 1): Promise<string | null> {
    const g = validGeneration(raw);
    if (!g) return null;
    const token = randomBytes(16).toString('hex');
    try {
      await Promise.all(g.images.map(async (im, i) => {
        const buf = Buffer.from(im.replace(/^data:image\/[a-z+.-]+;base64,/i, ''), 'base64');
        const r = await PB().upload(`generations/${orderId}/in-${i}.jpg`, buf, {
          contentType: 'image/jpeg', upsert: true, cacheControl: '0',
        });
        if (r.error) throw new Error(r.error.message);
      }));
      const now = Date.now();
      await saveGenMeta({
        orderId, moldId: g.moldId, subStyle: g.subStyle, finish: g.finish, imageCount: g.images.length,
        token, status: 'queued', attempts: 0, createdAt: now, updatedAt: now, credits,
      });
      return token;
    } catch (e: any) {
      console.error(`[Geração] Erro ao guardar o pedido ${orderId}:`, e.message);
      return null;
    }
  }

  async function loadInputImages(m: GenMeta): Promise<string[]> {
    const out: string[] = [];
    for (let i = 0; i < m.imageCount; i++) {
      const { data, error } = await PB().download(`generations/${m.orderId}/in-${i}.jpg`);
      if (error || !data) throw new Error(`foto ${i + 1} do pedido não encontrada`);
      out.push(`data:image/jpeg;base64,${Buffer.from(await data.arrayBuffer()).toString('base64')}`);
    }
    return out;
  }

  async function purgeGeneration(orderId: number) {
    try {
      const { data } = await PB().list(`generations/${orderId}`, { limit: 100 });
      const paths = (data || []).map((f) => `generations/${orderId}/${f.name}`);
      await PB().remove([...paths, `results/${orderId}.png`]);
    } catch { /* ignora */ }
    genMetaCache.delete(orderId);
  }

  // Aviso ao dono: vai para ALERT_PHONE ou, se não estiver definido, para o próprio WhatsApp da loja (o que envia os retratos).
  async function alertOwner(message: string) {
    const to = process.env.ALERT_PHONE || (await getOwnPhone());
    console.error(`[ALERTA] ${message}`);
    if (!to) return;
    await sendText(to, `⚠️ retravium: ${message}`).catch(() => {});
  }

  // Gera (se ainda não gerou) e entrega no WhatsApp. Uma execução por pedido por vez.
  const genInFlight = new Map<number, Promise<void>>();
  function runGeneration(orderId: number): Promise<void> {
    const running = genInFlight.get(orderId);
    if (running) return running;
    const p = generateAndDeliverOnce(orderId).finally(() => genInFlight.delete(orderId));
    genInFlight.set(orderId, p);
    return p;
  }

  async function generateAndDeliverOnce(orderId: number): Promise<void> {
    const meta = await loadGenMeta(orderId);
    if (!meta || meta.status === 'delivered' || meta.status === 'abandoned') return;
    const contact = await loadOrderContact(baseOrderId(orderId));
    const firstName = (contact?.name || '').trim().split(' ')[0];

    // 1) Gerar
    if (meta.status !== 'generated') {
      meta.status = 'generating';
      meta.attempts = (meta.attempts || 0) + 1;
      await saveGenMeta(meta);
      try {
        const images = await loadInputImages(meta);
        const out = await generatePortraitOpenAI(meta.moldId, meta.subStyle, meta.finish, images);
        const up = await PB().upload(`results/${orderId}.png`, Buffer.from(out.imageBase64, 'base64'), {
          contentType: 'image/png', upsert: true, cacheControl: '0',
        });
        if (up.error) throw new Error(`não consegui salvar o retrato: ${up.error.message}`);
        meta.status = 'generated';
        meta.lastError = undefined;
        await saveGenMeta(meta);
        // As fotos originais ficam guardadas (bucket privado) para refazer o retrato se o cliente reclamar;
        // a limpeza automática abaixo apaga a pasta inteira do pedido 3 dias depois.
        console.log(`[Geração] Retrato gerado — orderId=${orderId} (tentativa ${meta.attempts})`);
      } catch (e: any) {
        meta.status = 'failed';
        meta.lastError = String(e?.message || e).slice(0, 200);
        await saveGenMeta(meta);
        console.error(`[Geração] Falha — orderId=${orderId} tentativa ${meta.attempts}: ${meta.lastError}`);
        // Só no 1º retrato do pedido: nos extras do pack o cliente já recebeu a confirmação e está vendo a tela
        if (!meta.notifiedDelay && contact?.phone && orderId < EXTRA_BASE) {
          meta.notifiedDelay = true;
          await saveGenMeta(meta);
          await sendText(
            contact.phone,
            `Seu pagamento foi confirmado${firstName ? `, ${firstName}` : ''}! 🤍\n\nEstamos finalizando o seu retrato com carinho. Assim que ficar pronto, enviamos aqui mesmo.`,
          ).catch(() => {});
        }
        return; // o job de fundo tenta de novo
      }
    }

    // 2) Entregar
    if (!contact?.phone) {
      console.warn(`[Geração] orderId=${orderId} sem telefone — retrato pronto, mas não há para onde enviar.`);
      return;
    }
    try {
      const { data, error } = await PB().download(`results/${orderId}.png`);
      if (error || !data) throw new Error('retrato gerado não encontrado');
      const b64 = Buffer.from(await data.arrayBuffer()).toString('base64');
      // Só o 1º retrato leva a saudação; os extras do pacote vão sem texto (o aviso de quanto falta vem depois)
      await sendImage(contact.phone, `data:image/png;base64,${b64}`, orderId >= EXTRA_BASE ? {} : { caption: portraitCaption(contact.name) });
      meta.status = 'delivered';
      meta.deliveredAt = Date.now();
      await saveGenMeta(meta);
      console.log(`[Geração] Retrato entregue no WhatsApp — orderId=${orderId}`);
      scheduleUpsell(contact.phone, contact.name || '');
      if (orderId >= EXTRA_BASE) notifyRemainingCredits(baseOrderId(orderId), orderId % 100, contact.phone).catch(() => {});
    } catch (e: any) {
      console.error(`[Geração] Retrato pronto, mas o envio falhou — orderId=${orderId}: ${e.message}`);
      // fica como 'generated': o job de fundo tenta entregar de novo
    }
  }

  // Roda no job de fundo (a cada 2 min e no startup): retoma o que ficou pendente.
  async function processPendingGenerations() {
    try {
      const { data: files, error } = await PB().list('generations', { limit: 200 });
      if (error || !files) return;
      const now = Date.now();
      for (const f of files) {
        if (!/^\d+$/.test(f.name)) continue; // uma pasta por pedido
        const orderId = parseInt(f.name, 10);
        if (!orderId) continue;
        try {
          const meta = await loadGenMeta(orderId);
          if (!meta) continue;
          if (now - meta.createdAt > 3 * 24 * 60 * 60 * 1000) { await purgeGeneration(orderId); continue; } // limpeza
          if (meta.status === 'delivered' || meta.status === 'abandoned') continue;

          const contact = await loadOrderContact(baseOrderId(orderId));
          if (!(await isClaimed(`paid-${baseOrderId(orderId)}`))) {
            // Pagamento ainda não tratado: confere na AppMax (cobre aviso perdido e reinício do servidor)
            if (now - meta.createdAt < 60_000) continue;
            if (now - meta.createdAt > 48 * 60 * 60 * 1000) { await purgeGeneration(orderId); continue; } // nunca pagou
            if (now - meta.createdAt > 3 * 60 * 60 * 1000) continue; // Pix vencido: guarda as fotos para o link de retomada, sem consultar a AppMax
            if (await isOrderPaid(orderId)) handlePaid(orderId).catch((e) => console.error(`[Geração] handlePaid ${orderId}:`, e.message));
            continue;
          }

          const idle = now - meta.updatedAt;
          if (meta.status === 'generating' && idle < 5 * 60_000) continue; // ainda rodando
          if (meta.status === 'failed') {
            if (meta.attempts >= GEN_MAX_ATTEMPTS) {
              meta.status = 'abandoned';
              await saveGenMeta(meta);
              await alertOwner(`Pedido ${orderId} (${contact?.name || 'sem nome'}, ${contact?.phone || 'sem telefone'}) pago, mas o retrato falhou ${meta.attempts}x: ${meta.lastError || 'erro desconhecido'}. Gere e envie manualmente.`);
              if (contact?.phone) {
                const first = (contact.name || '').trim().split(' ')[0];
                await sendText(
                  contact.phone,
                  `Oi${first ? `, ${first}` : ''}! Tivemos um imprevisto ao finalizar o seu retrato 😔\n\nNossa equipe já foi avisada e está resolvendo o mais rápido possível. Assim que ficar pronto, enviamos aqui mesmo. Desculpe pela espera! 🤍`,
                ).catch(() => {});
              }
              continue;
            }
            if (idle < Math.min(meta.attempts, 5) * 2 * 60_000) continue; // espera crescente: 2, 4, 6, 8, 10 min
          }
          runGeneration(orderId).catch((e) => console.error(`[Geração] ${orderId}:`, e.message));
        } catch (e: any) {
          console.error(`[Geração] Erro ao processar ${f.name}:`, e.message);
        }
      }
    } catch (e: any) {
      console.error('[Geração] Erro ao listar pedidos pendentes:', e.message);
    }
  }

  // Webhook AppMax — dispara quando o pagamento é aprovado, mesmo com a pessoa fora do site
  app.post('/api/webhooks/appmax', async (req, res) => {
    res.json({ ok: true }); // responde na hora para a AppMax não retentar

    const body = req.body || {};
    // A AppMax manda formatos diferentes conforme o evento (campos soltos ou dentro de "data").
    const d = body.data || {};
    const orderId = parseInt(
      body.id || body.order_id || body.order?.id || d.id || d.order_id || d.order?.id || d.orders_id || 0, 10) || 0;
    const rawStatus = (body.status || body.order?.status || d.status || d.order?.status || '').toString().toUpperCase();
    const eventName = String(body.event || body.type || '');
    const isPaid = ['APPROVED', 'PAID', 'APROVADO', 'COMPLETE', 'COMPLETED', 'CAPTURED'].includes(rawStatus)
      || /paid|pago|approved|aprovad/i.test(eventName);

    console.log(`[Webhook AppMax] orderId=${orderId} status=${rawStatus} evento=${eventName} isPaid=${isPaid}`);
    if (!orderId) { console.log('[Webhook AppMax] corpo sem id de pedido:', JSON.stringify(body).slice(0, 400)); return; }
    if (!isPaid) return;

    // Nunca confia só no aviso: este endereço é público e qualquer um poderia mandar um POST falso.
    // Confere o status na própria AppMax (até 3 tentativas, caso o status demore alguns segundos).
    let confirmed = false;
    for (let attempt = 1; attempt <= 3 && !confirmed; attempt++) {
      confirmed = await isOrderPaid(orderId);
      if (!confirmed && attempt < 3) await new Promise((r) => setTimeout(r, 5000));
    }
    if (!confirmed) {
      console.warn(`[Webhook AppMax] orderId=${orderId} NÃO consta como pago na AppMax — aviso ignorado.`);
      return;
    }
    handlePaid(orderId).catch((e) => console.error(`[Webhook AppMax] Erro no pedido ${orderId}:`, e.message));
  });

  // ── Jobs de geração (evita timeout do proxy Railway) ─────────────────────
  const generateJobs = new Map<string, {
    status: 'pending' | 'done' | 'error';
    result?: { imageBase64: string; mimeType: string };
    error?: string;
    createdAt: number;
  }>();

  // Limpa jobs com mais de 30 minutos a cada 10 minutos
  setInterval(() => {
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [id, job] of generateJobs) {
      if (job.createdAt < cutoff) generateJobs.delete(id);
    }
  }, 10 * 60 * 1000);

  // ── Geração de retrato via fal.ai (teste) ────────────────────────────────
  app.post('/api/generate-fal', async (req, res) => {
    if (!process.env.FAL_KEY) return res.status(500).json({ message: 'FAL_KEY não configurada.' });
    const { moldId, subStyle = 'classico', finish = 'pb', images = [] } = req.body;
    if (!moldId) return res.status(400).json({ message: 'moldId é obrigatório.' });
    if (!Array.isArray(images) || images.length === 0) return res.status(400).json({ message: 'Envie pelo menos uma imagem.' });

    const { randomUUID } = await import('crypto');
    const jobId = randomUUID();
    generateJobs.set(jobId, { status: 'pending', createdAt: Date.now() });

    generatePortraitOpenAI(moldId, subStyle, finish, images)
      .then(result => generateJobs.set(jobId, { status: 'done', result, createdAt: Date.now() }))
      .catch(err => generateJobs.set(jobId, { status: 'error', error: err?.message || 'Erro fal.ai', createdAt: Date.now() }));

    return res.json({ jobId });
  });

  // ── Geração de retrato (inicia job e responde imediatamente) ─────────────
  // Aceita moldId (padrão) OU rawPrompt (pedido personalizado admin)
  app.post('/api/generate', async (req, res) => {
    const { moldId, subStyle = 'classico', finish = 'pb', images = [], rawPrompt } = req.body;
    if (!rawPrompt && !moldId) return res.status(400).json({ message: 'moldId ou rawPrompt é obrigatório.' });
    if (!Array.isArray(images) || images.length === 0) return res.status(400).json({ message: 'Envie pelo menos uma imagem.' });

    const { randomUUID } = await import('crypto');
    const jobId = randomUUID();
    generateJobs.set(jobId, { status: 'pending', createdAt: Date.now() });

    // Processa em background — não bloqueia a resposta HTTP
    const gen = rawPrompt
      ? generatePortraitCustom(rawPrompt as string, images)
      : generatePortraitOpenAI(moldId, subStyle, finish, images);

    gen
      .then(result => generateJobs.set(jobId, { status: 'done', result, createdAt: Date.now() }))
      .catch(err  => {
        const isTimeout = err?.name === 'TimeoutError' || (err?.message || '').includes('aborted');
        const message = isTimeout
          ? 'A geração demorou mais que o esperado. Tente novamente.'
          : (err?.message || 'Erro ao gerar retrato.');
        generateJobs.set(jobId, { status: 'error', error: message, createdAt: Date.now() });
      });

    return res.json({ jobId }); // responde em <100ms, sem risco de timeout
  });

  // ── Polling do status do job de geração ──────────────────────────────────
  // Modo teste (R$ 1 em qualquer endereço) — controlado pela variável TEST_PRICES no Railway
  app.get('/api/test-mode', (_req, res) => res.json({ testPrices: process.env.TEST_PRICES === '1' }));

  app.get('/api/generate/status/:jobId', (req, res) => {
    const job = generateJobs.get(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job não encontrado.' });
    if (job.status === 'pending') return res.json({ status: 'pending' });
    if (job.status === 'error')   return res.status(500).json({ status: 'error', message: job.error });
    return res.json({ status: 'done', ...job.result });
  });

  // ── Lembretes de recompra — funções e polling ────────────────────────────────
  // Salva lembrete no Supabase Storage
  async function saveReminderToSupabase(orderId: number, phone: string, name: string, pixCopyPaste: string) {
    try {
      const data = JSON.stringify({ orderId, phone, name, pixCopyPaste, createdAt: Date.now() });
      await supabase.storage.from('portraits').upload(
        `reminders/${orderId}.json`,
        Buffer.from(data),
        { contentType: 'application/json', upsert: true, cacheControl: '0' }
      );
      console.log(`[Reminder] Salvo no Supabase — orderId=${orderId}`);
    } catch (e: any) {
      console.error(`[Reminder] Erro ao salvar no Supabase:`, e.message);
    }
  }

  // Remove lembrete do Supabase (já enviado ou cliente pagou)
  async function deleteReminderFromSupabase(orderId: number) {
    try {
      await supabase.storage.from('portraits').remove([`reminders/${orderId}.json`]);
    } catch { /* ignora */ }
  }

  // Etapa 1 (≈5 min sem pagar): lembrete + código Pix + retrato em visualização única
  async function sendReminderMessages(orderId: number, phone: string, name: string, pixCopyPaste: string) {
    const firstName = (name || '').split(' ')[0];
    const intro = `Oi${firstName ? ` ${firstName}` : ''}! 👋\n\nSeu retrato está pronto e guardado aqui pra você. ✨\n\nPra receber, é só pagar o Pix: toque no botão abaixo para copiar o código e cole no app do seu banco. 👇`;
    try {
      // Botão "copiar código" (Z-API send-button-otp): a pessoa toca e o Pix copia e cola vai pra área de transferência
      await sendCopyCodeButton(phone, intro, pixCopyPaste);
    } catch (e: any) {
      // Botões não funcionaram nesse chat/conta: manda texto + código inteiro, como antes
      console.warn(`[Reminder] Botão de copiar indisponível (${e.message}) — enviando o código como texto. orderId=${orderId}`);
      await sendText(phone, intro.replace('toque no botão abaixo para copiar o código e cole no app do seu banco', 'copie o código da próxima mensagem e cole no app do seu banco'));
      await sendText(phone, pixCopyPaste);
    }
    console.log(`[Reminder] Lembrete 1 enviado — orderId=${orderId} phone=${normalizePhone(phone)}`);
  }

  // Pix expirado: link que retoma o pedido (fotos e estilo já guardados) com 20% OFF
  async function sendRecoveryMessage(orderId: number, phone: string, name: string) {
    const firstName = (name || '').split(' ')[0];
    const meta = await loadGenMeta(orderId);
    const link = meta ? `${publicBaseUrl()}/#retomar?orderId=${orderId}&token=${meta.token}&promo=VOLTA20` : '';
    const text = link
      ? `Oi${firstName ? ` ${firstName}` : ''}! 🤍\n\nVi que o Pix expirou e você não chegou a pagar. Sem problema — suas fotos e o estilo escolhido continuam salvos.\n\nPra facilitar, separei *20% OFF* só pra você continuar agora — o cupom já vem aplicado automaticamente:\n${link}`
      : `Oi${firstName ? ` ${firstName}` : ''}! 🤍\n\nVi que o Pix do seu retrato expirou e o pagamento não foi concluído. Sem problema — se ainda quiser receber, é só voltar ao site e gerar um novo código, leva um minutinho.`;
    await sendText(phone, text);
    console.log(`[Reminder] Lembrete 2 enviado — orderId=${orderId} phone=${normalizePhone(phone)}`);
  }


  // Memória local: o Storage às vezes devolve a versão antiga por alguns segundos depois de uma gravação.
  const reminderStageSeen = new Map<number, number>();
  const followupsSent = new Set<string>();

  type ReminderRecord = { orderId: number; phone: string; name: string; pixCopyPaste: string; createdAt: number; stage?: number };

  async function isOrderPaid(orderId: number): Promise<boolean> {
    try {
      const status = await appmaxGetOrderStatus(orderId);
      return ['paid', 'PAID', 'aprovado', 'APPROVED', 'CAPTURED', 'COMPLETE', 'COMPLETED'].includes(status);
    } catch {
      return false; // se a consulta falhar, segue como não pago
    }
  }

  // Verifica e processa lembretes vencidos (a cada 2 min e no startup)
  async function processOverdueReminders() {
    try {
      const { data: files, error } = await supabase.storage.from('portraits').list('reminders');
      if (error || !files || files.length === 0) return;

      const now = Date.now();
      for (const file of files) {
        try {
          const { data: blob } = await supabase.storage.from('portraits').download(`reminders/${file.name}`);
          if (!blob) continue;
          const reminder = JSON.parse(await blob.text()) as ReminderRecord;
          const stage = Math.max(reminder.stage || 1, reminderStageSeen.get(reminder.orderId) || 1);
          const age = now - reminder.createdAt;

          if (age > 2 * 60 * 60 * 1000) { await deleteReminderFromSupabase(reminder.orderId); continue; } // velho demais
          if (age < 10 * 60 * 1000) continue; // ainda dentro dos 10 min

          if (stage === 1) {
            // Passa para a etapa 2 ANTES de enviar: se reiniciar no meio, não manda a etapa 1 em dobro
            reminderStageSeen.set(reminder.orderId, 2);
            await supabase.storage.from('portraits').upload(
              `reminders/${file.name}`,
              Buffer.from(JSON.stringify({ ...reminder, stage: 2 })),
              { contentType: 'application/json', upsert: true, cacheControl: '0' },
            );
            if (await isOrderPaid(reminder.orderId)) { await deleteReminderFromSupabase(reminder.orderId); continue; }
            if (!(await claim(`rem1-${reminder.orderId}`))) continue;
            await sendReminderMessages(reminder.orderId, reminder.phone, reminder.name, reminder.pixCopyPaste);
          } else if (age >= 35 * 60 * 1000) {
            await deleteReminderFromSupabase(reminder.orderId); // última etapa: remove antes de enviar
            if (await isOrderPaid(reminder.orderId)) continue;
            if (!(await claim(`rem2-${reminder.orderId}`))) continue;
            await sendRecoveryMessage(reminder.orderId, reminder.phone, reminder.name);
          }
        } catch (e: any) {
          console.error(`[Reminder] Erro ao processar ${file.name}:`, e.message);
        }
      }
    } catch (e: any) {
      console.error(`[Reminder] Erro ao listar lembretes:`, e.message);
    }
  }

  // ── Pós-venda: ~15 min depois da entrega, oferece o quadro em tela ────────────
  // Só roda se UPSELL_CANVAS_URL estiver definida (link de onde o cliente pede o quadro).
  const UPSELL_DELAY_MS = 15 * 60 * 1000;
  const FOLLOWUP_KEEP_MS = 24 * 60 * 60 * 1000; // um pós-venda por telefone a cada 24h

  async function scheduleUpsell(phone: string, name: string) {
    if (!phone) return;
    const path = `followups/${normalizePhone(phone)}.json`;
    try {
      const { data: existing } = await supabase.storage.from('portraits').download(path);
      if (existing) return; // já agendado/enviado nas últimas 24h
      const now = Date.now();
      await supabase.storage.from('portraits').upload(
        path,
        Buffer.from(JSON.stringify({ phone, name, createdAt: now, sendAt: now + UPSELL_DELAY_MS, sent: false })),
        { contentType: 'application/json', upsert: true, cacheControl: '0' },
      );
      console.log(`[Pós-venda] Agendado — phone=${normalizePhone(phone)}`);
    } catch (e: any) {
      console.error('[Pós-venda] Erro ao agendar:', e.message);
    }
  }

  async function processFollowups() {
    try {
      const { data: files, error } = await supabase.storage.from('portraits').list('followups');
      if (error || !files || files.length === 0) return;
      const now = Date.now();
      for (const file of files) {
        try {
          const path = `followups/${file.name}`;
          const { data: blob } = await supabase.storage.from('portraits').download(path);
          if (!blob) continue;
          const f = JSON.parse(await blob.text()) as { phone: string; name: string; createdAt: number; sendAt: number; sent: boolean };
          if (now - f.createdAt > FOLLOWUP_KEEP_MS) { await supabase.storage.from('portraits').remove([path]); continue; }
          if (f.sent || followupsSent.has(file.name) || f.sendAt > now) continue;
          // Marca como enviado ANTES de enviar — nunca duplica
          followupsSent.add(file.name);
          if (!(await claim(`upsell-${file.name}-${f.createdAt}`))) continue;
          await supabase.storage.from('portraits').upload(
            path,
            Buffer.from(JSON.stringify({ ...f, sent: true })),
            { contentType: 'application/json', upsert: true, cacheControl: '0' },
          );
          const firstName = (f.name || '').split(' ')[0];
          await sendText(
            f.phone,
            `Oi${firstName ? ` ${firstName}` : ''}! 🤍 Esperamos que você tenha amado o seu retrato!\n\nSe quiser eternizar mais momentos especiais, separei *30% OFF* só pra você — o cupom já vem aplicado automaticamente:\n${publicBaseUrl()}/#criar?promo=RETRA30\n\nÉ só escolher as próximas fotos e continuar. ✨`,
          );
          console.log(`[Pós-venda] Enviado — phone=${normalizePhone(f.phone)}`);
        } catch (e: any) {
          console.error(`[Pós-venda] Erro ao processar ${file.name}:`, e.message);
        }
      }
    } catch (e: any) {
      console.error('[Pós-venda] Erro ao listar:', e.message);
    }
  }

  // A cada 2 minutos e 15s após o startup (pega o que ficou pendente antes de um reinício)
  const runBackgroundJobs = () => { processOverdueReminders(); processFollowups(); processPendingGenerations(); };
  setInterval(runBackgroundJobs, 2 * 60 * 1000);
  setTimeout(runBackgroundJobs, 15_000);

  // Receita do painel: cada pedido pago deixa a trava "paid-{id}" (data = quando o pagamento foi tratado)
  funnel.setPaidOrdersSource(async (since: number) => {
    const { data } = await supabase.storage.from('portraits').list('claims', { search: 'paid-', limit: 1000, sortBy: { column: 'created_at', order: 'desc' } });
    const out: { orderId: number; amount: number; paidAt: number; description: string }[] = [];
    for (const f of data || []) {
      const paidAt = Date.parse(f.created_at || '');
      if (!paidAt || paidAt < since) continue;
      const orderId = parseInt(f.name.replace('paid-', ''), 10);
      if (!orderId) continue;
      const c = await loadOrderContact(orderId);
      if (c) out.push({ orderId, amount: Number(c.amount) || 0, paidAt, description: c.description || '' });
    }
    return out;
  });

  // ── Atendente automático do WhatsApp (liga com SUPPORT_BOT=1) ──
  setupSupport(app, {
    supabase, privateBucket: PRIVATE_BUCKET, findOrdersByPhone, loadGenMeta, loadInputImages, alertOwner,
    cancelUpsell: async (phone: string) => {
      const path = `followups/${normalizePhone(phone)}.json`;
      try {
        const { data } = await supabase.storage.from('portraits').download(path);
        if (!data) return;
        const f = JSON.parse(await data.text());
        if (f.sent) return;
        await supabase.storage.from('portraits').upload(path, Buffer.from(JSON.stringify({ ...f, sent: true })), { contentType: 'application/json', upsert: true, cacheControl: '0' });
        console.log(`[Atendente] Oferta de desconto cancelada — reclamação de ${normalizePhone(phone).slice(-4)}`);
      } catch {}
    },
  });

  // ── Pix via AppMax ──
  app.post('/api/payments/pix', async (req, res) => {
    try {
      const { name, cpf, phone, amount, description } = req.body;
      let { email } = req.body;
      if (!name || !cpf || !amount || !description) {
        return res.status(400).json({ message: 'Preencha todos os campos obrigatórios.' });
      }
      if (!validatePrice(amount) || !priceAllowedHere(amount, req.hostname)) {
        return res.status(400).json({ message: 'Valor inválido.' });
      }
      // Gera email placeholder se não informado
      if (!email) email = `${cpf.replace(/\D/g, '')}@cliente.retravium.com`;
      const customer = await appmaxGetOrCreateCustomer({ name, email, cpf, phone: phone || '11999999999' });
      const order = await appmaxCreateOrder(customer.id, description, amount);
      const pix = await appmaxCreatePix(order.id, customer.id, cpf);
      await saveOrderContact({ orderId: order.id, phone: phone || '', name, description, amount: Number(amount), createdAt: Date.now() });
      const orderToken = await saveGeneration(order.id, req.body.generation, creditsFor(amount, description));
      if (typeof req.body.sid === 'string') { funnel.record({ sid: req.body.sid, step: 'pix_gerado' }); funnel.linkOrder(order.id, req.body.sid); }
      capi.saveContext(order.id, contextFromRequest(req));

      // Salva lembrete no Supabase — sobrevive a restarts do servidor
      if (pix.pixCopyPaste && phone) {
        saveReminderToSupabase(order.id, phone, name, pix.pixCopyPaste);
        console.log(`[Reminder] Lembrete salvo no Supabase — orderId=${order.id}`);
      }

      return res.json({ qrCode: pix.qrCode, pixCopyPaste: pix.pixCopyPaste, expiresAt: pix.expiresAt, orderId: order.id, orderToken: orderToken || undefined, serverGeneration: !!orderToken });
    } catch (err: any) {
      console.error('AppMax Pix error:', err.message);
      if (typeof req.body?.sid === 'string') funnel.record({ sid: req.body.sid, step: 'pagamento_erro' });
      res.status(500).json({ message: err.message || 'Erro ao gerar Pix.' });
    }
  });

  // ── Pix admin (sem validação de preço — qualquer valor) ──────────────────
  app.post('/api/admin/pix', async (req, res) => {
    try {
      const { name, cpf, phone, amount, description } = req.body;
      let { email } = req.body;
      if (!name || !cpf || !amount || !description) {
        return res.status(400).json({ message: 'Preencha nome, CPF, valor e descrição.' });
      }
      const parsedAmount = parseFloat(String(amount).replace(',', '.'));
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ message: 'Valor inválido.' });
      }
      if (!email) email = `${String(cpf).replace(/\D/g, '')}@cliente.retravium.com`;
      const customer = await appmaxGetOrCreateCustomer({ name, email, cpf, phone: phone || '11999999999' });
      const order = await appmaxCreateOrder(customer.id, description, parsedAmount);
      const pix = await appmaxCreatePix(order.id, customer.id, cpf);
      return res.json({ qrCode: pix.qrCode, pixCopyPaste: pix.pixCopyPaste, expiresAt: pix.expiresAt, orderId: order.id });
    } catch (err: any) {
      console.error('Admin Pix error:', err.message);
      res.status(500).json({ message: err.message || 'Erro ao gerar Pix.' });
    }
  });

  // ── Retrato do pedido (o site consulta depois de pagar; exige o token do pedido) ──
  app.get('/api/orders/:orderId/portrait', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const token = String(req.query.token || '');
    const meta = orderId ? await loadGenMeta(orderId) : null;
    const a = Buffer.from(token);
    const b = Buffer.from(meta?.token || '');
    if (!meta || a.length === 0 || a.length !== b.length || !timingSafeEqual(a, b)) {
      return res.status(404).json({ status: 'not_found' });
    }
    if (meta.status === 'generated' || meta.status === 'delivered') {
      const { data, error } = await PB().download(`results/${orderId}.png`);
      if (!error && data) {
        return res.json({
          status: 'ready',
          delivered: meta.status === 'delivered',
          mimeType: 'image/png',
          imageBase64: Buffer.from(await data.arrayBuffer()).toString('base64'),
        });
      }
    }
    return res.json({ status: meta.status === 'failed' || meta.status === 'abandoned' ? 'failed' : 'pending' });
  });

  // ── Pacotes de 3/6 retratos: saldo guardado no SERVIDOR, usado pelo link enviado no WhatsApp ──
  async function authOrder(orderId: number, token: string): Promise<GenMeta | null> {
    const meta = orderId && orderId < EXTRA_BASE ? await loadGenMeta(orderId) : null;
    const a = Buffer.from(token || '');
    const b = Buffer.from(meta?.token || '');
    if (!meta || a.length === 0 || a.length !== b.length || !timingSafeEqual(a, b)) {
      console.warn(`[authOrder] negado — orderId=${orderId} meta=${meta ? 'sim' : 'não'} tokenRecebido=${a.length}c tokenEsperado=${b.length}c início=${a.subarray(0, 3).toString() === b.subarray(0, 3).toString() ? 'igual' : 'diferente'}`);
      return null;
    }
    return meta;
  }

  async function usedExtraSlots(orderId: number): Promise<number[]> {
    try {
      const { data } = await supabase.storage.from('portraits').list('claims', { search: `extra-${orderId}-`, limit: 20 });
      return (data || []).map((f) => f.name).filter((n) => n.startsWith(`extra-${orderId}-`)).map((n) => parseInt(n.split('-')[2], 10)).filter(Boolean);
    } catch {
      return [];
    }
  }

  async function notifyRemainingCredits(orderId: number, slot: number, phone: string) {
    const meta = await loadGenMeta(orderId);
    if (!meta) return;
    const left = Math.max(0, (meta.credits || 1) - 1 - slot); // retratos que ainda faltam depois deste
    const text = left > 0
      ? `Ainda ${left === 1 ? 'resta' : 'restam'} *${left} retrato${left > 1 ? 's' : ''}* no seu pacote! 💛\nCrie o próximo quando quiser:\n${publicBaseUrl()}/#proximo?orderId=${orderId}&token=${meta.token}`
      : 'Prontinho! Você usou todos os retratos do seu pacote. Obrigado por escolher a retravium! 🤍';
    await sendText(phone, text).catch(() => {});
  }

  app.get('/api/orders/:orderId/credits', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const meta = await authOrder(orderId, String(req.query.token || ''));
    if (!meta) return res.status(404).json({ message: 'Pedido não encontrado.' });
    if (!(await isClaimed(`paid-${orderId}`))) return res.status(402).json({ message: 'Pagamento ainda não confirmado.' });
    const contact = await loadOrderContact(orderId);
    const total = Math.max(0, (meta.credits || 1) - 1);
    const used = (await usedExtraSlots(orderId)).length;
    return res.json({ total, used, remaining: Math.max(0, total - used), name: contact?.name || '' });
  });

  app.post('/api/orders/:orderId/extra', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const meta = await authOrder(orderId, String(req.body?.token || ''));
    if (!meta) return res.status(404).json({ message: 'Pedido não encontrado.' });
    if (!(await isClaimed(`paid-${orderId}`))) return res.status(402).json({ message: 'Pagamento ainda não confirmado.' });
    if (!validGeneration(req.body?.generation)) return res.status(400).json({ message: 'Fotos ou estilo inválidos. Confira e tente de novo.' });

    // Reserva um retrato do saldo (arquivo criado uma única vez: não deixa usar o mesmo duas vezes)
    const total = Math.max(0, (meta.credits || 1) - 1);
    let slot = 0;
    const wanted = parseInt(String(req.body?.slot || ''), 10);
    if (wanted >= 1 && wanted <= total) {
      // retrato escolhido na tela do pacote
      if (await claim(`extra-${orderId}-${wanted}`)) slot = wanted;
      else return res.status(409).json({ message: 'Esse retrato do pacote já foi criado.' });
    } else {
      for (let n = 1; n <= total; n++) {
        if (await claim(`extra-${orderId}-${n}`)) { slot = n; break; }
      }
    }
    if (!slot) return res.status(409).json({ message: 'Você já usou todos os retratos do seu pacote.' });

    const unitId = extraUnitId(orderId, slot);
    const unitToken = await saveGeneration(unitId, req.body.generation, 1);
    if (!unitToken) {
      await alertOwner(`Pedido ${orderId}: não consegui guardar as fotos do retrato extra ${slot}. Cliente precisará reenviar.`);
      return res.status(500).json({ message: 'Não conseguimos guardar suas fotos agora. Tente novamente em instantes.' });
    }
    runGeneration(unitId).catch((e) => console.error(`[Geração] ${unitId}:`, e.message));
    const used = (await usedExtraSlots(orderId)).length;
    return res.json({ ok: true, slot, remaining: Math.max(0, total - used) });
  });

  // Situação de cada retrato do pacote (0 = o da compra, 1.. = extras) — alimenta a tela "Seu Pack"
  const slotStatus = (m: GenMeta | null): 'pending' | 'ready' | 'delivered' | 'failed' =>
    !m ? 'pending' : m.status === 'delivered' ? 'delivered' : m.status === 'generated' ? 'ready' : m.status === 'abandoned' ? 'failed' : 'pending';

  app.get('/api/orders/:orderId/pack', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const meta = await authOrder(orderId, String(req.query.token || ''));
    if (!meta) return res.status(404).json({ message: 'Pedido não encontrado.' });
    if (!(await isClaimed(`paid-${orderId}`))) return res.status(402).json({ message: 'Pagamento ainda não confirmado.' });
    const contact = await loadOrderContact(orderId);
    const total = meta.credits || 1;
    const used = new Set(await usedExtraSlots(orderId));
    const slots: { n: number; status: string }[] = [{ n: 0, status: slotStatus(meta) }];
    for (let n = 1; n < total; n++) {
      slots.push({ n, status: used.has(n) ? slotStatus(await loadGenMeta(extraUnitId(orderId, n))) : 'empty' });
    }
    return res.json({ total, name: contact?.name || '', phone: contact?.phone || '', slots });
  });

  app.get('/api/orders/:orderId/pack/:slot/image', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const slot = parseInt(req.params.slot, 10);
    const meta = await authOrder(orderId, String(req.query.token || ''));
    if (!meta || !(slot >= 0 && slot < (meta.credits || 1))) return res.status(404).json({ status: 'not_found' });
    const unitId = slot === 0 ? orderId : extraUnitId(orderId, slot);
    const m = slot === 0 ? meta : await loadGenMeta(unitId);
    if (!m || (m.status !== 'generated' && m.status !== 'delivered')) return res.json({ status: 'pending' });
    const { data, error } = await PB().download(`results/${unitId}.png`);
    if (error || !data) return res.json({ status: 'pending' });
    return res.json({ status: 'ready', delivered: m.status === 'delivered', mimeType: 'image/png', imageBase64: Buffer.from(await data.arrayBuffer()).toString('base64') });
  });

  // ── Retomada do pedido (link do WhatsApp quando o Pix expirou): devolve fotos, estilo e contato ──
  app.get('/api/orders/:orderId/resume', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const meta = await authOrder(orderId, String(req.query.token || ''));
    if (!meta) return res.status(404).json({ message: 'Pedido não encontrado.' });
    if (await isClaimed(`paid-${orderId}`)) return res.status(409).json({ message: 'Esse pedido já foi pago.' });
    const images = await loadInputImages(meta);
    if (images.length === 0) return res.status(410).json({ message: 'As fotos desse pedido expiraram.' });
    const contact = await loadOrderContact(orderId);
    return res.json({
      moldId: meta.moldId, subStyle: meta.subStyle, finish: meta.finish, credits: meta.credits || 1,
      name: contact?.name || '', phone: contact?.phone || '', images,
    });
  });

  // ── Trocar o WhatsApp de entrega (cliente digitou errado). Exige o token do pedido. ──
  app.post('/api/orders/:orderId/phone', async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const token = String(req.body?.token || '');
    const digits = String(req.body?.phone || '').replace(/\D/g, '');
    const meta = orderId ? await loadGenMeta(orderId) : null;
    const a = Buffer.from(token);
    const b = Buffer.from(meta?.token || '');
    if (!meta || a.length === 0 || a.length !== b.length || !timingSafeEqual(a, b)) {
      return res.status(404).json({ message: 'Pedido não encontrado.' });
    }
    if (digits.length < 10 || digits.length > 13) return res.status(400).json({ message: 'Número de WhatsApp inválido.' });
    const changes = phoneChanges.get(orderId) || 0;
    if (changes >= 3) return res.status(429).json({ message: 'Limite de trocas atingido. Fale com o nosso suporte.' });
    const contact = await loadOrderContact(orderId);
    if (!contact) return res.status(404).json({ message: 'Pedido não encontrado.' });
    phoneChanges.set(orderId, changes + 1);
    await saveOrderContact({ ...contact, phone: digits });
    console.log(`[Pedido] WhatsApp trocado — orderId=${orderId} novo=${normalizePhone(digits)}`);

    // Se o retrato já foi enviado ao número antigo, envia de novo ao novo número.
    let resent = false;
    if (meta.status === 'delivered') {
      try {
        const { data } = await PB().download(`results/${orderId}.png`);
        if (data) {
          const b64 = Buffer.from(await data.arrayBuffer()).toString('base64');
          await sendImage(digits, `data:image/png;base64,${b64}`, { caption: portraitCaption(contact.name) });
          resent = true;
        }
      } catch (e: any) {
        return res.status(502).json({ message: 'Número salvo, mas não consegui enviar agora. Tente de novo em instantes.' });
      }
    }
    return res.json({ ok: true, resent });
  });

  // ── Consulta status do pagamento ──
  app.get('/api/payments/status/:orderId', async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      if (!orderId) return res.status(400).json({ message: 'orderId inválido.' });
      const status = await appmaxGetOrderStatus(orderId);
      const paid = status === 'paid' || status === 'PAID' || status === 'aprovado' || status === 'APPROVED';
      if (paid) handlePaid(orderId).catch((e) => console.error(`[Status] Erro ao confirmar pedido ${orderId}:`, e.message));
      return res.json({ status, paid });
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  });

  // ── Boleto via AppMax ──
  app.post('/api/payments/boleto', async (req, res) => {
    try {
      const { name, email, cpf, phone, amount, description } = req.body;
      if (!name || !email || !cpf || !amount || !description) {
        return res.status(400).json({ message: 'Preencha todos os campos obrigatórios.' });
      }
      if (!validatePrice(amount)) {
        return res.status(400).json({ message: 'Valor inválido.' });
      }
      const customer = await appmaxGetOrCreateCustomer({ name, email, cpf, phone: phone || '11999999999' });
      const order = await appmaxCreateOrder(customer.id, description, amount);
      const boleto = await appmaxCreateBoleto(order.id, customer.id, cpf);
      return res.json({ bankSlipUrl: boleto.boletoUrl, digitableLine: boleto.digitableLine, dueDate: boleto.dueDate });
    } catch (err: any) {
      console.error('AppMax Boleto error:', err.message);
      res.status(500).json({ message: err.message || 'Erro ao gerar boleto.' });
    }
  });

  // ── Cartão via AppMax ──
  app.post('/api/payments/card', async (req, res) => {
    try {
      const { name, email, cpf, phone, amount, description, card } = req.body;
      if (!name || !email || !cpf || !amount || !description || !card) {
        return res.status(400).json({ message: 'Preencha todos os campos obrigatórios.' });
      }
      if (!validatePrice(amount) || !priceAllowedHere(amount, req.hostname)) {
        return res.status(400).json({ message: 'Valor inválido.' });
      }
      const customer = await appmaxGetOrCreateCustomer({ name, email, cpf, phone: phone || '11999999999' });
      const order = await appmaxCreateOrder(customer.id, description, amount);
      await appmaxCreateCreditCard(order.id, customer.id, cpf, card);
      await saveOrderContact({ orderId: order.id, phone: phone || '', name, description, amount: Number(amount), createdAt: Date.now() });
      const orderToken = await saveGeneration(order.id, req.body.generation, creditsFor(amount, description));
      if (typeof req.body.sid === 'string') { funnel.record({ sid: req.body.sid, step: 'pix_gerado' }); await funnel.linkOrder(order.id, req.body.sid); }
      await capi.saveContext(order.id, contextFromRequest(req));
      handlePaid(order.id).catch((e) => console.error(`[Cartão] Erro ao confirmar pedido ${order.id}:`, e.message));
      return res.json({ status: 'APPROVED', orderId: order.id, orderToken: orderToken || undefined, serverGeneration: !!orderToken });
    } catch (err: any) {
      console.error('AppMax Card error:', err.message);
      if (typeof req.body?.sid === 'string') funnel.record({ sid: req.body.sid, step: 'pagamento_erro' });
      res.status(400).json({ message: err.message || 'Cartão recusado. Verifique os dados.' });
    }
  });

  // ── Retratos: redireciona para URL pública no Supabase ───────────────────────
  app.get('/portraits/:id', (req, res) => {
    const portrait = getPortrait(req.params.id);
    if (!portrait) return res.status(404).json({ message: 'Retrato não encontrado.' });
    res.redirect(portrait.publicUrl);
  });

  // ── Retratos: salvar imagem ────────────────────────────────────────────────────
  app.post('/api/portraits', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ message: 'Imagem não informada.' });
      }
      const id = await savePortrait(imageBase64);
      return res.json({ id });
    } catch (err: any) {
      console.error('Portrait save error:', err.message);
      return res.status(500).json({ message: 'Erro ao salvar retrato.' });
    }
  });

  // ── Retratos: enviar via WhatsApp (Z-API direto) ──────────────────────────────
  app.post('/api/portraits/:id/send', async (req, res) => {
    const { id } = req.params;
    const { phone, name, caption: sendCaption = true } = req.body;

    if (!phone) return res.status(400).json({ message: 'Número de WhatsApp não informado.' });

    const portrait = getPortrait(id);
    if (!portrait)        return res.status(404).json({ message: 'Retrato não encontrado. Gere novamente.' });
    if (portrait.sent)    return res.json({ success: true, alreadySent: true });
    if (portrait.sending) return res.status(409).json({ message: 'Já está sendo enviado. Aguarde.' });

    // Baixa a imagem do Supabase Storage
    const imageBuffer = await getPortraitPath(id);
    if (!imageBuffer) return res.status(404).json({ message: 'Arquivo do retrato não encontrado. Gere novamente.' });

    const imageBase64 = `data:image/png;base64,${imageBuffer.toString('base64')}`;

    // Normaliza telefone: só dígitos + DDI 55
    const rawPhone = phone.replace(/\D/g, '');
    const normalizedPhone = rawPhone.startsWith('55') ? rawPhone : `55${rawPhone}`;

    markPortraitSending(id);

    try {
      await sendImage(normalizedPhone, imageBase64, { caption: sendCaption ? portraitCaption(name) : undefined });
      markPortraitSent(id);
      scheduleUpsell(phone, name || '');
      return res.json({ success: true });
    } catch (err: any) {
      markPortraitSendFailed(id);
      console.error('[WhatsApp] Erro ao enviar:', err.message);
      return res.status(err.notConnected ? 503 : 502).json({ message: 'Erro ao enviar para o WhatsApp. Tente novamente.' });
    }
  });

  // ── WhatsApp: envia retrato direto por base64 (sem depender do Supabase) ─────
  app.post('/api/whatsapp/portrait', async (req, res) => {
    const { phone, imageBase64, name } = req.body;
    if (!phone || !imageBase64) return res.status(400).json({ message: 'phone e imageBase64 são obrigatórios.' });
    try {
      await sendImage(phone, imageBase64, { caption: portraitCaption(name) });
      scheduleUpsell(phone, name || '');
      return res.json({ success: true });
    } catch (err: any) {
      console.error('[WhatsApp portrait] Erro:', err.message);
      return res.status(err.notConnected ? 503 : 502).json({ message: 'Erro ao enviar para o WhatsApp. Tente novamente.' });
    }
  });

  // ── Teste: envia imagem em visualização única ─────────────────────────────────
  app.post('/api/test/viewonce', async (req, res) => {
    const { phone, imageBase64 } = req.body;
    if (!phone || !imageBase64) return res.status(400).json({ message: 'phone e imageBase64 são obrigatórios.' });
    try {
      await sendImage(phone, imageBase64, { viewOnce: true });
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(502).json({ message: err.message });
    }
  });

  // ── WhatsApp: mensagem de texto (pedidos físicos) ─────────────────────────────
  app.post('/api/whatsapp/text', async (req, res) => {
    const { phone, message } = req.body;
    if (!phone || !message) return res.status(400).json({ message: 'phone e message são obrigatórios.' });
    try {
      await sendText(phone, message);
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(502).json({ message: err.message });
    }
  });

  // Estado do WhatsApp (conectado ou não) — sem enviar nada
  app.get('/api/whatsapp/status', async (_req, res) => {
    const st = await getWhatsappStatus();
    return res.json({ connected: st.connected });
  });

  // ── Salvar pedido no Google Sheets ───────────────────────────────────────────
  app.post('/api/orders/sheet', async (req, res) => {
    try {
      const { nome, cpf, telefone, produto, cep, rua, numero, complemento, cidade, estado, portraitId, orderId } = req.body;
      if (!nome || !cpf || !telefone || !produto) {
        return res.status(400).json({ message: 'Dados incompletos.' });
      }
      await appendOrderToSheet({ nome, cpf, telefone, produto, cep, rua, numero, complemento, cidade, estado, portraitId, orderId });
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  });

  // Inicialização: cria bucket no Supabase e limpa metadados antigos
  getWhatsappStatus().then((st) => {
    if (st.connected) console.log('[WhatsApp] Z-API conectado.');
    else console.warn(`[WhatsApp] ⚠️ Z-API DESCONECTADO (${st.detail}). Nenhuma mensagem sai até reconectar o QR Code no painel do Z-API.`);
  });
  ensureBucket();
  ensurePrivateBucket();
  cleanupOldPortraits();
  ensureSheetHeaders();

  return httpServer;
}
