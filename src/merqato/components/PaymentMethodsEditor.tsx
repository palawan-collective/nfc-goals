import { useState } from "react";
import { CheckCircle2, CircleDollarSign, Landmark, QrCode, ShieldCheck, Trash2, WalletCards } from "lucide-react";
import type { PaymentMethod, PaymentMethodKey } from "../types";
import {
  isPaymentMethodConfigured,
  paymentMethodDefinitions,
  paymentMethodKey,
} from "../payments";

const icons = {
  gcash: WalletCards,
  qrph: QrCode,
  maya: WalletCards,
  bank: Landmark,
  custom: CircleDollarSign,
};

const instructionPlaceholders: Record<PaymentMethodKey, string> = {
  gcash: "Send the amount to the GCash number above, then share your transaction reference.",
  qrph: "Scan the business QR Ph code with a compatible mobile banking app and keep your reference.",
  maya: "Send the amount to the Maya number above, then share your transaction reference.",
  bank: "Transfer to the bank account above using the reference shown with your order.",
  custom: "Tell guests how to pay and which transaction reference to share.",
};

type Props = {
  methods: PaymentMethod[];
  onChange: (methods: PaymentMethod[]) => void;
  allowCustom?: boolean;
  compact?: boolean;
};

export default function PaymentMethodsEditor({ methods, onChange, allowCustom = true, compact = false }: Props) {
  const [error, setError] = useState("");
  const update = (id: string, patch: Partial<PaymentMethod>) => {
    onChange(methods.map((method) => method.id === id ? { ...method, ...patch } : method));
  };
  const remove = (id: string) => onChange(methods.filter((method) => method.id !== id));
  const clearPlaceholder = (method: PaymentMethod) => update(method.id, {
    enabled: false,
    isPlaceholder: false,
    accountName: "",
    accountNumber: "",
    bankName: "",
    qrCodeUrl: "",
    paymentUrl: "",
    instructions: "",
  });
  const uploadQr = (method: PaymentMethod, file?: File) => {
    if (!file) return;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError(`${method.name} QR images must be PNG, JPEG or WebP files.`);
      return;
    }
    if (file.size > 1024 * 1024) {
      setError(`${method.name} QR image must be 1 MB or smaller.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") update(method.id, { qrCodeUrl: reader.result });
    };
    reader.onerror = () => setError(`Unable to read the ${method.name} QR image.`);
    reader.readAsDataURL(file);
  };

  return <div className={`mq-payment-editor ${compact ? "mq-payment-editor--compact" : ""}`}>
    <p className="mq-payment-editor__note"><ShieldCheck /> Placeholder text is only an example. Replace it with the business’s real details before accepting payments.</p>
    {error && <p className="mq-form-error">{error}</p>}
    {methods.map((method) => {
      const key = paymentMethodKey(method);
      const definition = paymentMethodDefinitions.find((item) => item.key === key);
      const Icon = icons[key] || CircleDollarSign;
      const configured = isPaymentMethodConfigured(method);
      const status = method.isPlaceholder ? "Demo placeholder" : !method.enabled ? "Disabled" : configured ? "Ready" : "Needs details";
      const fieldId = (field: string) => `payment-${method.id}-${field}`;
      const inputLabel = (label: string) => `${method.name} ${label.toLowerCase()}`;
      return <article className="mq-payment-editor__card" key={method.id} data-payment-key={key}>
        <header className="mq-payment-editor__head">
          <span className="mq-payment-editor__icon"><Icon /></span>
          <div><h3>{method.name}</h3><p>{definition?.description || "A custom payment destination for this business."}</p></div>
          <span className={`mq-payment-editor__status ${configured && method.enabled ? "is-ready" : ""}`}>{configured && method.enabled && !method.isPlaceholder && <CheckCircle2 />}{status}</span>
          <button type="button" className={`mq-toggle ${method.enabled ? "is-on" : ""}`} aria-label={`${method.enabled ? "Disable" : "Enable"} ${method.name}`} onClick={() => update(method.id, { enabled: !method.enabled })}><i /></button>
          {allowCustom && key === "custom" && <button type="button" className="mq-icon-button" aria-label={`Remove ${method.name}`} onClick={() => remove(method.id)}><Trash2 /></button>}
        </header>
        {method.isPlaceholder && <div className="mq-payment-editor__placeholder-action"><span>Demo values are not a real payment destination.</span><button type="button" className="mq-text-button" aria-label={`Clear ${method.name} placeholders`} onClick={() => clearPlaceholder(method)}>Clear placeholders</button></div>}
        <div className="mq-payment-editor__fields">
          {key === "custom" && <label htmlFor={fieldId("name")}>Method name<input id={fieldId("name")} aria-label={inputLabel("method name")} value={method.name} onChange={(event) => update(method.id, { name: event.target.value })} placeholder="e.g. Business payment link" /></label>}
          {key === "bank" && <label htmlFor={fieldId("bankName")}>Bank name<input id={fieldId("bankName")} aria-label={inputLabel("bank name")} value={method.bankName || ""} onChange={(event) => update(method.id, { bankName: event.target.value })} placeholder="e.g. BDO, BPI or UnionBank" /></label>}
          <label htmlFor={fieldId("accountName")}>Registered account name<input id={fieldId("accountName")} aria-label={inputLabel("registered account name")} value={method.accountName || ""} onChange={(event) => update(method.id, { accountName: event.target.value })} placeholder="e.g. Island Escape Resort" /></label>
          {key !== "qrph" && <label htmlFor={fieldId("accountNumber")}>{key === "bank" ? "Bank account number" : key === "custom" ? "Account number or mobile number" : `${method.name} mobile number`}<input id={fieldId("accountNumber")} aria-label={inputLabel(key === "bank" ? "bank account number" : "mobile number")} value={method.accountNumber || ""} onChange={(event) => update(method.id, { accountNumber: event.target.value })} placeholder={key === "bank" ? "e.g. 0000 0000 0000" : "+63 9XX XXX XXXX"} /></label>}
          {key !== "bank" && <label htmlFor={fieldId("qrCodeUrl")}>QR code image URL (optional)<input id={fieldId("qrCodeUrl")} type="text" aria-label={inputLabel("QR code image URL")} value={method.qrCodeUrl || ""} onChange={(event) => update(method.id, { qrCodeUrl: event.target.value })} placeholder={key === "qrph" ? "https://…/business-qr-ph.png" : "https://…/payment-qr.png"} /><small>Paste the HTTPS URL of the business QR image. For QR Ph, this or a payment link is required.</small></label>}
          {key !== "bank" && <label htmlFor={fieldId("qrUpload")}>Upload QR image (optional)<input id={fieldId("qrUpload")} type="file" accept="image/png,image/jpeg,image/webp" aria-label={inputLabel("QR image upload")} onChange={(event) => { uploadQr(method, event.target.files?.[0]); event.target.value = ""; }} /><small>PNG, JPEG or WebP up to 1 MB. Uploading replaces the QR URL above.</small></label>}
          {key !== "bank" && <label htmlFor={fieldId("paymentUrl")}>Official payment link (optional)<input id={fieldId("paymentUrl")} type="url" aria-label={inputLabel("official payment link")} value={method.paymentUrl || ""} onChange={(event) => update(method.id, { paymentUrl: event.target.value })} placeholder="https://…" /><small>Use only a link issued or approved by the payment provider.</small></label>}
          <label htmlFor={fieldId("instructions")}>Guest instructions<textarea id={fieldId("instructions")} aria-label={inputLabel("guest instructions")} value={method.instructions} onChange={(event) => update(method.id, { instructions: event.target.value })} placeholder={instructionPlaceholders[key]} /></label>
        </div>
      </article>;
    })}
  </div>;
}
