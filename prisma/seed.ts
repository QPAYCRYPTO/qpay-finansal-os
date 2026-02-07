// prisma/seed.ts
/* eslint-disable */

// Node typings yok => ts-node require/process bilmiyor.
// tsconfig’e dokunmadan burada declare ediyoruz.
declare function require(name: string): any;
declare const process: any;

// ✅ PROJEDEKİ HAZIR PRISMA INSTANCE'I KULLAN:
const { prisma } = require("../src/core/prisma");


async function main() {
  console.log("Seeding QPay Financial OS core tables...");

  // 1) Regions
  const regions = [
    { code: "UAE", name: "United Arab Emirates" },
    { code: "KSA", name: "Saudi Arabia" },
    { code: "QAT", name: "Qatar" },
    { code: "TR", name: "Turkey" },
    { code: "SG", name: "Singapore" },
    { code: "HK", name: "Hong Kong" },
    { code: "BR", name: "Brazil" },
    { code: "EU", name: "European Union" },
  ];

  for (const r of regions) {
    await prisma.region.upsert({
      where: { code: r.code },
      update: { name: r.name },
      create: { code: r.code, name: r.name },
    });
  }

  // 2) Chains
  const chains = [
    { code: "TRON", name: "TRON", nativeSymbol: "TRX" },
    { code: "BSC", name: "BNB Smart Chain", nativeSymbol: "BNB" },
    { code: "ETH", name: "Ethereum", nativeSymbol: "ETH" },
    { code: "BTC", name: "Bitcoin", nativeSymbol: "BTC" },
  ];

  for (const c of chains) {
    await prisma.chain.upsert({
      where: { code: c.code },
      update: { name: c.name, nativeSymbol: c.nativeSymbol },
      create: { code: c.code, name: c.name, nativeSymbol: c.nativeSymbol },
    });
  }

  const tron = await prisma.chain.findUnique({ where: { code: "TRON" } });
  const bsc = await prisma.chain.findUnique({ where: { code: "BSC" } });
  const eth = await prisma.chain.findUnique({ where: { code: "ETH" } });
  const btc = await prisma.chain.findUnique({ where: { code: "BTC" } });
  if (!tron || !bsc || !eth || !btc) throw new Error("Chains not found after seed");

  // 3) Assets
  const assets = [
    { code: "USDT_TRC20", symbol: "USDT", name: "Tether USD (TRC20)", decimals: 6, chainId: tron.id, isStable: true },
    { code: "USDT_BEP20", symbol: "USDT", name: "Tether USD (BEP20)", decimals: 6, chainId: bsc.id, isStable: true },
    { code: "USDC_ETH", symbol: "USDC", name: "USD Coin (ERC20)", decimals: 6, chainId: eth.id, isStable: true },
    { code: "BTC", symbol: "BTC", name: "Bitcoin", decimals: 8, chainId: btc.id, isStable: false },
    { code: "ETH", symbol: "ETH", name: "Ethereum", decimals: 18, chainId: eth.id, isStable: false },
    { code: "BNB", symbol: "BNB", name: "BNB", decimals: 18, chainId: bsc.id, isStable: false },
  ];

  for (const a of assets) {
    await prisma.asset.upsert({
      where: { code: a.code },
      update: {
        symbol: a.symbol,
        name: a.name,
        chainId: a.chainId,
        decimals: a.decimals,
        isStable: a.isStable,
        isActive: true,
      },
      create: {
        code: a.code,
        symbol: a.symbol,
        name: a.name,
        chainId: a.chainId,
        decimals: a.decimals,
        isStable: a.isStable,
        isActive: true,
      },
    });
  }

  // 4) Test Merchant
  const trRegion = await prisma.region.findUnique({ where: { code: "TR" } });

  const merchantData: any = {
    id: "test-merchant-1",
    name: "Test Merchant 1",
    email: "test-merchant-1@qpay.local",
    language: "en",
    tier: "starter",
    status: "active",
    ...(trRegion?.id ? { regionId: trRegion.id } : {}),
  };

  await prisma.merchant.upsert({
    where: { id: "test-merchant-1" },
    update: merchantData,
    create: merchantData,
  });

  // 5) Customers (ekran boş gelmesin)
  const customers = [
    { email: "alice@example.com", phone: "+905551111111", country: "TR", status: "active", riskScore: 12 },
    { email: "bob@example.com", phone: "+905552222222", country: "TR", status: "active", riskScore: 35 },
    { email: "carol@example.com", phone: "+971501234567", country: "UAE", status: "active", riskScore: 5 },
  ];

  const createdCustomers = [];
  for (const c of customers) {
    const existing = await prisma.customer.findFirst({
      where: { merchantId: "test-merchant-1", email: c.email },
      select: { id: true },
    });

    const row = existing
      ? await prisma.customer.update({
          where: { id: existing.id },
          data: { phone: c.phone, country: c.country, status: c.status, riskScore: c.riskScore },
        })
      : await prisma.customer.create({
          data: {
            merchantId: "test-merchant-1",
            email: c.email,
            phone: c.phone,
            country: c.country,
            status: c.status,
            riskScore: c.riskScore,
          },
        });

    createdCustomers.push(row);
  }

  // 6) 1 invoice + 1 payment (counts/detail dolsun)
  const asset = await prisma.asset.findUnique({ where: { code: "USDT_BEP20" } });
  if (!asset) throw new Error("Asset USDT_BEP20 not found");

  const c0 = createdCustomers[0];
  if (c0) {
    const inv = await prisma.invoice.create({
      data: {
        merchantId: "test-merchant-1",
        customerId: c0.id,
        currency: "USD",
        totalAtomic: 1250000n,
        status: "paid",
      },
    });

    await prisma.payment.create({
      data: {
        merchantId: "test-merchant-1",
        customerId: c0.id,
        invoiceId: inv.id,
        assetCode: asset.code,
        chainCode: "BSC",
        amountAtomic: 1250000n,
        status: "settled",
        observedAt: new Date(),
        settledAt: new Date(),
      },
    });
  }

    // 5) Test Merchant + Customer (CRM test datası)
  const TEST_MERCHANT_ID = "test-merchant-1";

  // Region’dan birini al (TR varsa onu al)
  const anyRegion = trRegion || (await prisma.region.findFirst());

  // Merchant upsert
  await prisma.merchant.upsert({
    where: { id: TEST_MERCHANT_ID },
    update: {
      name: "Test Merchant 1",
      language: "en",
      tier: "starter",
      status: "active",
      ...(anyRegion?.id ? { regionId: anyRegion.id } : {}),
    },
    create: {
      id: TEST_MERCHANT_ID,
      name: "Test Merchant 1",
      email: "merchant@test.com",
      language: "en",
      tier: "starter",
      status: "active",
      ...(anyRegion?.id ? { regionId: anyRegion.id } : {}),
    },
  });

  // Customer upsert (email unique değil, bu yüzden findFirst + create pattern)
  const existingCustomer = await prisma.customer.findFirst({
    where: {
      merchantId: TEST_MERCHANT_ID,
      email: "customer1@test.com",
    },
    select: { id: true },
  });

  const customer =
    existingCustomer ||
    (await prisma.customer.create({
      data: {
        merchantId: TEST_MERCHANT_ID,
        email: "customer1@test.com",
        phone: "+905551112233",
        country: "TR",
        status: "active",
        riskScore: 12,
      },
      select: { id: true },
    }));

  // Invoice (customer bağlı)
  const invoice = await prisma.invoice.create({
    data: {
      merchantId: TEST_MERCHANT_ID,
      customerId: customer.id,
      currency: "USD",
      totalAtomic: 2500000n,
      status: "sent",
    },
    select: { id: true },
  });

  // SubscriptionPlan + Subscription
  const anyAsset = await prisma.asset.findFirst({
    where: { code: { in: ["USDT_BEP20", "USDT_TRC20", "USDC_ETH", "BTC", "ETH", "BNB"] } },
    select: { code: true },
  });

  const plan = await prisma.subscriptionPlan.create({
    data: {
      merchantId: TEST_MERCHANT_ID,
      name: "Starter Plan",
      interval: "monthly",
      amountAtomic: 990000n,
      assetCode: anyAsset?.code ?? null,
    },
    select: { id: true },
  });

  await prisma.subscription.create({
    data: {
      merchantId: TEST_MERCHANT_ID,
      customerId: customer.id,
      planId: plan.id,
      status: "active",
      nextBillingAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
    },
  });

  // Payment (customer + invoice bağlı)
  await prisma.payment.create({
    data: {
      merchantId: TEST_MERCHANT_ID,
      customerId: customer.id,
      invoiceId: invoice.id,
      assetCode: anyAsset?.code ?? "USDT_BEP20",
      chainCode: anyAsset?.code === "USDT_TRC20" ? "TRON" : "BSC",
      amountAtomic: 2500000n,
      status: "settled",
      confirmations: 12,
      observedAt: new Date(),
      settledAt: new Date(),
    },
  });

  console.log("Seed OK ✅");
}

main()
  .catch((e) => {
    console.error("Seed error ❌", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
