/**
 * storage.ts
 * Persiste os dados do pedido (foto enviada, estilo, pacote, contato) no Supabase Storage
 * assim que o Pix é gerado — sobrevive a um restart do servidor entre a criação do
 * pedido e a confirmação do pagamento (mesmo padrão do Retravium: memória + backup em JSON).
 */
import { createClient } from "@supabase/supabase-js";

const BUCKET = "reviva-orders";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export interface OrderPhoto {
  image: string; // base64
  styleId: string; // animação escolhida pra essa foto especificamente
  klingTaskId?: string; // preenchido assim que a geração começa — permite retomar após um restart
  delivered?: boolean; // true quando o vídeo já foi gerado e enviado por WhatsApp
}

export interface OrderData {
  orderId: string; // id do pedido no Appmax
  appmaxCustomerId: number;
  name: string;
  phone: string;
  cpf: string;
  packageId: string;
  photos: OrderPhoto[]; // começa com 1 (do funil), completa até photosNeeded
  photosNeeded: number; // quantidade de fotos do pacote comprado
  createdAt: number;
  status: "pending" | "paid";
}

const memOrders = new Map<string, OrderData>();

export async function ensureBucket(): Promise<void> {
  const { data: buckets } = await supabase.storage.listBuckets();
  if (!buckets?.some((b) => b.name === BUCKET)) {
    await supabase.storage.createBucket(BUCKET, { public: true });
    console.log(`[Supabase] Bucket "${BUCKET}" criado.`);
  }
}

export async function saveOrder(order: OrderData): Promise<void> {
  memOrders.set(order.orderId, order);
  try {
    await supabase.storage
      .from(BUCKET)
      .upload(`${order.orderId}.json`, Buffer.from(JSON.stringify(order)), {
        contentType: "application/json",
        upsert: true,
      });
  } catch (e: any) {
    console.error(`[Storage] Erro ao persistir pedido ${order.orderId}:`, e.message);
  }
}

export async function getOrder(orderId: string): Promise<OrderData | null> {
  const cached = memOrders.get(orderId);
  if (cached) return cached;
  try {
    const { data, error } = await supabase.storage.from(BUCKET).download(`${orderId}.json`);
    if (error || !data) return null;
    const order = JSON.parse(await data.text()) as OrderData;
    memOrders.set(orderId, order);
    return order;
  } catch {
    return null;
  }
}

export async function markOrderPaid(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (!order) return;
  order.status = "paid";
  await saveOrder(order);
}

/** Acrescenta uma foto (+ estilo escolhido pra ela) enviada depois do pagamento. */
export async function addPhotoToOrder(orderId: string, photo: OrderPhoto): Promise<OrderData | null> {
  const order = await getOrder(orderId);
  if (!order) return null;
  if (order.photos.length >= order.photosNeeded) return order; // já completo, ignora envio extra
  order.photos.push(photo);
  await saveOrder(order);
  return order;
}

/** Confere se o vídeo dessa foto já existe no Storage — usado antes de (re)gerar, pra não
 * duplicar geração (e gasto no Kling) de pedidos antigos que ainda não tinham o campo "delivered". */
export async function videoAlreadyExists(orderId: string, photoIndex: number): Promise<boolean> {
  const path = `${orderId}-video-${photoIndex}.mp4`;
  const { data, error } = await supabase.storage.from(BUCKET).list("", { search: path });
  if (error) return false;
  return !!data?.some((f) => f.name === path);
}

/** Marca que a geração dessa foto começou — salva o taskId do Kling pra dar pra retomar
 * o acompanhamento caso o servidor reinicie no meio da espera. */
export async function markPhotoTaskId(orderId: string, photoIndex: number, taskId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (!order?.photos[photoIndex]) return;
  order.photos[photoIndex].klingTaskId = taskId;
  await saveOrder(order);
}

/** Marca que o vídeo dessa foto já foi gerado e entregue por WhatsApp. */
export async function markPhotoDelivered(orderId: string, photoIndex: number): Promise<void> {
  const order = await getOrder(orderId);
  if (!order?.photos[photoIndex]) return;
  order.photos[photoIndex].delivered = true;
  await saveOrder(order);
}

/** Lista todos os pedidos pagos com pelo menos uma foto ainda não entregue — usada na
 * inicialização do servidor pra retomar gerações que ficaram órfãs num restart anterior. */
export async function listPaidOrdersWithPendingVideos(): Promise<OrderData[]> {
  const { data: files, error } = await supabase.storage.from(BUCKET).list("", { limit: 1000 });
  if (error || !files) {
    console.error("[Storage] Erro ao listar pedidos:", error?.message);
    return [];
  }

  const orders: OrderData[] = [];
  for (const file of files) {
    if (!file.name.endsWith(".json")) continue;
    const orderId = file.name.replace(/\.json$/, "");
    const order = await getOrder(orderId);
    if (!order || order.status !== "paid") continue;
    const hasPending = order.photos.some((p) => !p.delivered);
    if (hasPending) orders.push(order);
  }
  return orders;
}

/** Sobe uma foto (base64) temporariamente e devolve a URL pública — alguns providers de
 * vídeo (ex: Luma) exigem URL pública em vez de aceitar a imagem em base64 direto. */
export async function savePhotoPublicly(orderId: string, index: number, photoBase64: string): Promise<string> {
  const match = photoBase64.match(/^data:(image\/\w+);base64,(.+)$/);
  const contentType = match?.[1] ?? "image/jpeg";
  const buffer = Buffer.from(match?.[2] ?? photoBase64, "base64");
  const ext = contentType.split("/")[1] ?? "jpg";
  const path = `${orderId}-source-${index}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, { contentType, upsert: true });
  if (error) throw new Error(`Erro ao subir foto de origem: ${error.message}`);
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Sobe o vídeo gerado (de uma foto específica do pedido) e devolve a URL pública —
 * usada pra mandar no WhatsApp via Z-API. Cada foto do pacote gera seu próprio arquivo. */
export async function saveGeneratedVideo(orderId: string, videoBuffer: Buffer, photoIndex = 0): Promise<string> {
  const path = `${orderId}-video-${photoIndex}.mp4`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, videoBuffer, { contentType: "video/mp4", upsert: true });
  if (error) throw new Error(`Erro ao subir vídeo gerado: ${error.message}`);
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
