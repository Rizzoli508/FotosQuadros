/**
 * funnel.ts
 * Funil próprio: o site avisa cada etapa que a visitante alcança (sem dados pessoais: só um id
 * aleatório da visita, a etapa, a página de entrada e o tipo de aparelho). Os eventos ficam na
 * memória e são gravados em lotes no bucket privado do Supabase (funnel/AAAA-MM-DD/*.json).
 * O painel (/painel) lê esses lotes e monta o funil.
 */
import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { costsForDay, initCosts } from './costs';

export type PaidOrder = { orderId: number; amount: number; paidAt: number; description: string };

// Valores que o painel não tem como descobrir sozinho — editáveis na própria página.
const DEFAULT_CONFIG = { adPerDay: 102, adByDay: {} as Record<string, number>, adSyncedAt: {} as Record<string, number>, feePct: 0, feeFixed: 0, fixedMonthly: 0, usdBrl: 5.5 };
type FinConfig = typeof DEFAULT_CONFIG;

export const STEPS = [
  { id: 'visita',          label: 'Entrou no site' },
  { id: 'estilo',          label: 'Abriu um estilo' },
  { id: 'foto',            label: 'Enviou a 1ª foto' },
  { id: 'criar',           label: 'Clicou em criar' },
  { id: 'previa',          label: 'Tela "retrato pronto"' },
  { id: 'oferta',          label: 'Abriu a página de oferta' },
  { id: 'pacotes',         label: 'Rolou até os pacotes' },
  { id: 'checkout',        label: 'Abriu o checkout' },
  { id: 'dados',           label: 'Preencheu os dados' },
  { id: 'pix_gerado',      label: 'Gerou o Pix / enviou cartão' },
  { id: 'pagou',           label: 'Pagou' },
] as const;
const EXTRA = new Set(['fotos_ok', 'pagamento_erro', 'pix_copiado']);
const VALID = new Set<string>([...STEPS.map((s) => s.id), ...EXTRA]);

type Ev = { t: number; sid: string; step: string; path?: string; src?: string; dev?: string; pack?: number };

const BUCKET = 'retravium-orders';
const DIR = 'funnel';
const FLUSH_MS = 5 * 60 * 1000;

/** Data no fuso de Brasília (AAAA-MM-DD). */
function brDate(t: number) {
  return new Date(t - 3 * 3600_000).toISOString().slice(0, 10);
}
const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : undefined);

