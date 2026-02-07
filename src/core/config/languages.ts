// src/core/config/languages.ts

export type LanguageCode = "en" | "ar" | "tr" | "pt";

export interface LanguageConfig {
  code: LanguageCode;
  label: string;
  direction: "ltr" | "rtl";
  isDefault: boolean;
  sortOrder: number;
}

export const LANGUAGES: LanguageConfig[] = [
  {
    code: "en",
    label: "English",
    direction: "ltr",
    isDefault: true,
    sortOrder: 10,
  },
  {
    code: "ar",
    label: "العربية",
    direction: "rtl",
    isDefault: false,
    sortOrder: 11,
  },
  {
    code: "tr",
    label: "Türkçe",
    direction: "ltr",
    isDefault: false,
    sortOrder: 12,
  },
  {
    code: "pt",
    label: "Português",
    direction: "ltr",
    isDefault: false,
    sortOrder: 13,
  },
];
