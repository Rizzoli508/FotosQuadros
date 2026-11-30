/**
 * generate-openai.ts
 * Geração via OpenAI gpt-image-2.6-flare, qualidade medium (~US$ 0,05–0,06 por retrato, medido em 30/11/2026).
 * Envia a referência borrada do card (composição) + as fotos da cliente (identidade) + o prompt do estilo.
 */

import fs from 'fs';
import OpenAI, { toFile } from 'openai';
import { PROMPTS, buildPrompt, referenceFor } from './generate';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = 'gpt-image-2.6-flare';
const QUALITY = 'medium' as const;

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
): Promise<{ imageBase64: string; mimeType: string }> {
  const subs = PROMPTS[moldId];
  if (!subs) throw new Error(`Mold ID não encontrado: ${moldId}`);
  const styleKey = subs[subStyle] ? subStyle : Object.keys(subs)[0];
  const fin = finish === 'color' ? 'color' : 'pb';

  const refPath = referenceFor(moldId, styleKey, fin);
  const prompt = buildPrompt(moldId, styleKey, fin, !!refPath);
  const people = await toImageFiles(images);
  const files = refPath
    ? [await toFile(fs.readFileSync(refPath), 'referencia.jpg', { type: 'image/jpeg' }), ...people]
    : people;

  console.log(`[openai] Iniciando geração — moldId=${moldId}/${styleKey}/${fin} quality=${QUALITY} referência=${refPath ? 'sim' : 'não'} fotos=${people.length}`);

  const response = await client.images.edit({ model: MODEL, image: files as any, prompt, quality: QUALITY });

  const imageBase64 = response.data?.[0]?.b64_json;
  if (!imageBase64) throw new Error('OpenAI não retornou imagem na resposta.');
  console.log(`[openai] Geração concluída — moldId=${moldId}`);
  return { imageBase64, mimeType: 'image/png' };
}

/** Geração com prompt livre — sem lookup de PROMPTS, sem moldId */
export async function generatePortraitCustom(
  prompt: string,
  images: string[],
): Promise<{ imageBase64: string; mimeType: string }> {
  const files = await toImageFiles(images);
  console.log(`[openai] Custom generation — ${files.length} imagem(ns), prompt: ${prompt.slice(0, 80)}...`);
  const response = await client.images.edit({ model: MODEL, image: files as any, prompt, quality: QUALITY });
  const imageBase64 = response.data?.[0]?.b64_json;
  if (!imageBase64) throw new Error('OpenAI não retornou imagem na resposta.');
  return { imageBase64, mimeType: 'image/png' };
}
