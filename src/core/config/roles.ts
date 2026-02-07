// src/core/config/roles.ts
// Rol ve scope’lar burada. Hem merchant hem admin.

export type MerchantRole =
  | "owner"
  | "admin"
  | "finance"
  | "support"
  | "developer"
  | "viewer";

export type AdminRole =
  | "super_admin"
  | "compliance"
  | "support"
  | "ops";

export type Scope =
  | "payments:read"
  | "payments:write"
  | "invoices:read"
  | "invoices:write"
  | "subscriptions:read"
  | "subscriptions:write"
  | "customers:read"
  | "customers:write"
  | "treasury:read"
  | "treasury:withdraw"
  | "settings:read"
  | "settings:write"
  | "api_keys:manage"
  | "webhooks:manage"
  | "logs:read"
  | "admin:merchants:read"
  | "admin:merchants:write"
  | "admin:risk:read"
  | "admin:risk:write";

export interface RoleDefinition {
  role: MerchantRole | AdminRole;
  label: string;
  scopes: Scope[];
}

export const MERCHANT_ROLES: RoleDefinition[] = [
  {
    role: "owner",
    label: "Owner",
    scopes: [
      "payments:read",
      "payments:write",
      "invoices:read",
      "invoices:write",
      "subscriptions:read",
      "subscriptions:write",
      "customers:read",
      "customers:write",
      "treasury:read",
      "treasury:withdraw",
      "settings:read",
      "settings:write",
      "api_keys:manage",
      "webhooks:manage",
      "logs:read",
    ],
  },
  {
    role: "admin",
    label: "Admin",
    scopes: [
      "payments:read",
      "payments:write",
      "invoices:read",
      "invoices:write",
      "subscriptions:read",
      "subscriptions:write",
      "customers:read",
      "customers:write",
      "treasury:read",
      "settings:read",
      "settings:write",
      "api_keys:manage",
      "webhooks:manage",
      "logs:read",
    ],
  },
  {
    role: "finance",
    label: "Finance",
    scopes: [
      "payments:read",
      "invoices:read",
      "subscriptions:read",
      "customers:read",
      "treasury:read",
      "treasury:withdraw",
      "logs:read",
    ],
  },
  {
    role: "support",
    label: "Support",
    scopes: [
      "payments:read",
      "invoices:read",
      "subscriptions:read",
      "customers:read",
    ],
  },
  {
    role: "developer",
    label: "Developer",
    scopes: [
      "payments:read",
      "invoices:read",
      "subscriptions:read",
      "customers:read",
      "settings:read",
      "api_keys:manage",
      "webhooks:manage",
      "logs:read",
    ],
  },
  {
    role: "viewer",
    label: "Viewer",
    scopes: [
      "payments:read",
      "invoices:read",
      "subscriptions:read",
      "customers:read",
    ],
  },
];

export const ADMIN_ROLES: RoleDefinition[] = [
  {
    role: "super_admin",
    label: "Super Admin",
    scopes: [
      "admin:merchants:read",
      "admin:merchants:write",
      "admin:risk:read",
      "admin:risk:write",
      "logs:read",
    ],
  },
  {
    role: "compliance",
    label: "Compliance",
    scopes: ["admin:risk:read", "admin:risk:write", "logs:read"],
  },
  {
    role: "support",
    label: "Support",
    scopes: ["admin:merchants:read", "logs:read"],
  },
  {
    role: "ops",
    label: "Ops",
    scopes: ["admin:merchants:read", "admin:risk:read", "logs:read"],
  },
];

export function getRoleScopes(role: MerchantRole | AdminRole): Scope[] {
  const found =
    MERCHANT_ROLES.find((r) => r.role === role as MerchantRole) ??
    ADMIN_ROLES.find((r) => r.role === role as AdminRole);
  return found?.scopes ?? [];
}
