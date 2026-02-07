// src/middleware/auth.ts
import type { Request, Response, NextFunction } from "express";

// Geçici Faz-3 tipi: ileride global type augmentation'a taşırız.
type MerchantContext = {
  id: string;
  name?: string;
  role?: "owner" | "admin" | "user";
};

type AdminContext = {
  id: string;
  email?: string;
  role?: "superadmin" | "finance" | "support";
};

/**
 * Geçici util: request objesine merchant context ekler.
 * Şimdilik type-safe olsun diye minimal cast kullanıyoruz.
 */
function attachMerchant(req: Request, merchant: MerchantContext) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyReq = req as any;
  anyReq.merchant = merchant;
}

/**
 * Geçici util: request objesine admin context ekler.
 */
function attachAdmin(req: Request, admin: AdminContext) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyReq = req as any;
  anyReq.admin = admin;
}

/**
 * Opsiyonel auth middleware (public / health vs. için)
 * Şimdilik sadece stub olarak kalıyor.
 */
export function authOptional(
  _req: Request,
  _res: Response,
  next: NextFunction,
) {
  // ileride req.user vs. eklenecek
  next();
}

/**
 * Merchant korumalı endpoint'ler için auth middleware
 *
 * Faz-3 geçici davranış:
 *  - Hardcoded "test-merchant-1" merchant context'i set ediyor.
 *  - İleride:
 *    - Authorization header (JWT / API key)
 *    - DB'den merchant lookup
 *    - role / permission kontrol
 * ile gerçek kimlik doğrulamaya dönüşecek.
 */
export function authMerchant(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  // TODO: Faz-4'te buraya gerçek auth logic gelecek.
  attachMerchant(req, {
    id: "test-merchant-1",
    name: "Test Merchant",
    role: "owner",
  });

  next();
}

/**
 * Admin korumalı endpoint'ler için auth middleware
 *
 * Faz-3 geçici davranış:
 *  - Hardcoded "admin-1" admin context'i set ediyor.
 *  - İleride:
 *    - JWT / session
 *    - role bazlı izin kontrolü
 * ile gerçek admin auth'a geçilecek.
 */
export function authAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  // TODO: Faz-4'te gerçek admin auth
  attachAdmin(req, {
    id: "admin-1",
    email: "admin@example.com",
    role: "superadmin",
  });

  next();
}
