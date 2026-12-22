import type { PaymentMethod, PaymentMethodKey } from "./types";
import { uuid } from "./utils";

export const paymentMethodDefinitions: Array<{
  key: PaymentMethodKey;
  name: string;
  description: string;
}> = [
  { key: "gcash", name: "GCash", description: "Wallet mobile number and an optional QR code or payment link." },
  { key: "qrph", name: "QR Ph", description: "The business QR Ph image and registered account name." },
  { key: "maya", name: "Maya", description: "Wallet mobile number and an optional QR code or payment link." },
  { key: "bank", name: "Bank transfer", description: "Bank, account name and bank account number for bank-to-bank transfers." },
];

export function paymentMethodKey(method: PaymentMethod): PaymentMethodKey {
  if (method.methodKey) return method.methodKey;
  const value = `${method.id} ${method.name}`.toLowerCase();
  if (value.includes("gcash")) return "gcash";
  if (value.includes("qrph") || value.includes("qr ph") || value.includes("qr-ph")) return "qrph";
  if (value.includes("maya")) return "maya";
  if (value.includes("bank") || value.includes("transfer")) return "bank";
  return "custom";
}

export function createPaymentMethod(key: PaymentMethodKey, id = uuid()): PaymentMethod {
  const definition = paymentMethodDefinitions.find((item) => item.key === key);
  return {
    id,
    methodKey: key,
    name: definition?.name || "Custom payment",
    kind: "manual",
    enabled: false,
    instructions: "",
    paymentUrl: "",
    qrCodeUrl: "",
    accountName: "",
    accountNumber: "",
    bankName: "",
    displayOrder: paymentMethodDefinitions.findIndex((item) => item.key === key),
    configured: false,
    isPlaceholder: false,
  };
}

export function normalizePaymentMethod(method: Partial<PaymentMethod> & Pick<PaymentMethod, "id" | "name">): PaymentMethod {
  const normalized: PaymentMethod = {
    ...method,
    methodKey: paymentMethodKey(method as PaymentMethod),
    name: method.name || "Custom payment",
    kind: method.kind === "link" ? "link" : "manual",
    enabled: Boolean(method.enabled),
    instructions: method.instructions || "",
    paymentUrl: method.paymentUrl || "",
    qrCodeUrl: method.qrCodeUrl || "",
    accountName: method.accountName || "",
    accountNumber: method.accountNumber || "",
    bankName: method.bankName || "",
    displayOrder: Number.isFinite(method.displayOrder) ? Number(method.displayOrder) : 0,
  };
  if (typeof method.configured === "boolean") normalized.configured = method.configured;
  if (typeof method.isPlaceholder === "boolean") normalized.isPlaceholder = method.isPlaceholder;
  return normalized;
}

export function normalizePaymentMethods(methods: Array<Partial<PaymentMethod> & Pick<PaymentMethod, "id" | "name">>) {
  return methods.map(normalizePaymentMethod).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
}

export function ensurePaymentMethodTemplates(methods: PaymentMethod[]) {
  const normalized = normalizePaymentMethods(methods);
  const standard = paymentMethodDefinitions.map((definition) =>
    normalized.find((method) => paymentMethodKey(method) === definition.key) || createPaymentMethod(definition.key),
  );
  const custom = normalized.filter((method) => paymentMethodKey(method) === "custom");
  return [...standard, ...custom];
}

/** True when a guest can pay without asking: an account, a QR code or a payment link. */
export function hasPaymentDestination(method: PaymentMethod) {
  const key = paymentMethodKey(method);
  const hasLink = Boolean(method.paymentUrl?.trim() || method.qrCodeUrl?.trim());
  const hasWalletDestination = Boolean(method.accountName?.trim() && method.accountNumber?.trim());
  if (key === "gcash" || key === "maya") return hasLink || hasWalletDestination;
  if (key === "qrph") return Boolean(method.accountName?.trim() && hasLink);
  if (key === "bank") return Boolean(method.bankName?.trim() && method.accountName?.trim() && method.accountNumber?.trim());
  return hasLink || hasWalletDestination;
}

/** Ready to show guests: somewhere to send money, or instructions such as "pay in cash at reception". */
export function isPaymentMethodConfigured(method: PaymentMethod) {
  return Boolean(method.name.trim() && (hasPaymentDestination(method) || method.instructions?.trim()));
}

/** Method names for a "how will you pay" list: cash first, or `fallback` when the business has no cash method. */
export function paymentChoices(methods: PaymentMethod[], fallback: string) {
  const names = methods.map((method) => method.name);
  return Array.from(new Set([names.find(isCashName) ?? fallback, ...names]));
}

/** Whole word only, so GCash is not mistaken for cash. */
export function isCashName(name: string) {
  return /\bcash\b/i.test(name);
}

/** Legacy methods did not have a configured flag; new incomplete drafts do. */
export function isPaymentMethodVisible(method: PaymentMethod) {
  if (!method.enabled || method.configured === false) return false;
  if (method.configured === true) return true;
  return Boolean(method.instructions || method.paymentUrl || method.qrCodeUrl);
}

export function isValidPaymentQrUrl(value: string) {
  return value.length <= 1_500_000 && /^(https:\/\/|\/|data:image\/(png|jpeg|webp);base64,)/i.test(value.trim());
}

export function paymentMethodErrors(methods: PaymentMethod[], allowPlaceholders = false) {
  const errors: string[] = [];
  for (const method of methods) {
    if (!method.enabled) continue;
    if (method.isPlaceholder && !allowPlaceholders) errors.push(`${method.name} still contains demo placeholders. Replace them before going live.`);
    if (!isPaymentMethodConfigured(method) && !(allowPlaceholders && method.isPlaceholder)) errors.push(`${method.name} needs a complete payment destination or guest instructions, or disable it.`);
    if (method.paymentUrl && !/^https:\/\//i.test(method.paymentUrl.trim())) errors.push(`${method.name} payment links must use HTTPS.`);
    if (method.qrCodeUrl && !isValidPaymentQrUrl(method.qrCodeUrl)) errors.push(`${method.name} QR images must be HTTPS/site-relative URLs or PNG, JPEG and WebP uploads up to 1 MB.`);
  }
  return errors;
}