export function setupFunnel(app: Express, supabase: SupabaseClient) {
  const PB = () => supabase.storage.from(BUCKET);
  initCosts(supabase);
  let paidOrdersSince: (since: number) => Promise<PaidOrder[]> = async () => [];
  let buffer: Ev[] = [];
  const fileCache = new Map<string, Ev[]>(); // lotes já gravados não mudam: lê cada um só uma vez

  function record(ev: Omit<Ev, 't'> & { t?: number }) {
    if (!ev.sid || !VALID.has(ev.step)) return;
    buffer.push({ ...ev, t: ev.t ?? Date.now() });
    if (buffer.length >= 500) flush();
  }

  async function flush() {
    if (!buffer.length) return;
    const batch = buffer;
    buffer = [];
    // Um arquivo por dia de Brasília (um lote pode cruzar a meia-noite)
    const byDay = new Map<string, Ev[]>();
    for (const e of batch) {
      const d = brDate(e.t);
      if (!byDay.has(d)) byDay.set(d, []);
      byDay.get(d)!.push(e);
    }
    for (const [day, evs] of byDay) {
      const name = `${DIR}/${day}/${Date.now()}-${crypto.randomBytes(3).toString('hex')}.json`;
      const { error } = await PB().upload(name, Buffer.from(JSON.stringify(evs)), { contentType: 'application/json' });
      if (error) {
        console.error('[Funil] Erro ao gravar lote:', error.message);
        buffer.unshift(...evs); // tenta de novo no próximo ciclo
      } else fileCache.set(name, evs);
    }
  }
  setInterval(() => flush().catch(() => {}), FLUSH_MS);
  for (const sig of ['SIGTERM', 'SIGINT'] as const) {
    process.once(sig, () => { flush().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 5000); });
  }

  async function loadDay(day: string): Promise<Ev[]> {
    const out: Ev[] = [];
    const { data: files } = await PB().list(`${DIR}/${day}`, { limit: 1000 });
    for (const f of files || []) {
      const name = `${DIR}/${day}/${f.name}`;
      let evs = fileCache.get(name);
      if (!evs) {
        const { data } = await PB().download(name);
        try { evs = data ? JSON.parse(await data.text()) : []; } catch { evs = []; }
        fileCache.set(name, evs!);
      }
      out.push(...evs!);
    }
    return out;
  }

  // ── O site avisa uma etapa ──
  app.post('/api/t', (req, res) => {
    let b: any = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
    const sid = clip(b?.sid, 40);
    const step = clip(b?.step, 30);
    if (sid && step) {
      record({ sid, step, path: clip(b.path, 60), src: clip(b.src, 80), dev: clip(b.dev, 10), pack: Number(b.pack) || undefined });
    }
    res.status(204).end();
  });

  // ── Ligação pedido ↔ visita, para registrar "pagou" mesmo com o site fechado ──
  async function linkOrder(orderId: number, sid: string) {
    if (!sid) return;
    await PB().upload(`${DIR}/orders/${orderId}.json`, Buffer.from(JSON.stringify({ sid })), { contentType: 'application/json', upsert: true }).catch(() => {});
  }
  async function sidForOrder(orderId: number): Promise<string | null> {
    try {
      const { data } = await PB().download(`${DIR}/orders/${orderId}.json`);
      return data ? JSON.parse(await data.text()).sid || null : null;
    } catch { return null; }
  }

  // ── Painel ──
  app.get('/api/painel/funil', async (req, res) => {
    const key = process.env.PAINEL_KEY;
    if (!key || req.query.k !== key) return res.status(401).json({ message: 'Chave inválida.' });
    const days = Math.min(31, Math.max(1, Number(req.query.days) || 1));
    const offset = Math.min(60, Math.max(0, Number(req.query.offset) || 0)); // 1 = começa ontem
    const dayList = Array.from({ length: days }, (_, i) => brDate(Date.now() - (i + offset) * 86400_000));
    try {
      const all: Ev[] = [];
      for (const d of dayList) all.push(...(await loadDay(d)));
      all.push(...buffer.filter((e) => dayList.includes(brDate(e.t))));
      res.json(summarize(all, { from: dayList[dayList.length - 1], to: dayList[0] }));
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ── Financeiro: receita (pedidos pagos), anúncios, taxas, IA e fixos ──
  const authOk = (req: any) => !!process.env.PAINEL_KEY && (req.query.k === process.env.PAINEL_KEY || req.body?.k === process.env.PAINEL_KEY);
  // Cópia em memória: o Storage às vezes devolve a versão antiga logo depois de sobrescrever
  let cfgCache: FinConfig | null = null;
  async function loadConfig(): Promise<FinConfig> {
    if (cfgCache) return cfgCache;
    try { const { data } = await PB().download('painel/config.json'); if (data) return { ...DEFAULT_CONFIG, ...JSON.parse(await data.text()) }; } catch {}
    return { ...DEFAULT_CONFIG };
  }
  app.post('/api/painel/config', async (req, res) => {
    if (!authOk(req)) return res.status(401).json({ message: 'Chave inválida.' });
    const cur = await loadConfig();
    const num = (v: any, d: number) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);
    const b = req.body || {};
    const next: FinConfig = {
      adPerDay: num(b.adPerDay, cur.adPerDay), feePct: num(b.feePct, cur.feePct), feeFixed: num(b.feeFixed, cur.feeFixed),
      fixedMonthly: num(b.fixedMonthly, cur.fixedMonthly), usdBrl: num(b.usdBrl, cur.usdBrl) || cur.usdBrl,
      adByDay: { ...cur.adByDay }, adSyncedAt: { ...(cur.adSyncedAt || {}) },
    };
    if (b.day && /^\d{4}-\d{2}-\d{2}$/.test(b.day)) {
      if (b.adDay === '' || b.adDay === null) { delete next.adByDay[b.day]; delete next.adSyncedAt[b.day]; }
      else {
        next.adByDay[b.day] = num(b.adDay, next.adPerDay);
        // Gasto real vindo da Meta (tarefa agendada) guarda a hora; valor digitado à mão não.
        if (b.source === 'meta') next.adSyncedAt[b.day] = Date.now(); else delete next.adSyncedAt[b.day];
      }
    }
    cfgCache = next;
    await PB().upload('painel/config.json', Buffer.from(JSON.stringify(next)), { contentType: 'application/json', upsert: true, cacheControl: '0' });
    res.json(next);
  });
  app.get('/api/painel/financeiro', async (req, res) => {
    if (!authOk(req)) return res.status(401).json({ message: 'Chave inválida.' });
    const days = Math.min(31, Math.max(1, Number(req.query.days) || 1));
    const offset = Math.min(60, Math.max(0, Number(req.query.offset) || 0)); // 1 = começa ontem
    const dayList = Array.from({ length: days }, (_, i) => brDate(Date.now() - (i + offset) * 86400_000));
    try {
      const cfg = await loadConfig();
      const since = Date.parse(`${dayList[dayList.length - 1]}T03:00:00Z`); // meia-noite de Brasília
      const orders = (await paidOrdersSince(since)).filter((o) => dayList.includes(brDate(o.paidAt)));
      const perDay = [];
      for (const day of dayList) {
        const ords = orders.filter((o) => brDate(o.paidAt) === day);
        const tests = ords.filter((o) => o.amount <= 1 || /TESTE/i.test(o.description));
        const real = ords.filter((o) => !tests.includes(o));
        const revenue = real.reduce((a, o) => a + o.amount, 0);
        const ai = await costsForDay(day);
        const aiUsd = ai.reduce((a, e) => a + e.usd, 0);
        const count = (k: string) => ai.filter((e) => e.kind === k).length;
        const ad = cfg.adByDay[day] ?? cfg.adPerDay;
        const fees = revenue * (cfg.feePct / 100) + real.length * cfg.feeFixed;
        const aiBrl = aiUsd * cfg.usdBrl;
        const fixed = cfg.fixedMonthly / 30;
        perDay.push({
          day, sales: real.length, tests: tests.length, revenue, ad, adCustom: day in cfg.adByDay, adSyncedAt: (cfg.adSyncedAt || {})[day] || null, fees, aiBrl, aiUsd, fixed,
          retratos: count('retrato'), atendimentos: count('atendente'),
          profit: revenue - ad - fees - aiBrl - fixed,
          byAmount: real.reduce((m: Record<string, number>, o) => { m[o.amount] = (m[o.amount] || 0) + 1; return m; }, {}),
        });
      }
      res.json({ config: cfg, days: perDay });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  return { record, linkOrder, sidForOrder, flush, setPaidOrdersSource: (fn: typeof paidOrdersSince) => { paidOrdersSince = fn; } };
}

export function summarize(evs: Ev[], range: { from: string; to: string }) {
  type S = { steps: Set<string>; path?: string; src?: string; dev?: string; first: number; last: number };
  const sessions = new Map<string, S>();
  for (const e of evs.sort((a, b) => a.t - b.t)) {
    let s = sessions.get(e.sid);
    if (!s) { s = { steps: new Set(), first: e.t, last: e.t }; sessions.set(e.sid, s); }
    s.steps.add(e.step);
    s.last = Math.max(s.last, e.t);
    if (!s.path && e.path) s.path = e.path;
    if (!s.src && e.src) s.src = e.src;
    if (!s.dev && e.dev) s.dev = e.dev;
  }
  const order = STEPS.map((s) => s.id);
  // Etapa mais longe que a visita chegou (as etapas seguintes implicam as anteriores)
  const furthest = (s: S) => { let f = -1; order.forEach((id, i) => { if (s.steps.has(id)) f = i; }); return f; };
  const funnelOf = (list: S[]) => order.map((_, i) => list.filter((s) => furthest(s) >= i).length);

  const list = [...sessions.values()].filter((s) => furthest(s) >= 0);
  const group = (key: (s: S) => string) => {
    const m = new Map<string, S[]>();
    for (const s of list) { const k = key(s) || '(sem)'; if (!m.has(k)) m.set(k, []); m.get(k)!.push(s); }
    return [...m.entries()].map(([name, ss]) => ({ name, funnel: funnelOf(ss) })).sort((a, b) => b.funnel[0] - a.funnel[0]);
  };
  const extras: Record<string, number> = {};
  for (const id of EXTRA) extras[id] = list.filter((s) => s.steps.has(id)).length;

  return {
    range,
    steps: STEPS,
    total: funnelOf(list),
    byPath: group((s) => s.path || '/'),
    bySource: group((s) => s.src || 'direto'),
    byDevice: group((s) => s.dev || '?'),
    extras,
    recent: list.sort((a, b) => b.last - a.last).slice(0, 40).map((s) => ({
      at: s.first, mins: Math.round((s.last - s.first) / 60000), path: s.path, src: s.src, dev: s.dev,
      reached: STEPS[furthest(s)]?.label, erro: s.steps.has('pagamento_erro'),
    })),
  };
}
