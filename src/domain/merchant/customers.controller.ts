import type { Request, Response } from "express";
import {
  listMerchantCustomers,
  getMerchantCustomerById,
  listMerchantCustomerInvoices,
  listMerchantCustomerSubscriptions,
} from "./customers.service";

// FAZ-3: auth henüz yok, test merchant sabit.
// İleride auth middleware'den (req.merchant.id) gelecek.
const TEST_MERCHANT_ID = "test-merchant-1";

function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? v.toString() : v))
  );
}

/**
 * GET /api/merchant/customers
 *
 * Query:
 *  - page?: number
 *  - pageSize?: number
 *  - search?: string
 *  - status?: string
 *  - country?: string
 */
export const listCustomersForCurrentMerchant = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;

    const { page, pageSize, search, status, country } = req.query as {
      page?: string;
      pageSize?: string;
      search?: string;
      status?: string;
      country?: string;
    };

    const parsedPage = Number.parseInt(page || "1", 10);
    const parsedPageSize = Number.parseInt(pageSize || "20", 10);

    const safePage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safePageSize =
      Number.isFinite(parsedPageSize) && parsedPageSize > 0 ? parsedPageSize : 20;

    const result = await listMerchantCustomers({
      merchantId,
      page: safePage,
      pageSize: safePageSize,
      search: search || undefined,
      status: status || undefined,
      country: country || undefined,
    });

    const safeResult = serializeBigInt(result);

    return res.json({
      ok: true,
      data: safeResult,
    });
  } catch (err) {
    console.error("[customers.controller] listCustomers error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Customers listesi alınırken bir hata oluştu" },
    });
  }
};

/**
 * GET /api/merchant/customers/:id
 *
 * Customer summary + invoices + payments + subscriptions
 */
export const getCustomerDetailForCurrentMerchant = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const detail = await getMerchantCustomerById({
      merchantId,
      customerId: id,
    });

    if (!detail) {
      return res.status(404).json({
        ok: false,
        error: { message: "Customer bulunamadı" },
      });
    }

    const safeDetail = serializeBigInt(detail);

    return res.json({
      ok: true,
      data: safeDetail,
    });
  } catch (err) {
    console.error("[customers.controller] getCustomerDetail error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Customer detayı alınırken bir hata oluştu" },
    });
  }
};

/**
 * GET /api/merchant/customers/:id/invoices
 *
 * Query:
 *  - limit?: number
 */
export const listCustomerInvoicesForCurrentMerchant = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const { limit } = req.query as { limit?: string };
    const parsedLimit = Number.parseInt(limit || "20", 10);
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 20;

    const items = await listMerchantCustomerInvoices({
      merchantId,
      customerId: id,
      limit: safeLimit,
    });

    if (!items) {
      return res.status(404).json({
        ok: false,
        error: { message: "Customer bulunamadı" },
      });
    }

    const safeItems = serializeBigInt(items);

    return res.json({
      ok: true,
      data: {
        items: safeItems,
        total: safeItems.length,
      },
    });
  } catch (err) {
    console.error("[customers.controller] listCustomerInvoices error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Customer invoices alınırken bir hata oluştu" },
    });
  }
};

/**
 * GET /api/merchant/customers/:id/subscriptions
 *
 * Query:
 *  - limit?: number
 */
export const listCustomerSubscriptionsForCurrentMerchant = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const { limit } = req.query as { limit?: string };
    const parsedLimit = Number.parseInt(limit || "20", 10);
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 20;

    const items = await listMerchantCustomerSubscriptions({
      merchantId,
      customerId: id,
      limit: safeLimit,
    });

    if (!items) {
      return res.status(404).json({
        ok: false,
        error: { message: "Customer bulunamadı" },
      });
    }

    const safeItems = serializeBigInt(items);

    return res.json({
      ok: true,
      data: {
        items: safeItems,
        total: safeItems.length,
      },
    });
  } catch (err) {
    console.error("[customers.controller] listCustomerSubscriptions error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Customer subscriptions alınırken bir hata oluştu" },
    });
  }
};
