/**
 * support.ts — atendente automático do Retravium no WhatsApp (Z-API → webhook → IA).
 *
 * Toda mensagem recebida passa por um filtro de IA que decide:
 *   - reclamacao: problema no retrato → refaz com as fotos guardadas (+ as que a pessoa mandar) e envia;
 *   - duvida: responde com base nas informações do Retravium;
 *   - agradecimento: responde curto ("que bom que gostou") sem puxar conversa;
 *   - delicado: reembolso, cliente bravo, algo confuso → responde que vai verificar e avisa o dono;
 *   - ignorar: figurinha, "ok", spam, assunto que não é do Retravium → não faz nada.
 *
 * Segurança: no máximo 2 refações por retrato; se o dono responder pelo celular, o agente fica 12h quieto
 * naquela conversa; tudo que o agente faz em reclamação/delicado é avisado no WhatsApp da loja.
 */
import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import { generatePortraitOpenAI } from './generate-openai';
import { recordCost } from './costs';
import { sendText, sendImage, normalizePhone, getOwnPhone } from './whatsapp';

const MODEL = process.env.SUPPORT_MODEL || 'gpt-5.5';
const DEBOUNCE_MS = 20_000; // espera a pessoa terminar de mandar (texto + fotos costumam vir em várias mensagens)
const MAX_REGENS = 2;
const OWNER_PAUSE_MS = 12 * 60 * 60 * 1000;
const THANKS_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const PHOTOS_KEEP_MS = 3 * 24 * 60 * 60 * 1000; // igual à limpeza das fotos em routes.ts

const STYLE_LABELS: Record<string, string> = {
  '2p_1': 'Casal', '2p_2': 'Mãe & Bebê', '2p_3': 'Mãe & Filha', '2p_4': 'Pai & Filha', '2p_5': 'Mãe & Filho', '2p_6': 'Pai & Filho',
  '3p_1': 'Família 3 — Abraço', '3p_3': 'Família 3 — Ternura', '3p_4': 'Família 3 — Laço',
  '4p_1': 'Família 4 — Raízes', '4p_2': 'Família 4 — Amor', '4p_3': 'Família 4 — Laços', '4p_4': 'Família 4 — Memória',
  'pet_1': 'Pet — Vocês Dois', 'pet_2': 'Pet — Amor Peludo', 'pet_3': 'Pet — Família Completa',
};

const KNOWLEDGE = `Retravium (retravium.com) cria retratos de estúdio ultrarrealistas com IA a partir das fotos que o cliente envia no site. Produto 100% digital: arquivo em alta qualidade entregue aqui no WhatsApp minutos depois do pagamento (pode imprimir onde quiser). Não vendemos quadro físico.
Como funciona: escolhe o estilo no site (casal, mãe e bebê, pai e filho, família de 3 ou 4, pet...), envia uma foto de cada pessoa (foto de rosto nítida, de frente, boa luz), vê a prévia e paga por Pix ou cartão.
Preços: 1 retrato R$ 19 · 3 retratos R$ 29 · 6 retratos R$ 49. Nos pacotes, os retratos seguintes são criados pelo link que chega aqui no WhatsApp ("Ainda resta X retrato no seu pacote").
Pix: o código vale 30 minutos; se expirar, é só voltar ao site e gerar outro. Pagamento processado pela AppMax.
Prazo: normalmente chega em 1 a 5 minutos depois do pagamento.
Correções: se o retrato não ficou parecido ou veio alguém errado, refazemos sem custo (até 2 vezes por retrato).`;

type Incoming = { text: string; images: string[]; at: number };
type Conv = {
  history: { from: 'cliente' | 'loja'; text: string; at: number }[];
  regens: Record<string, number>;
  lastThanksAt?: number;
  pausedUntil?: number;
};
type Deps = {
  supabase: SupabaseClient;
  privateBucket: string;
  findOrdersByPhone: (phone: string) => Promise<{ orderId: number; name: string; description: string; amount: number; createdAt: number }[]>;
  loadGenMeta: (id: number) => Promise<any | null>;
  loadInputImages: (meta: any) => Promise<string[]>;
  alertOwner: (msg: string) => Promise<void>;
  cancelUpsell: (phone: string) => Promise<void>;
};

