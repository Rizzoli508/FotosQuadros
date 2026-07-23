import type { Express } from "express";
import { randomUUID } from "crypto";
import { PACKAGES, applyCoupon } from "../src/lib/pricing";
import {
  appmaxGetOrCreateCustomer,
  appmaxCreateOrder,
  appmaxCreatePix,
  appmaxCreateCreditCard,
  appmaxGetOrderStatus,
} from "./appmax";
import {
  saveOrder,
  getOrder,
  markOrderPaid,
  addPhotoToOrder,
  saveGeneratedVideo,
  ensureBucket,
  markPhotoTaskId,
  markPhotoDelivered,
  listPaidOrdersWithPendingVideos,
  videoAlreadyExists,
  type OrderData,
  type OrderPhoto,
} from "./storage";
import { sendWhatsappVideo, sendWhatsappText } from "./whatsapp";
import { submitVideoTask, pollVideoTask } from "./video";

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5173}`;

export function registerRoutes(app: Express) {
  ensureBucket().catch((e) => console.error("[Storage] Erro ao garantir bucket:", e.message));

  // Validações e criação de cliente/pedido compartilhadas entre Pix e Cartão
  async function createAppmaxOrder(body: any): Promise<{
    orderId: string;
    customerId: number;
    cpf: string;
    pkg: (typeof PACKAGES)[number];
    priceCents: number;
  }> {
    const { name, phone, cpf, packageId, styleId, image, promoCode } = body || {};

    if (!name || !phone || !cpf) {
      throw Object.assign(new Error("Nome, telefone e CPF são obrigatórios."), { status: 400 });
    }
    if (!image) {
      throw Object.assign(new Error("Foto não enviada."), { status: 400 });
    }
    const pkg = PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      throw Object.assign(new Error("Pacote inválido."), { status: 400 });
    }

    const customer = await appmaxGetOrCreateCustomer({ name, email: `${phone}@revivafotos.com.br`, cpf, phone });
    // Preço de lançamento — o timer de 15min é só marketing visual no front (reseta a cada visita),
    // não temos uma sessão de checkout persistida pra validar server-side se "expirou" pra esse usuário.
    // Cupom (ex: REVIVA50 do link de upsell pós-compra) é sempre recalculado aqui, nunca confiando no preço do front.
    const priceCents = applyCoupon(pkg.launchCents, promoCode);
    const sku = `REVIVAFOTOS-${pkg.id.toUpperCase()}`;
    const order = await appmaxCreateOrder(customer.id, `RevivaFotos — ${pkg.label}`, priceCents / 100, sku);
    const orderId = String(order.id);

    await saveOrder({
      orderId,
      appmaxCustomerId: customer.id,
      name,
      phone,
      cpf,
      packageId: pkg.id,
      photos: [{ image, styleId: styleId ?? "surpresa" }],
      photosNeeded: pkg.photoCount,
      createdAt: Date.now(),
      status: "pending",
    });

    return { orderId, customerId: customer.id, cpf, pkg, priceCents };
  }

  // ── Cria pedido + cobrança Pix ──────────────────────────────────────────
  app.post("/api/orders", async (req, res) => {
    try {
      const { orderId, customerId, cpf, pkg, priceCents } = await createAppmaxOrder(req.body);
      const pix = await appmaxCreatePix(Number(orderId), customerId, cpf);

      return res.json({
        orderId,
        qrCode: pix.qrCode,
        pixCopyPaste: pix.pixCopyPaste,
        expiresAt: pix.expiresAt,
        packageLabel: pkg.label,
        priceCents,
      });
    } catch (err: any) {
      console.error("[POST /api/orders] Erro:", err.message, err.cause || "");
      return res.status(err.status || 500).json({ message: err.message || "Não foi possível gerar o Pix. Tente novamente." });
    }
  });

  // ── Cria pedido + cobra no cartão (síncrono — aprova ou recusa na hora) ──
  app.post("/api/orders/card", async (req, res) => {
    try {
      const { card } = req.body || {};
      if (!card?.number || !card?.holderName || !card?.expiryMonth || !card?.expiryYear || !card?.ccv) {
        return res.status(400).json({ message: "Dados do cartão incompletos." });
      }

      const { orderId, customerId, cpf } = await createAppmaxOrder(req.body);
      await appmaxCreateCreditCard(Number(orderId), customerId, cpf, card);

      // Cartão aprovado na hora — não depende de webhook, já libera a entrega
      handlePaid(orderId).catch((e) => console.error("[Delivery] Erro após pagamento no cartão:", e.message));

      return res.json({ orderId, status: "paid" });
    } catch (err: any) {
      console.error("[POST /api/orders/card] Erro:", err.message, err.cause || "");
      return res.status(err.status || 500).json({ message: err.message || "Cartão recusado. Verifique os dados." });
    }
  });

  // ── Polling de status (fallback caso o webhook demore/falhe) ────────────
  app.get("/api/orders/:orderId/status", async (req, res) => {
    try {
      const { orderId } = req.params;
      const stored = await getOrder(orderId);
      if (stored?.status === "paid") return res.json({ status: "paid" });

      const status = await appmaxGetOrderStatus(Number(orderId));
      const isPaid = ["paid", "approved", "aprovado"].includes(status.toLowerCase());
      if (isPaid) {
        await handlePaid(orderId);
      }
      return res.json({ status: isPaid ? "paid" : "pending" });
    } catch (err: any) {
      console.error("[GET /api/orders/:orderId/status] Erro:", err.message);
      return res.status(500).json({ message: "Erro ao consultar status do pedido." });
    }
  });

  // ── Webhook Appmax — dispara a entrega assim que o pagamento é aprovado ─
  const processedWebhooks = new Set<string>();

  app.post("/api/webhooks/appmax", async (req, res) => {
    res.json({ ok: true }); // responde de imediato, processa em background

    const body = req.body || {};
    const orderId = String(body.id || body.order_id || body.order?.id || "");
    const rawStatus = (body.status || body.order?.status || "").toString().toUpperCase();
    const isPaid = ["APPROVED", "PAID", "APROVADO", "COMPLETE", "COMPLETED", "CAPTURED"].includes(rawStatus);

    console.log(`[Webhook Appmax] orderId=${orderId} status=${rawStatus} isPaid=${isPaid}`);
    if (!orderId || !isPaid) return;

    if (processedWebhooks.has(orderId)) return;
    processedWebhooks.add(orderId);
    setTimeout(() => processedWebhooks.delete(orderId), 60 * 60 * 1000);

    await handlePaid(orderId);
  });

  // ── Status de fotos do pedido — usado pela página de upload pós-pagamento ─
  app.get("/api/orders/:orderId/photos-status", async (req, res) => {
    const order = await getOrder(req.params.orderId);
    if (!order) return res.status(404).json({ message: "Pedido não encontrado." });
    return res.json({
      paid: order.status === "paid",
      photosReceived: order.photos.length,
      photosNeeded: order.photosNeeded,
      packageLabel: PACKAGES.find((p) => p.id === order.packageId)?.label ?? order.packageId,
      name: order.name,
    });
  });

  // ── Envio de uma foto extra + estilo escolhido pra ela (pacotes de 3/6 fotos) ─
  // Gera e manda o vídeo dessa foto na hora — não espera as outras fotos do pacote.
  app.post("/api/orders/:orderId/photos", async (req, res) => {
    const { image, styleId } = req.body || {};
    if (!image) return res.status(400).json({ message: "Foto não enviada." });
    if (!styleId) return res.status(400).json({ message: "Escolha uma animação pra essa foto." });

    const order = await addPhotoToOrder(req.params.orderId, { image, styleId });
    if (!order) return res.status(404).json({ message: "Pedido não encontrado." });
    if (order.status !== "paid") return res.status(400).json({ message: "Pedido ainda não foi pago." });

    const photoIndex = order.photos.length - 1;
    const complete = order.photos.length >= order.photosNeeded;

    deliverPhoto(order, photoIndex).catch((e) => console.error("[Delivery] Erro na foto extra:", e.message));
    if (complete) scheduleUpsellMessage(order.orderId, order.name, order.phone);

    return res.json({ photosReceived: order.photos.length, photosNeeded: order.photosNeeded, complete });
  });

  // Chamado assim que um pedido é confirmado como pago — já gera e manda o vídeo da
  // primeira foto (a que veio do funil) e, se o pacote tiver mais fotos, manda o link
  // de upload pra completar o resto — cada foto extra gera e chega no zap separadamente.
  async function handlePaid(orderId: string) {
    await markOrderPaid(orderId);
    const order = await getOrder(orderId);
    if (!order) return;

    // Manda a confirmação/link na hora — não espera o vídeo (que demora minutos) pra avisar o cliente.
    if (order.photosNeeded > 1) {
      const missing = order.photosNeeded - order.photos.length;
      const uploadUrl = `${PUBLIC_BASE_URL}/#enviar-fotos?orderId=${orderId}`;
      await sendWhatsappText(
        order.phone,
        `Pagamento confirmado! ✨ Seu primeiro vídeo já está sendo preparado. Faltam ${missing} foto${missing > 1 ? "s" : ""} pra completar seu pacote — envie aqui, é rapidinho:\n${uploadUrl}`,
      ).catch((e) => console.error("[Delivery] Erro ao enviar link de upload:", e.message));
    } else {
      await sendWhatsappText(
        order.phone,
        `Pagamento confirmado! ✨ Seu vídeo já está sendo preparado, chega aqui em alguns minutos.`,
      ).catch((e) => console.error("[Delivery] Erro ao enviar confirmação:", e.message));
    }

    deliverPhoto(order, 0)
      .then(() => {
        if (order.photosNeeded <= 1) scheduleUpsellMessage(order.orderId, order.name, order.phone);
      })
      .catch((e) => console.error("[Delivery] Erro na primeira foto:", e.message));
  }

  // Gera o vídeo de UMA foto do pedido (pelo índice) e manda por WhatsApp assim que fica pronto.
  // Salva o taskId assim que a geração começa, pra dar pra retomar caso o servidor caia no meio
  // (ver recoverPendingDeliveries, chamada na inicialização).
  async function deliverPhoto(order: OrderData, photoIndex: number) {
    const photo: OrderPhoto | undefined = order.photos[photoIndex];
    if (!photo || photo.delivered) return;

    // Pedidos antigos (de antes do campo "delivered" existir) podem já ter o vídeo pronto
    // no Storage sem estar marcado — confere antes de gerar de novo à toa.
    if (!photo.klingTaskId && (await videoAlreadyExists(order.orderId, photoIndex))) {
      await markPhotoDelivered(order.orderId, photoIndex);
      console.log(`[Delivery] Vídeo já existia — orderId=${order.orderId} fotoIndex=${photoIndex}, só marcando como entregue.`);
      return;
    }

    try {
      let taskId = photo.klingTaskId;
      if (!taskId) {
        taskId = await submitVideoTask(photo);
        await markPhotoTaskId(order.orderId, photoIndex, taskId);
      } else {
        console.log(`[Delivery] Retomando task já em andamento — orderId=${order.orderId} fotoIndex=${photoIndex} taskId=${taskId}`);
      }

      const videoBuffer = await pollVideoTask(taskId);
      const videoUrl = await saveGeneratedVideo(order.orderId, videoBuffer, photoIndex);
      await sendWhatsappVideo(
        order.phone,
        videoUrl,
        `Olá ${order.name}! ✨\n\nSeu vídeo RevivaFotos está pronto! 🎉`,
      );
      await markPhotoDelivered(order.orderId, photoIndex);
      console.log(`[Delivery] Vídeo enviado — orderId=${order.orderId} fotoIndex=${photoIndex}`);
    } catch (err: any) {
      // Se o Kling falhar, avisa que o pagamento foi confirmado e o vídeo está a caminho,
      // em vez de deixar o cliente sem nenhum retorno pra essa foto.
      console.error(`[Delivery] Erro ao gerar/enviar vídeo — orderId=${order.orderId} fotoIndex=${photoIndex}:`, err.message, err.cause || "");
      await sendWhatsappText(
        order.phone,
        `Olá ${order.name}! ✨\n\nSeu pagamento foi confirmado e seu vídeo está sendo preparado com carinho. Assim que ficar pronto, mandamos aqui! 🎬`,
      ).catch(() => {});
    }
  }

  // Roda na inicialização do servidor — retoma a entrega de qualquer foto de pedido pago
  // que ficou pendente (ex: servidor caiu/reiniciou no meio de uma geração).
  async function recoverPendingDeliveries() {
    const orders = await listPaidOrdersWithPendingVideos();
    if (orders.length === 0) return;
    console.log(`[Recovery] ${orders.length} pedido(s) com vídeo pendente — retomando...`);
    for (const order of orders) {
      order.photos.forEach((photo, index) => {
        if (photo.delivered) return;
        deliverPhoto(order, index).catch((e) => console.error(`[Recovery] Erro — orderId=${order.orderId} fotoIndex=${index}:`, e.message));
      });
    }
  }
  recoverPendingDeliveries().catch((e) => console.error("[Recovery] Erro geral:", e.message));

  // ── Upsell: um tempinho depois da entrega, oferece 50% OFF pra próxima compra ──
  const UPSELL_DELAY_MS = 15 * 60 * 1000; // 15 minutos

  function scheduleUpsellMessage(orderId: string, name: string, phone: string) {
    setTimeout(() => {
      const link = `${PUBLIC_BASE_URL}/#criar?promo=REVIVA50`;
      const firstName = name.split(" ")[0];
      sendWhatsappText(
        phone,
        `Oi ${firstName}! 💚 Espero que tenha amado ver sua primeira memória ganhando vida!\n\nSe quiser reviver mais momentos especiais, separei *50% OFF* só pra você — o cupom *REVIVA50* já vem aplicado automaticamente aqui:\n${link}\n\nÉ só escolher a próxima foto e continuar. ✨`,
      ).catch((e) => console.error(`[Upsell] Erro ao enviar — orderId=${orderId}:`, e.message));
    }, UPSELL_DELAY_MS);
  }
}
