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

export function createPaymentMethodTemplates() {
  return paymentMethodDefinitions.map((definition) => createPaymentMethod(definition.key));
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

export function isPaymentMethodConfigured(method: PaymentMethod) {
  const key = paymentMethodKey(method);
  const hasLink = Boolean(method.paymentUrl?.trim() || method.qrCodeUrl?.trim());
  const hasWalletDestination = Boolean(method.accountName?.trim() && method.accountNumber?.trim());
  if (key === "gcash" || key === "maya") return hasLink || hasWalletDestination;
  if (key === "qrph") return Boolean(method.accountName?.trim() && hasLink);
  if (key === "bank") return Boolean(method.bankName?.trim() && method.accountName?.trim() && method.accountNumber?.trim());
  return Boolean(method.name.trim() && (hasLink || hasWalletDestination));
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

export type GuestPaymentGroupKind = "moretta" | "wallets" | "bank" | "paypal" | "cash" | "custom";

export type GuestPaymentGroup = {
  id: string;
  kind: GuestPaymentGroupKind;
  title: string;
  description: string;
  /** Methods that belong to this card, in configured display order. */
  methods: PaymentMethod[];
  /** Short status chips shown under the title. */
  chips: string[];
};

const WALLET_KEYS: PaymentMethodKey[] = ["gcash", "maya", "qrph"];

/**
 * Groups configured payment methods into the cards a guest actually sees, so
 * "GCash / Maya / QR Ph" reads as one choice instead of three look-alike rows.
 * Order follows the owner's configured display order; cash and PayPal keep their
 * own cards because they settle differently from wallet transfers.
 */
export function guestPaymentGroups(methods: PaymentMethod[]): GuestPaymentGroup[] {
  const visible = methods.filter(isPaymentMethodVisible);
  const wallets = visible.filter((method) => WALLET_KEYS.includes(paymentMethodKey(method)));
  const groups: GuestPaymentGroup[] = [];

  const moretta = visible.find((method) => /moretta/i.test(method.name));
  if (moretta) {
    groups.push({
      id: "moretta",
      kind: "moretta",
      title: "Moretta Pay (for foreign guests)",
      description: moretta.instructions || "Pay with international cards, QR Ph, GCash or Maya through Moretta Pay. Ask reception for a payment request for your booking.",
      methods: [moretta],
      chips: ["For international guests", "Ask reception for a link"],
    });
  }

  if (wallets.length) {
    groups.push({
      id: "wallets",
      kind: "wallets",
      title: wallets.map((method) => method.name).join(" / "),
      description: wallets.length > 1
        ? "Pay with your GCash or Maya wallet, or scan any QR Ph code, then share the transaction reference with reception."
        : wallets[0].instructions || "Pay with your Philippine mobile wallet or any QR Ph code, then share the transaction reference with reception.",
      methods: wallets,
      chips: ["Mobile wallet"],
    });
  }

  const bank = visible.find((method) => paymentMethodKey(method) === "bank");
  if (bank) {
    groups.push({
      id: "bank",
      kind: "bank",
      title: "Bank to bank transfer",
      description: bank.instructions || "Transfer directly from your bank account. Ask reception for the resort's bank details, then share your receipt.",
      methods: [bank],
      chips: ["Direct transfer"],
    });
  }

  const paypal = visible.find((method) => /paypal/i.test(method.name));
  if (paypal) {
    groups.push({
      id: "paypal",
      kind: "paypal",
      title: "PayPal / International cards",
      description: paypal.instructions || "Settle with your PayPal account, international credit, or debit card. Ask the team for an invoice.",
      methods: [paypal],
      chips: ["International"],
    });
  }

  const cash = visible.find((method) => /^cash/i.test(method.name.trim()));
  if (cash) {
    groups.push({
      id: "cash",
      kind: "cash",
      title: "Cash at the resort",
      description: cash.instructions || "Pay in PHP cash at check-in, or settle your tab at the end of your stay.",
      methods: [cash],
      chips: ["On-site"],
    });
  }

  const groupedIds = new Set(groups.flatMap((group) => group.methods.map((method) => method.id)));
  for (const method of visible) {
    if (groupedIds.has(method.id)) continue;
    groups.push({
      id: method.id,
      kind: "custom",
      title: method.name,
      description: method.instructions,
      methods: [method],
      chips: [method.kind === "link" ? "Payment link" : "Ask reception"],
    });
  }

  return groups;
}

export function paymentMethodErrors(methods: PaymentMethod[], allowPlaceholders = false) {
  const errors: string[] = [];
  for (const method of methods) {
    if (!method.enabled) continue;
    if (method.isPlaceholder && !allowPlaceholders) errors.push(`${method.name} still contains demo placeholders. Replace them before going live.`);
    if (!isPaymentMethodConfigured(method) && !(allowPlaceholders && method.isPlaceholder)) errors.push(`${method.name} needs a complete payment destination, or disable it.`);
    if (method.paymentUrl && !/^https:\/\//i.test(method.paymentUrl.trim())) errors.push(`${method.name} payment links must use HTTPS.`);
    if (method.qrCodeUrl && !isValidPaymentQrUrl(method.qrCodeUrl)) errors.push(`${method.name} QR images must be HTTPS/site-relative URLs or PNG, JPEG and WebP uploads up to 1 MB.`);
  }
  return errors;
}