export function setupSupport(app: Express, deps: Deps) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const PB = () => deps.supabase.storage.from(deps.privateBucket);
  const pending = new Map<string, { items: Incoming[]; timer: NodeJS.Timeout }>();
  const busy = new Set<string>();
  const enabled = () => process.env.SUPPORT_BOT === '1';

  // ── Conversa salva (histórico curto + contagem de refações) ──
  async function loadConv(phone: string): Promise<Conv> {
    try {
      const { data } = await PB().download(`support/${phone}.json`);
      if (data) return JSON.parse(await data.text());
    } catch {}
    return { history: [], regens: {} };
  }
  async function saveConv(phone: string, c: Conv) {
    c.history = c.history.slice(-30);
    await PB().upload(`support/${phone}.json`, Buffer.from(JSON.stringify(c)), { contentType: 'application/json', upsert: true, cacheControl: '0' }).catch(() => {});
  }
  async function reply(phone: string, conv: Conv, text: string) {
    if (!text.trim()) return;
    await sendText(phone, text);
    conv.history.push({ from: 'loja', text, at: Date.now() });
  }

  // ── Webhook do Z-API ──
  app.post('/api/whatsapp/webhook', async (req, res) => {
    res.json({ ok: true });
    if (!process.env.SUPPORT_KEY || req.query.k !== process.env.SUPPORT_KEY) return;
    const b = req.body || {};
    try {
      if (b.type !== 'ReceivedCallback' || b.isGroup || b.isNewsletter || b.broadcast || b.isStatusReply) return;
      const raw = String(b.phone || '');
      if (!/^\d{10,15}$/.test(raw)) { console.log(`[Atendente] Mensagem ignorada: remetente sem número (${raw.slice(0, 30)})`); return; } // @lid etc.
      const phone = normalizePhone(raw);
      const own = await getOwnPhone();
      if (own && phone.endsWith(own.slice(-8))) return; // conversa da loja com ela mesma

      if (b.fromMe) {
        // Mensagem do dono digitada no celular (não pela API): o agente sai dessa conversa por 12h.
        if (!b.fromApi) {
          const conv = await loadConv(phone);
          conv.pausedUntil = Date.now() + OWNER_PAUSE_MS;
          conv.history.push({ from: 'loja', text: String(b.text?.message || '[mensagem do dono]'), at: Date.now() });
          await saveConv(phone, conv);
          console.log(`[Atendente] Dono respondeu ${phone.slice(-4)} pelo celular — agente pausado 12h nessa conversa.`);
        }
        return;
      }
      if (!enabled()) return;

      const text = String(b.text?.message || b.image?.caption || b.buttonsResponseMessage?.message || '').trim();
      const images: string[] = [];
      if (b.image?.imageUrl) {
        try {
          const r = await fetch(b.image.imageUrl, { signal: AbortSignal.timeout(20_000) });
          if (r.ok) images.push(`data:${b.image.mimeType || 'image/jpeg'};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`);
        } catch {}
      }
      const kind = b.audio ? '[áudio]' : b.video ? '[vídeo]' : b.sticker ? '[figurinha]' : b.document ? '[documento]' : '';
      if (!text && !images.length && !kind) return;
      queue(phone, { text: text || kind, images, at: Date.now() });
    } catch (e: any) {
      console.error('[Atendente] Erro no webhook:', e.message);
    }
  });

  function queue(phone: string, item: Incoming) {
    const p = pending.get(phone);
    if (p) clearTimeout(p.timer);
    const items = [...(p?.items || []), item];
    const timer = setTimeout(() => {
      pending.delete(phone);
      handle(phone, items).catch((e) => console.error(`[Atendente] Erro ao atender ${phone.slice(-4)}:`, e.message));
    }, DEBOUNCE_MS);
    pending.set(phone, { items, timer });
  }

  // ── Contexto do pedido ──
  async function orderContext(phone: string) {
    const orders = await deps.findOrdersByPhone(phone);
    if (!orders.length) return null;
    const o = orders[0]; // mais recente
    // Unidades geradas do pedido: o principal e, nos pacotes, os extras (id = pedido*100 + n)
    const units: any[] = [];
    for (const id of [o.orderId, ...[1, 2, 3, 4, 5].map((n) => o.orderId * 100 + n)]) {
      const m = await deps.loadGenMeta(id);
      if (m) units.push(m);
    }
    const delivered = units.filter((u) => u.status === 'delivered' || u.status === 'generated').sort((a, b) => (b.deliveredAt || b.updatedAt) - (a.deliveredAt || a.updatedAt));
    const last = delivered[0] || units[0] || null;
    let portrait: string | null = null;
    if (last) {
      try {
        const { data } = await PB().download(`results/${last.orderId}.png`);
        if (data) portrait = `data:image/png;base64,${Buffer.from(await data.arrayBuffer()).toString('base64')}`;
      } catch {}
    }
    let originals: string[] = [];
    if (last) { try { originals = await deps.loadInputImages(last); } catch { originals = []; } }
    return { order: o, unit: last, portrait, originals, allUnits: units };
  }

  // ── Atendimento ──
  async function handle(phone: string, items: Incoming[]) {
    if (busy.has(phone)) { setTimeout(() => queueAgain(phone, items), 15_000); return; }
    busy.add(phone);
    try {
      const conv = await loadConv(phone);
      const text = items.map((i) => i.text).filter(Boolean).join('\n');
      const newImages = items.flatMap((i) => i.images).slice(0, 4);
      conv.history.push({ from: 'cliente', text: text + (newImages.length ? ` [${newImages.length} foto(s)]` : ''), at: Date.now() });
      if (conv.pausedUntil && conv.pausedUntil > Date.now()) { await saveConv(phone, conv); return; }

      const ctx = await orderContext(phone);
      const unitKey = ctx?.unit ? String(ctx.unit.orderId) : '';
      const regensLeft = unitKey ? MAX_REGENS - (conv.regens[unitKey] || 0) : 0;
      const canRegen = !!ctx?.unit && regensLeft > 0 && (ctx.originals.length > 0 || newImages.length > 0);
      const decision = await decide({ text, newImages, conv, ctx, regensLeft, canRegen });
      const first = (ctx?.order.name || '').split(' ')[0];
      console.log(`[Atendente] ${phone.slice(-4)} → ${decision.categoria}${decision.refazer ? ' + refazer' : ''} — ${decision.resumo_dono}`);

      switch (decision.categoria) {
        case 'ignorar':
          break;
        case 'agradecimento':
          if (!conv.lastThanksAt || Date.now() - conv.lastThanksAt > THANKS_COOLDOWN_MS) {
            await reply(phone, conv, decision.resposta);
            conv.lastThanksAt = Date.now();
          }
          break;
        case 'duvida':
          await reply(phone, conv, decision.resposta);
          break;
        case 'delicado':
          await reply(phone, conv, decision.resposta);
          await deps.cancelUpsell(phone);
          await deps.alertOwner(`🤖 Atendente: ${first || phone.slice(-4)} (…${phone.slice(-4)}) precisa de você.\n${decision.resumo_dono}\nMensagem: "${text.slice(0, 300)}"`);
          break;
        case 'reclamacao': {
          await deps.cancelUpsell(phone);
          if (decision.refazer && canRegen && ctx?.unit) {
            await reply(phone, conv, decision.resposta);
            await saveConv(phone, conv);
            const images = [...ctx.originals, ...(decision.refazer.usar_fotos_novas ? newImages : [])];
            try {
              const out = await generatePortraitOpenAI(ctx.unit.moldId, ctx.unit.subStyle, ctx.unit.finish, images, decision.refazer.instrucoes_en);
              conv.regens[unitKey] = (conv.regens[unitKey] || 0) + 1;
              const left = MAX_REGENS - conv.regens[unitKey];
              await sendImage(phone, `data:image/png;base64,${out.imageBase64}`, {
                caption: `Prontinho${first ? `, ${first}` : ''}! Refizemos o seu retrato ✨\n\nSe ainda quiser algum ajuste, é só me dizer aqui${left > 0 ? '' : ' que nossa equipe olha pessoalmente'}. 🤍`,
              });
              conv.history.push({ from: 'loja', text: '[retrato refeito enviado]', at: Date.now() });
              await PB().upload(`support/regens/${unitKey}-${Date.now()}.png`, Buffer.from(out.imageBase64, 'base64'), { contentType: 'image/png' }).catch(() => {});
              await deps.alertOwner(`🤖 Atendente refez o retrato de ${first || phone.slice(-4)} (pedido ${ctx.order.orderId}, refação ${conv.regens[unitKey]}/${MAX_REGENS}).\nPedido do cliente: ${decision.resumo_dono}`);
            } catch (e: any) {
              console.error(`[Atendente] Falha ao refazer ${unitKey}:`, e.message);
              await reply(phone, conv, 'Tive um probleminha para refazer agora 😔 Nossa equipe já foi avisada e te envia o retrato corrigido o mais rápido possível. 🤍');
              await deps.alertOwner(`⚠️ Atendente não conseguiu refazer o retrato de ${first || phone.slice(-4)} (pedido ${ctx.order.orderId}): ${e.message}\nPedido do cliente: ${decision.resumo_dono}`);
            }
          } else {
            // Sem como refazer agora: pede fotos (se for o caso) ou passa para o dono
            await reply(phone, conv, decision.resposta);
            if (!decision.pedir_fotos) {
              await deps.alertOwner(`🤖 Atendente: reclamação de ${first || phone.slice(-4)} (…${phone.slice(-4)}) que não consegui resolver sozinho${regensLeft <= 0 && ctx?.unit ? ' (limite de refações atingido)' : !ctx ? ' (não achei pedido nesse número)' : ''}.\n${decision.resumo_dono}`);
            }
          }
          break;
        }
      }
      await saveConv(phone, conv);
    } finally {
      busy.delete(phone);
    }
  }
  function queueAgain(phone: string, items: Incoming[]) {
    for (const it of items) queue(phone, it);
  }

  // ── Decisão da IA ──
  type Decision = {
    categoria: 'reclamacao' | 'duvida' | 'agradecimento' | 'delicado' | 'ignorar';
    resposta: string;
    refazer: null | { instrucoes_en: string; usar_fotos_novas: boolean };
    pedir_fotos: boolean;
    resumo_dono: string;
  };
  async function decide(a: { text: string; newImages: string[]; conv: Conv; ctx: Awaited<ReturnType<typeof orderContext>>; regensLeft: number; canRegen: boolean }): Promise<Decision> {
    const { ctx } = a;
    const orderInfo = ctx
      ? `Pedido ${ctx.order.orderId} de ${ctx.order.name}: ${ctx.order.description}, R$ ${ctx.order.amount}, feito em ${new Date(ctx.order.createdAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.
Estilo do último retrato: ${ctx.unit ? `${STYLE_LABELS[ctx.unit.moldId] || ctx.unit.moldId} (${ctx.unit.finish === 'color' ? 'colorido' : 'preto e branco'}), ${ctx.unit.imageCount} foto(s) enviada(s) no site, status ${ctx.unit.status}` : 'nenhum retrato gerado ainda'}.
Fotos originais guardadas: ${ctx.originals.length ? `sim (${ctx.originals.length})` : `não (apagadas — ficam só ${PHOTOS_KEEP_MS / 86400000} dias)`}.
Refações restantes para esse retrato: ${a.regensLeft}. Dá para refazer agora: ${a.canRegen ? 'SIM' : 'NÃO'}.`
      : 'Não há pedido pago nesse número de WhatsApp (pode ser outro número, alguém que não comprou, ou spam).';
    const hist = a.conv.history.slice(-12, -1).map((h) => `${h.from === 'cliente' ? 'Cliente' : 'Loja'}: ${h.text}`).join('\n') || '(sem histórico)';

    const system = `Você é o atendente do Retravium no WhatsApp. Escreva em português do Brasil, tom carinhoso, curto e natural (1 a 3 frases), no máximo 1 emoji. Nunca invente informação, preço ou prazo fora do que está abaixo. Nunca prometa reembolso. Nunca conte detalhes internos ao cliente (fotos apagadas, prazo de guarda, limite ou número de refações, IA, modelo, sistema) — se precisar de fotos, só peça. Quando a dúvida for sobre comprar ou criar mais retratos, inclua o link retravium.com.

${KNOWLEDGE}

Classifique a(s) mensagem(ns) NOVA(S) do cliente em UMA categoria:
- "reclamacao": problema com o retrato (não parece, pessoa errada/faltando/sobrando, gênero/cabelo/idade errados, quer mudar algo, não chegou, imagem cortada). Elogio + pedido de ajuste também é reclamação.
- "duvida": pergunta sobre como funciona, preço, pagamento, prazo, pacote, como criar o próximo.
- "agradecimento": elogio ou agradecimento SEM pedir nada ("que lindo", "obrigada", "amei"). Responda curto, tipo "que bom que gostou", SEM fazer pergunta nem oferecer nada.
- "delicado": pedido de reembolso/estorno/cancelamento, cliente muito irritado ou ameaçando, cobrança em dobro, algo que você não entendeu ou não sabe responder com segurança. Responda que recebeu e que a equipe vai verificar e retornar em breve.
- "ignorar": "ok", 👍, figurinha, áudio/vídeo sem contexto, spam, propaganda, assunto que nada tem a ver com o Retravium, mensagem de quem não é cliente e não pergunta nada. "resposta" vazia.
Em caso de dúvida entre agradecimento e reclamação, olhe se há QUALQUER pedido de mudança — se houver, é reclamação.

Se for "reclamacao":
- Se "Dá para refazer agora: SIM" e você entendeu o que mudar: preencha "refazer" com "instrucoes_en" (em INGLÊS, objetiva, para o modelo de imagem). Olhe o retrato entregue e diga SEMPRE, de forma explícita, quem deve FICAR no retrato e quem sai — nunca remova alguém que o cliente não pediu para tirar: quem não foi citado para sair FICA. Lembre que quem escreve normalmente está no retrato (o nome do pedido indica quem é: ex. Josef = o homem) e "a dela"/"ela" costuma ser a esposa ou filha, que fica e só é melhorada. Se não der para saber com segurança quem fica e quem sai, NÃO refaça: "refazer" null, "pedir_fotos" false e faça UMA pergunta curta para confirmar (ex.: "Só pra confirmar: no novo retrato ficam só você e sua esposa, certo?"). (ex.: "remover a menina e o cachorro" → "The portrait must show ONLY the adult man and the adult woman from the uploaded photos; remove the girl and the dog. Use the most recent photo as the main reference for the woman's face.") e "usar_fotos_novas" (true se o cliente mandou fotos agora para usar). "resposta" = aviso curto de que vai refazer agora (ex.: "Entendi! Já estou refazendo do jeitinho que você pediu, em instantes te envio 🤍").
- Se "Fotos originais guardadas: não" e o cliente não mandou fotos agora: "refazer" null, "pedir_fotos" true, e "resposta" diz que vai refazer e pede que envie aqui mesmo uma foto nítida de rosto de cada pessoa, de frente (sem explicar o motivo).
- Se não houver pedido nesse número, peça o nome completo usado na compra ou o número de WhatsApp informado no site ("pedir_fotos" false) — a equipe localiza.
- Se refações restantes = 0: "refazer" null, responda que a equipe vai olhar pessoalmente.
"resumo_dono": 1 frase em português para o dono da loja sobre o que o cliente quer.
Responda SOMENTE JSON: {"categoria": "...", "resposta": "...", "refazer": null | {"instrucoes_en": "...", "usar_fotos_novas": true|false}, "pedir_fotos": true|false, "resumo_dono": "..."}`;

    const content: any[] = [{ type: 'text', text: `DADOS DO PEDIDO:\n${orderInfo}\n\nCONVERSA ANTERIOR:\n${hist}\n\nMENSAGEM(NS) NOVA(S) DO CLIENTE:\n${a.text || '(só fotos)'}${a.newImages.length ? `\n(+ ${a.newImages.length} foto(s) enviadas agora, anexadas abaixo)` : ''}${ctx?.portrait ? '\n\nA primeira imagem anexada é o retrato que entregamos.' : ''}` }];
    if (ctx?.portrait) content.push({ type: 'image_url', image_url: { url: ctx.portrait, detail: 'low' } });
    for (const im of a.newImages) content.push({ type: 'image_url', image_url: { url: im, detail: 'low' } });

    recordCost('atendente');
    const r = await client.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'system', content: system }, { role: 'user', content }],
      response_format: { type: 'json_object' },
    }, { timeout: 60_000 });
    let d: any = {};
    try { d = JSON.parse(r.choices[0]?.message?.content || '{}'); } catch {}
    const cats = ['reclamacao', 'duvida', 'agradecimento', 'delicado', 'ignorar'];
    return {
      categoria: cats.includes(d.categoria) ? d.categoria : 'delicado',
      resposta: typeof d.resposta === 'string' ? d.resposta.slice(0, 1000) : '',
      refazer: d.refazer && typeof d.refazer.instrucoes_en === 'string' ? { instrucoes_en: d.refazer.instrucoes_en.slice(0, 1200), usar_fotos_novas: !!d.refazer.usar_fotos_novas } : null,
      pedir_fotos: !!d.pedir_fotos,
      resumo_dono: typeof d.resumo_dono === 'string' ? d.resumo_dono.slice(0, 300) : '',
    };
  }

  return { decide, orderContext, handle };
}
