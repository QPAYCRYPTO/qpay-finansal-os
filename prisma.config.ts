// prisma.config.ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// BigInt alanları JSON için güvenli hale getir
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v
    )
  );
}

export default defineConfig({
  // Prisma şemanın yolu
  schema: "prisma/schema.prisma",

  // (İstersen migrations klasörünü de tanımlarız, şimdilik basic bırakıyorum)
  // migrations: {
  //   path: "prisma/migrations",
  // },

  // ÖNEMLİ: Prisma 7'de bağlantı URL'i buraya taşındı
  datasource: {
    url: env("DATABASE_URL"),
  },
});
