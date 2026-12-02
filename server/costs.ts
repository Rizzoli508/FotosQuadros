/**
 * costs.ts — registro dos custos de IA (OpenAI) por uso, para o painel "Custos e retorno".
 * Valores em dólar ESTIMADOS por chamada (a OpenAI não devolve o preço na resposta):
 *   - retrato (gpt-image, qualidade medium): ~US$ 0,055 — medido em 30/11/2026;
 *   - contagem de pessoas nas fotos (modelo mini): ~US$ 0,001;
 *   - atendente do WhatsApp (modelo maior, com imagem): ~US$ 0,01.
 * Ficam na memória e são gravados em lotes no bucket privado: costs/AAAA-MM-DD/*.json.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export const COST_USD = { retrato: 0.055, contagem: 0.001, atendente: 0.01 } as const;
export type CostKind = keyof typeof COST_USD;
type CostEv = { t: number; kind: CostKind; usd: number; ref?: string };

const BUCKET = 'retravium-orders';
let supabase: SupabaseClient | null = null;
let buffer: CostEv[] = [];
const fileCache = new Map<string, CostEv[]>();

export const brDate = (t: number) => new Date(t - 3 * 3600_000).toISOString().slice(0, 10);

export function recordCost(kind: CostKind, ref?: string) {
  buffer.push({ t: Date.now(), kind, usd: COST_USD[kind], ref });
}

async function flush() {
  if (!supabase || !buffer.length) return;
  const batch = buffer;
  buffer = [];
  const byDay = new Map<string, CostEv[]>();
  for (const e of batch) { const d = brDate(e.t); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d)!.push(e); }
  for (const [day, evs] of byDay) {
    const name = `costs/${day}/${Date.now()}-${crypto.randomBytes(3).toString('hex')}.json`;
    const { error } = await supabase.storage.from(BUCKET).upload(name, Buffer.from(JSON.stringify(evs)), { contentType: 'application/json' });
    if (error) buffer.unshift(...evs); else fileCache.set(name, evs);
  }
}

export function initCosts(sb: SupabaseClient) {
  supabase = sb;
  setInterval(() => flush().catch(() => {}), 5 * 60 * 1000);
  for (const sig of ['SIGTERM', 'SIGINT'] as const) process.once(sig, () => { flush().catch(() => {}); });
}

/** Custos de IA de um dia (lotes gravados + o que ainda está na memória). */
export async function costsForDay(day: string): Promise<CostEv[]> {
  const out: CostEv[] = [];
  if (supabase) {
    const { data: files } = await supabase.storage.from(BUCKET).list(`costs/${day}`, { limit: 1000 });
    for (const f of files || []) {
      const name = `costs/${day}/${f.name}`;
      let evs = fileCache.get(name);
      if (!evs) {
        const { data } = await supabase.storage.from(BUCKET).download(name);
        try { evs = data ? JSON.parse(await data.text()) : []; } catch { evs = []; }
        fileCache.set(name, evs!);
      }
      out.push(...evs!);
    }
  }
  out.push(...buffer.filter((e) => brDate(e.t) === day));
  return out;
}
