// src/core/config/countries.ts

export interface CountryConfig {
  code: string; // ISO-2
  name: string;
  regionId: string;
}

export const COUNTRIES: CountryConfig[] = [
  { code: "AE", name: "United Arab Emirates", regionId: "UAE" },
  { code: "QA", name: "Qatar", regionId: "QATAR" },
  { code: "SA", name: "Saudi Arabia", regionId: "KSA" },
  { code: "SG", name: "Singapore", regionId: "SG" },
  { code: "HK", name: "Hong Kong", regionId: "HK" },
  { code: "TR", name: "Türkiye", regionId: "TR" },
  { code: "BR", name: "Brazil", regionId: "BR" },
  { code: "DE", name: "Germany", regionId: "EU" },
  { code: "FR", name: "France", regionId: "EU" },
];
