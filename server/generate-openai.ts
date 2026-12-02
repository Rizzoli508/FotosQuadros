/**
 * generate-openai.ts
 * Geração via OpenAI gpt-image-2.6-flare, qualidade medium (~US$ 0,05–0,06 por retrato, medido em 30/11/2026).
 * Envia a referência borrada do card (composição) + as fotos da cliente (identidade) + o prompt do estilo.
 */

import fs from 'fs';
import OpenAI, { toFile } from 'openai';
import { recordCost } from './costs';
import { PROMPTS, buildPrompt, referenceFor, expectedSubjects, type RealSubjects } from './generate';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = 'gpt-image-2.6-flare';
const QUALITY = 'medium' as const;
const COUNT_MODEL = 'gpt-5.4-mini';

/** Conta quantas pessoas e animais aparecem nas fotos enviadas (uma foto pode ter várias pessoas juntas).
 *  Só é chamado quando chegam menos fotos que espaços. Se falhar, devolve null e a geração segue o estilo normal. */
async function countSubjects(images: string[]): Promise<RealSubjects | null> {
  try {
    const content: any[] = [{ type: 'text', text: 'These photos show members of one family (people and maybe pets). Count the DISTINCT people and the DISTINCT animals across all photos — if the same person appears in more than one photo, count them once; ignore people far in the background who are clearly strangers. Answer only JSON: {"people": number, "pets": number}.' }];
    for (const im of images) content.push({ type: 'image_url', image_url: { url: /^data:/.test(im) ? im : `data:image/jpeg;base64,${im}`, detail: 'low' } });
    recordCost('contagem');
    const r = await client.chat.completions.create({ model: COUNT_MODEL, messages: [{ role: 'user', content }], response_format: { type: 'json_object' } }, { timeout: 45_000 });
    const j = JSON.parse(r.choices[0]?.message?.content || '{}');
    const people = Math.max(0, Math.round(Number(j.people) || 0));
    const pets = Math.max(0, Math.round(Number(j.pets) || 0));
    return people + pets > 0 ? { people, pets } : null;
  } catch (e: any) {
    console.warn('[openai] Não consegui contar as pessoas das fotos:', e?.message || e);
    return null;
  }
}

async function toImageFiles(images: string[]) {
  return Promise.all(
    images.map(async (base64: string, i: number) => {
      const clean = base64.replace(/^data:image\/[a-z+.-]+;base64,/i, '');
      return await toFile(Buffer.from(clean, 'base64'), `pessoa-${i}.jpg`, { type: 'image/jpeg' });
    }),
  );
}

export async function generatePortraitOpenAI(
  moldId: string,
  subStyle: string,
  finish: string,
  images: string[],
  /** Correção pedida pelo cliente (atendimento no WhatsApp), em inglês. Tem prioridade sobre a cena. */
  correction?: string,
): Promise<{ imageBase64: string; mimeType: string }> {
  const subs = PROMPTS[moldId];
  if (!subs) throw new Error(`Mold ID não encontrado: ${moldId}`);
  const styleKey = subs[subStyle] ? subStyle : Object.keys(subs)[0];
  const fin = finish === 'color' ? 'color' : 'pb';

  // Menos fotos que espaços: pode ser uma foto com várias pessoas juntas (segue o estilo normal) ou a família ser menor
  // que o estilo. Neste caso usa uma cena só com quem existe e sem a referência — senão a IA inventa quem falta.
  const expected = expectedSubjects(moldId);
  let real: RealSubjects | null = null;
  if (expected > 0 && images.length < expected) {
    const counted = await countSubjects(images);
    if (counted && counted.people + counted.pets < expected) real = counted;
    console.log(`[openai] Menos fotos que o estilo (${images.length}/${expected}) — contagem: ${counted ? `${counted.people} pessoa(s), ${counted.pets} pet(s)` : 'falhou'} → ${real ? 'cena só com quem está nas fotos' : 'estilo normal'}`);
  }
  const refPath = real ? null : referenceFor(moldId, styleKey, fin);
  const prompt = buildPrompt(moldId, styleKey, fin, !!refPath, real || undefined)
    + (correction ? ` CLIENT CORRECTION — highest priority, overrides anything above where they conflict: ${correction}` : '');
  const people = await toImageFiles(images);
  const files = refPath
    ? [await toFile(fs.readFileSync(refPath), 'referencia.jpg', { type: 'image/jpeg' }), ...people]
    : people;

  console.log(`[openai] Iniciando geração — moldId=${moldId}/${styleKey}/${fin} quality=${QUALITY} referência=${refPath ? 'sim' : 'não'} fotos=${people.length}`);

  let response;
  try {
    recordCost('retrato', moldId);
    response = await client.images.edit({ model: MODEL, image: files as any, prompt, quality: QUALITY });
  } catch (e: any) {
    // O filtro de segurança da OpenAI às vezes recusa poses de contato (ex.: mãe & bebê nariz com nariz).
    // Repetir o mesmo pedido falha de novo — então tenta uma versão segura: sem a referência e com pose simples.
    if (!/safety/i.test(String(e?.message || e))) throw e;
    console.warn(`[openai] Recusado pelo filtro de segurança — moldId=${moldId}/${styleKey}. Tentando versão segura.`);
    recordCost('retrato', moldId);
    response = await client.images.edit({ model: MODEL, image: people as any, prompt: safePrompt(fin), quality: QUALITY });
  }

  const imageBase64 = response.data?.[0]?.b64_json;
  if (!imageBase64) throw new Error('OpenAI não retornou imagem na resposta.');
  console.log(`[openai] Geração concluída — moldId=${moldId}`);
  return { imageBase64, mimeType: 'image/png' };
}

function safePrompt(fin: 'color' | 'pb') {
  return `Wholesome, elegant family studio portrait of everyone shown in the uploaded photos, together in one picture. Keep each person (and pet, if any) clearly recognizable: same face, skin tone, hair and real age. Everyone is fully and modestly dressed in plain, solid-color clothing in neutral tones (cream, beige, white or gray). They stand or sit close together, side by side, facing the camera with warm, gentle smiles. Adults may hold a baby or small child securely in their arms. Clean light gray seamless studio background, soft frontal light, ${fin === 'pb' ? 'elegant black and white grading' : 'elegant natural full-color grading'}. Ultra-realistic photograph, sharp focus on the eyes, vertical 4:5 framing.`;
}

/** Geração com prompt livre — sem lookup de PROMPTS, sem moldId */
export async function generatePortraitCustom(
  prompt: string,
  images: string[],
): Promise<{ imageBase64: string; mimeType: string }> {
  const files = await toImageFiles(images);
  console.log(`[openai] Custom generation — ${files.length} imagem(ns), prompt: ${prompt.slice(0, 80)}...`);
  recordCost('retrato', 'custom');
  const response = await client.images.edit({ model: MODEL, image: files as any, prompt, quality: QUALITY });
  const imageBase64 = response.data?.[0]?.b64_json;
  if (!imageBase64) throw new Error('OpenAI não retornou imagem na resposta.');
  return { imageBase64, mimeType: 'image/png' };
}
