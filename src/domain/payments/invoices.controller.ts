// src/domain/payments/invoices.controller.ts
import type { Request, Response } from "express";
import {
  createInvoice,
  listInvoicesForMerchant,
  getInvoiceById as getInvoiceByIdService,
  updateInvoiceStatus,
  getInvoiceWithPaymentsForMerchant, // ✅ YENİ
} from "./invoice.service";
import type { InvoiceStatus } from "./payments.types";

/** İzin verilen invoice status seti – hem create hem update için ortak kullanıyoruz */
const ALLOWED_STATUSES: InvoiceStatus[] = [
  "draft",
  "sent",
  "partial",
  "paid",
  "overdue",
  "cancelled",
  "refunded",
  "disputed",
];

/** BigInt alanlarını JSON için güvenli hale getir (string'e çevir) */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v
    ),
  );
}

/**
 * GET /api/merchant/invoices
 * Query:
 *  - status?    (opsiyonel, draft/sent/paid/overdue/...)
 *  - limit?     (opsiyonel, default 50)
 *
 * Faz-3:
 *  - merchantId auth middleware'den gelir (req.merchant.id)
 */
const listInvoices = async (req: Request, res: Response) => {
  try {
    // authMerchant middleware'den gelen context
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { status, limit } = req.query as {
      status?: string;
      limit?: string;
    };

    let parsedLimit = Number.parseInt(limit || "50", 10);
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      parsedLimit = 50;
    }
    if (parsedLimit > 100) parsedLimit = 100;

    // status valid mi?
    let statusFilter: InvoiceStatus | undefined;
    if (status) {
      if (!ALLOWED_STATUSES.includes(status as InvoiceStatus)) {
        return res.status(400).json({
          ok: false,
          error: {
            message: `Geçersiz invoice status: ${status}`,
          },
        });
      }
      statusFilter = status as InvoiceStatus;
    }

    const invoices = await listInvoicesForMerchant({
      merchantId,
      status: statusFilter,
      limit: parsedLimit,
    });

    const safeInvoices = serializeBigInt(invoices);

    return res.json({
      ok: true,
      data: {
        items: safeInvoices,
        total: safeInvoices.length,
      },
    });
  } catch (err) {
    console.error("[invoices.controller] listInvoices error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Invoice listesi alınırken bir hata oluştu",
      },
    });
  }
};

/**
 * GET /api/merchant/invoices/:id
 * Tekil invoice detayı
 *
 * Faz-3:
 *  - Sadece ilgili merchant'ın invoice'ını görür (authMerchant)
 */
const getInvoiceById = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { id } = req.params;

    const invoice = await getInvoiceByIdService(id);

    if (!invoice || invoice.merchantId !== merchantId) {
      return res.status(404).json({
        ok: false,
        error: { message: "Invoice bulunamadı" },
      });
    }

    const safeInvoice = serializeBigInt(invoice);

    return res.json({
      ok: true,
      data: {
        invoice: safeInvoice,
      },
    });
  } catch (err) {
    console.error("[invoices.controller] getInvoiceById error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Invoice detayı alınırken bir hata oluştu",
      },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  GET /api/merchant/invoices/:id/with-payments                      */
/* ------------------------------------------------------------------ */

/**
 * Invoice + ilgili ödemeleri (aynı müşteri altındaki) dönen endpoint.
 *
 * Response:
 *  {
 *    invoice: { ... },
 *    payments: [ ... ],
 *    paymentsSummary: { totalPaidAtomic, count }
 *  }
 */
const getInvoiceWithPayments = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const result = await getInvoiceWithPaymentsForMerchant(merchantId, id);

    if (!result) {
      return res.status(404).json({
        ok: false,
        error: { message: "Invoice bulunamadı" },
      });
    }

    const safe = serializeBigInt(result);

    return res.json({
      ok: true,
      data: safe,
    });
  } catch (err) {
    console.error("[invoices.controller] getInvoiceWithPayments error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        // 🔴 Senin frontend'de gördüğün mesaj tam olarak bu
        message: "Invoice + payments detayı alınırken bir hata oluştu",
      },
    });
  }
};

/**
 * POST /api/merchant/invoices
 * Body:
 *  - currency   (zorunlu – USD, EUR, TRY, BRL, AED vs.)
 *  - totalAtomic (zorunlu – bigint/number/string)
 *  - customerId? (opsiyonel)
 *  - dueDate?    (ISO string, opsiyonel)
 *  - status?     (opsiyonel, draft/sent/paid/...)
 *  - metadata?   (opsiyonel JSON)
 *
 * Faz-3:
 *  - merchantId body'den değil, auth'tan (req.merchant.id) gelir.
 */
const createInvoiceHandler = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const {
      customerId,
      currency,
      totalAtomic,
      dueDate,
      status,
      metadata,
    } = req.body || {};

    if (!currency || totalAtomic === undefined) {
      return res.status(400).json({
        ok: false,
        error: {
          message: "currency ve totalAtomic zorunludur",
        },
      });
    }

    // status varsa validate et
    let statusValue: InvoiceStatus | undefined;
    if (status) {
      if (!ALLOWED_STATUSES.includes(status as InvoiceStatus)) {
        return res.status(400).json({
          ok: false,
          error: {
            message: `Geçersiz invoice status: ${status}`,
          },
        });
      }
      statusValue = status as InvoiceStatus;
    }

    // dueDate string geldiyse Date'e çevir
    let dueDateValue: Date | undefined;
    if (dueDate) {
      const d = new Date(dueDate);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({
          ok: false,
          error: { message: "Geçersiz dueDate" },
        });
      }
      dueDateValue = d;
    }

    const invoice = await createInvoice({
      merchantId,
      customerId,
      currency,
      totalAtomic,
      dueDate: dueDateValue,
      status: statusValue,
      metadata: metadata ?? {},
    });

    const safeInvoice = serializeBigInt(invoice);

    return res.status(201).json({
      ok: true,
      data: {
        invoice: safeInvoice,
      },
    });
  } catch (err) {
    console.error("[invoices.controller] createInvoice error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Invoice oluşturulurken bir hata oluştu",
      },
    });
  }
};

/**
 * PATCH /api/merchant/invoices/:id/status
 * Body:
 *  - status (zorunlu, draft/sent/partial/paid/overdue/cancelled/refunded/disputed)
 */
const updateInvoiceStatusHandler = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!status) {
      return res.status(400).json({
        ok: false,
        error: { message: "status zorunludur" },
      });
    }

    if (!ALLOWED_STATUSES.includes(status as InvoiceStatus)) {
      return res.status(400).json({
        ok: false,
        error: {
          message: `Geçersiz invoice status: ${status}`,
        },
      });
    }

    const invoice = await updateInvoiceStatus(id, status);
    const safeInvoice = serializeBigInt(invoice);

    return res.json({
      ok: true,
      data: {
        invoice: safeInvoice,
      },
    });
  } catch (err: any) {
    console.error("[invoices.controller] updateInvoiceStatus error:", err);

    // Prisma "not found" (P2025) hatasını 404'e mapliyoruz
    if (err?.code === "P2025") {
      return res.status(404).json({
        ok: false,
        error: { message: "Invoice bulunamadı" },
      });
    }

    return res.status(500).json({
      ok: false,
      error: {
        message: "Invoice status güncellenirken bir hata oluştu",
      },
    });
  }
};

export {
  listInvoices,
  getInvoiceById,
  getInvoiceWithPayments,      // ✅ YENİ
  createInvoiceHandler,
  updateInvoiceStatusHandler,
};
