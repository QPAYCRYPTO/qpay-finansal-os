// src/domain/merchant/webhooks.service.ts
import { randomBytes } from "crypto";
import { prisma } from "../../core/db/prismaClient";

export type CreateWebhookInput = {
  merchantId: string;
  url: string;
  events: string[];
  secret?: string;
};

export type UpdateWebhookInput = {
  merchantId: string;
  webhookId: string;
  url?: string;
  events?: string[];
  rotateSecret?: boolean;
};

function generateSecret(): string {
  // 32 byte → 64 char hex
  return randomBytes(32).toString("hex");
}

/**
 * Merchant için webhook listesi
 */
export async function listWebhooksForMerchant(merchantId: string) {
  const items = await prisma.webhook.findMany({
    where: { merchantId },
    orderBy: { createdAt: "desc" },
  });

  const total = await prisma.webhook.count({
    where: { merchantId },
  });

  return { items, total };
}

/**
 * Yeni webhook oluştur
 *
 * Secret:
 *  - payload.secret var ise onu kullan
 *  - yoksa backend random üretir
 */
export async function createWebhookForMerchant(input: CreateWebhookInput) {
  const { merchantId, url, events, secret } = input;

  if (!url) {
    throw new Error("Webhook URL zorunludur");
  }

  const normalizedEvents = Array.isArray(events)
    ? events.map((e) => String(e).trim()).filter(Boolean)
    : [];

  if (normalizedEvents.length === 0) {
    throw new Error("En az bir event seçilmelidir");
  }

  const finalSecret = secret && secret.trim().length > 0
    ? secret.trim()
    : generateSecret();

  const webhook = await prisma.webhook.create({
    data: {
      merchantId,
      url,
      events: normalizedEvents,
      secret: finalSecret,
    },
  });

  return webhook;
}

/**
 * Mevcut webhook'u güncelle
 *
 * - URL ve events opsiyonel
 * - rotateSecret true ise secret yenilenir
 */
export async function updateWebhookForMerchant(input: UpdateWebhookInput) {
  const { merchantId, webhookId, url, events, rotateSecret } = input;

  const data: Record<string, unknown> = {};

  if (url != null) {
    data.url = url;
  }

  if (events) {
    const normalizedEvents = Array.isArray(events)
      ? events.map((e) => String(e).trim()).filter(Boolean)
      : [];
    if (normalizedEvents.length === 0) {
      throw new Error("En az bir event seçilmelidir");
    }
    data.events = normalizedEvents;
  }

  if (rotateSecret) {
    data.secret = generateSecret();
  }

  if (Object.keys(data).length === 0) {
    // Hiçbir alan değişmiyorsa boş update yapmaya gerek yok
    return prisma.webhook.findFirst({
      where: { id: webhookId, merchantId },
    });
  }

  const updated = await prisma.webhook.updateMany({
    where: {
      id: webhookId,
      merchantId,
    },
    data,
  });

  if (updated.count === 0) {
    return null;
  }

  return prisma.webhook.findFirst({
    where: { id: webhookId, merchantId },
  });
}

/**
 * Webhook sil
 */
export async function deleteWebhookForMerchant(
  merchantId: string,
  webhookId: string,
) {
  const result = await prisma.webhook.deleteMany({
    where: {
      id: webhookId,
      merchantId,
    },
  });

  return {
    deletedCount: result.count,
  };
}
