/**
 * video.ts
 * Geração do vídeo animado a partir da foto do cliente — Kling AI, API oficial
 * (kling.ai/dev), não via revendedor. Gera 1 vídeo por chamada — pedidos com
 * várias fotos chamam essa função uma vez por foto (ver routes.ts).
 */
import { ANIMATION_STYLES } from "../src/lib/styles";

const KLING_BASE = "https://api-singapore.klingai.com";
const POLL_INTERVAL_MS = 8_000;
const TIMEOUT_MS = 9 * 60 * 1000; // modo "professional" demora mais que o "std"

export interface GenerateVideoInput {
  photo: { image: string; styleId: string };
}

const NEGATIVE_PROMPT =
  "camera movement, camera zoom, camera pan, zoom in, zoom out, static camera drifting, " +
  "parallax, Ken Burns effect, distorted face, extra limbs, morphing identity, " +
  "slow motion, slowed down movement, time-lapse, dreamlike floating motion, lingering movement";

function buildPrompt(styleId: string): string {
  const style = ANIMATION_STYLES.find((s) => s.id === styleId);
  const base =
    "Animate this exact photo into a short, natural, photorealistic looping video, with all movement happening " +
    "at normal, real-time human speed — not slow motion, not a time-lapse, not lingering or delayed movement. " +
    "The camera stays completely fixed — no zoom, no pan, no camera movement of any kind. Only the people in the " +
    "photo move, naturally and at ordinary real-life speed. Keep the people's faces, identities, expressions and " +
    "appearance completely realistic and unchanged — do not distort or replace any face. ";
  return base + (style?.videoPrompt ?? "Add the single most natural motion that fits this exact photo, at normal real-time speed.");
}

/** Só cria a task no Kling e devolve o taskId — quem chama deve persistir esse id
 * antes de esperar (pollVideoTask), pra dar pra retomar caso o servidor caia no meio. */
export async function submitVideoTask(photo: { image: string; styleId: string }): Promise<string> {
  const apiKey = process.env.KLING_API_KEY;
  if (!apiKey) throw new Error("KLING_API_KEY não configurada.");
  if (!photo) throw new Error("Nenhuma foto enviada pra gerar o vídeo.");

  const match = photo.image.match(/^data:image\/\w+;base64,(.+)$/);
  const imageBase64 = match?.[1] ?? photo.image;

  console.log(`[Kling] Iniciando geração — styleId=${photo.styleId}`);
  const submitRes = await fetch(`${KLING_BASE}/v1/videos/image2video`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model_name: "kling-v1-6",
      image: imageBase64,
      prompt: buildPrompt(photo.styleId),
      negative_prompt: NEGATIVE_PROMPT,
      duration: "5",
      mode: "pro",
      cfg_scale: 1.0,
      generate_audio: false,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!submitRes.ok) {
    throw new Error(`Kling retornou ${submitRes.status} ao iniciar: ${await submitRes.text()}`);
  }
  const submitJson = await submitRes.json();
  const taskId = submitJson.data?.task_id;
  if (!taskId) throw new Error(`Kling não retornou task_id: ${JSON.stringify(submitJson)}`);

  console.log(`[Kling] Task criada — taskId=${taskId} status inicial=${submitJson.data?.task_status}`);
  return taskId;
}

/** Espera uma task do Kling terminar (já criada via submitVideoTask) e baixa o vídeo pronto.
 * Pode ser chamado de novo pra retomar o acompanhamento de uma task após um restart. */
export async function pollVideoTask(taskId: string): Promise<Buffer> {
  const apiKey = process.env.KLING_API_KEY;
  if (!apiKey) throw new Error("KLING_API_KEY não configurada.");

  const deadline = Date.now() + TIMEOUT_MS;
  let status = "";
  let taskResult: any;
  while (status !== "succeed") {
    if (Date.now() > deadline) throw new Error("Tempo limite gerando vídeo no Kling.");
    const pollRes = await fetch(`${KLING_BASE}/v1/videos/image2video/${taskId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(20_000),
    });
    if (!pollRes.ok) throw new Error(`Erro ao consultar status do Kling: ${pollRes.status}`);
    const pollJson = await pollRes.json();
    status = pollJson.data?.task_status;
    taskResult = pollJson.data;
    console.log(`[Kling] Poll — status=${status}`);
    if (status === "failed") {
      throw new Error(`Kling falhou: ${pollJson.data?.task_status_msg || JSON.stringify(pollJson)}`);
    }
    if (status !== "succeed") await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }

  console.log(`[Kling] Vídeo gerado, baixando...`);
  const videoUrl = taskResult?.task_result?.videos?.[0]?.url;
  if (!videoUrl) {
    console.error("[Kling] Resposta sem vídeo:", JSON.stringify(taskResult));
    throw new Error("Kling concluiu mas não retornou vídeo.");
  }

  const videoRes = await fetch(videoUrl);
  if (!videoRes.ok) throw new Error(`Erro ao baixar vídeo gerado: ${videoRes.status}`);
  return Buffer.from(await videoRes.arrayBuffer());
}

export async function generateVideo({ photo }: GenerateVideoInput): Promise<Buffer> {
  const taskId = await submitVideoTask(photo);
  return pollVideoTask(taskId);
}
