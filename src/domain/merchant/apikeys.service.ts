// src/domain/merchant/apikeys.service.ts

import { randomBytes, createHash } from "crypto";
import { prisma } from "../../core/db/prismaClient";

export interface CreateApiKeyInput {
  merchantId: string;
  name?: string;
  scopes?: string[];
}

/** Rastgele API key üretir (64 char hex). */
function generatePlainKey(): string {
  return randomBytes(32).toString("hex");
}

/** SHA-256 hash (dev için gayet yeterli). */
function hashKey(plainKey: string): string {
  return createHash("sha256").update(plainKey).digest("hex");
}

/**
 * Belirli bir merchant için API key listesini döner.
 */
export async function listApiKeysForMerchant(merchantId: string) {
  if (!merchantId) throw new Error("merchantId zorunludur");

  const keys = await prisma.apiKey.findMany({
    where: { merchantId },
    orderBy: { createdAt: "desc" },
  });

  return keys;
}

/**
 * Yeni API key oluşturur:
 *  - plainKey üretir
 *  - hash'ini DB'ye yazar
 *  - plainKey'i sadece response'ta döner
 */
export async function createApiKeyForMerchant(input: CreateApiKeyInput) {
  const { merchantId, name, scopes } = input;
  if (!merchantId) throw new Error("merchantId zorunludur");

  const plainKey = generatePlainKey();
  const secretHash = hashKey(plainKey);

  const record = await prisma.apiKey.create({
    data: {
      merchantId,
      name: name ?? "default",
      secretHash,
      scopes: scopes ?? [],
    },
  });

  return {
    apiKey: record,
    plainKey,
  };
}

/**
 * Hard delete: API key'i tamamen siler.
 */
export async function deleteApiKeyForMerchant(
  merchantId: string,
  keyId: string,
) {
  if (!merchantId) throw new Error("merchantId zorunludur");
  if (!keyId) throw new Error("keyId zorunludur");

  await prisma.apiKey.deleteMany({
    where: {
      id: keyId,
      merchantId,
    },
  });

  return { ok: true };
}
