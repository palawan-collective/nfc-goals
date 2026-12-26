import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowDownToLine, ArrowRight, BarChart3, BedDouble, Boxes, CalendarDays, Check, CheckCircle2, CircleDollarSign,
  Clock3, Copy, Edit3, ExternalLink, FileSpreadsheet, MessageSquareText, Minus, Package, Plus, QrCode, Search,
  ShieldCheck, ShoppingBag, Star, Store, Users, WalletCards, Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { BUILD_OPEN_ACCESS } from "../buildMode";
import { createPaymentMethod, ensurePaymentMethodTemplates, isPaymentMethodConfigured, paymentMethodErrors } from "../payments";
import { googleMapsSearchUrl, isDirectGoogleReviewUrl, isGoogleLink, normalizeGoogleReviewUrl } from "../googleReviews";
import type { Business, InventoryItem, LoyaltyMember, PaymentMethod, RoomType, StaffMember } from "../types";
import { GUEST_LINK_HOST, compactPeso, copyText, downloadFile, formatNumber, formatPeso, guestTheme, hasWifi, permanentGuestUrl, relativeTime, uuid, withDemo } from "../utils";
import { EmptyState, Modal, SectionTitle, StatusBadge } from "./DashboardManagers";
import PhotoField from "./PhotoField";
import PaymentMethodsEditor from "./PaymentMethodsEditor";
import WifiPanel from "./WifiPanel";
import { DataTable, DonutChart, MetricCard, ProgressList } from "./DashboardVisuals";
import {
  ActivityPanel, CategoryPanel, ChannelPanel, GuestPanel, InventoryPanel, PatternPanel, ProductPanel,
  RangeTabs, RecentOrdersTable, RevenuePanel, RoomPanel, deltaTone, exportCsv, grossProfitCard,
} from "./DashboardAnalytics";
import {
  buildEventsCsv, buildExcelWorkbook, buildLedger, buildWorkbookSheets, compareSummary, formatDelta, getInventoryInsights,
  getOrderStatusMix, getPaymentMix, getRoomInsights, getWindowTransactions, inWindow, isSampleWorkspace, resolveWindow,
} from "../dashboardData";

export function PaymentsManager() {
  const { data, updateBusiness, mode } = useWorkspace();
  const business = data.business!;
  const [methods, setMethods] = useState<PaymentMethod[]>(() => ensurePaymentMethodTemplates(business.paymentMethods));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [days, setDays] = useState(30);
  const now = useMemo(() => new Date(), []);
  const window = useMemo(() => resolveWindow(days, now), [days, now]);
  const ledger = useMemo(() => getWindowTransactions(data, window).filter((transaction) => transaction.orderStatus !== "cancelled"), [data, window]);
  const paymentMix = useMemo(() => getPaymentMix(data, window), [data, window]);
  const collected = ledger.filter((transaction) => transaction.paymentStatus === "paid").reduce((sum, transaction) => sum + transaction.total, 0);
  const unpaid = ledger.filter((transaction) => ["pending", "pending_verification", "failed"].includes(transaction.paymentStatus));
  const outstanding = unpaid.reduce((sum, transaction) => sum + transaction.total, 0);
  const verifying = ledger.filter((transaction) => transaction.paymentStatus === "pending_verification");
  const refunds = useMemo(() => buildLedger(data).filter((transaction) => inWindow(transaction.createdAt, window)).reduce((sum, transaction) => sum + (transaction.refundedAmount ?? 0), 0), [data, window]);

  useEffect(() => {
    setMethods(ensurePaymentMethodTemplates(business.paymentMethods));
    setError("");
  }, [business.id, business.paymentMethods]);

  const save = async () => {
    const errors = paymentMethodErrors(methods, mode === "demo");
    if (errors.length) {
      setError(errors.join(" "));
      toast.error(errors[0]);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const paymentMethods = methods.map((method, index) => ({
        ...method,
        displayOrder: index,
        configured: isPaymentMethodConfigured(method),
        isPlaceholder: method.isPlaceholder === true,
      }));
      await updateBusiness({ paymentMethods });
      setMethods(paymentMethods);
      toast.success("Payment settings saved");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unable to save payment settings";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const addCustom = () => setMethods((current) => [...current, createPaymentMethod("custom")]);
  const readyCount = methods.filter((method) => method.enabled && isPaymentMethodConfigured(method) && !method.isPlaceholder).length;
  const cards = [
    { label: "Collected", value: formatPeso(Math.round(collected)), icon: WalletCards, tone: "teal" as const, footer: `${days}-day paid orders` },
    { label: "Outstanding", value: formatPeso(Math.round(outstanding)), icon: Clock3, tone: "amber" as const, footer: `${unpaid.length} unpaid orders` },
    { label: "Awaiting verification", value: formatNumber(verifying.length), icon: ShieldCheck, tone: "blue" as const, footer: `${formatPeso(Math.round(verifying.reduce((sum, transaction) => sum + transaction.total, 0)))} in references` },
    { label: "Refunds", value: formatPeso(Math.round(refunds)), icon: CircleDollarSign, tone: "violet" as const, footer: "Cancelled and refunded orders" },
  ];
  const exportLedger = () => exportCsv(`${business.slug}-payments-${days}d.csv`, [
    ["Reference", "Created", "Guest", "Method", "Total", "Payment status", "Paid at", "Refunded"],
    ...ledger.map((transaction) => [transaction.reference, transaction.createdAt, transaction.customerName, transaction.paymentMethod, transaction.total, transaction.paymentStatus, transaction.paidAt ?? "", transaction.refundedAmount ?? ""]),
  ], "Payment ledger exported");

  return <div className="mq-manager">
    <SectionTitle description="See what has been paid and what is still owed, and choose how guests can pay you." action={<button className="mq-secondary-button" onClick={addCustom}><Plus /> Add custom method</button>} />

    <section className="mq-payments-ledger">
      <div className="mq-operations-bar"><RangeTabs days={days} onChange={setDays} label="Payments reporting period" /><button type="button" className="mq-secondary-button" onClick={exportLedger}><ArrowDownToLine /> Export ledger</button></div>
      <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
      <div className="mq-modern-report-grid">
        <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">METHODS</p><h2>Revenue by payment method</h2><p>Non-cancelled orders in the last {days} days.</p></div></header><DonutChart items={paymentMix} label="Revenue" valueFormatter={compactPeso} /></section>
        <section className="mq-panel mq-modern-panel mq-verification-queue"><header><div><p className="mq-eyebrow">UNPAID</p><h2>Orders not yet paid</h2><p>Open an order to add a payment reference or mark it paid.</p></div><span>{unpaid.length}</span></header>
          {unpaid.slice(0, 5).map((order) => <div key={order.id}><span><b>{order.reference}</b><small>{order.customerName} · {order.paymentMethod} · {order.paymentStatus.replace(/_/g, " ")}</small></span><StatusBadge status={order.paymentStatus} /><b>{formatPeso(order.total)}</b><Link to={withDemo("/dashboard/orders", mode === "demo")}>Review <ArrowRight /></Link></div>)}
          {!unpaid.length && <p className="mq-muted-copy">Every order in this period is paid.</p>}
        </section>
      </div>
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">LEDGER</p><h2>Payment ledger</h2><p>Derived from orders in the selected period, including refunds and unpaid balances.</p></div><Link to={withDemo("/dashboard/orders", mode === "demo")}>Open orders <ArrowRight /></Link></header>
        <DataTable columns={[
          { key: "ref", header: "Reference", render: (transaction) => <span className="mq-modern-table__stack"><b>{transaction.reference}</b><small>{transaction.customerName}</small></span> },
          { key: "method", header: "Method", render: (transaction) => transaction.paymentMethod },
          { key: "total", header: "Total", render: (transaction) => <b>{formatPeso(transaction.total)}</b> },
          { key: "status", header: "Payment", render: (transaction) => <StatusBadge status={transaction.paymentStatus} /> },
          { key: "paid", header: "Paid", render: (transaction) => transaction.paidAt ? <time>{relativeTime(transaction.paidAt)}</time> : <small>Unpaid</small> },
          { key: "when", header: "Ordered", render: (transaction) => <time>{relativeTime(transaction.createdAt)}</time> },
        ]} rows={ledger.slice(0, 40)} getRowKey={(transaction) => transaction.id} empty={<div className="mq-modern-empty"><WalletCards /><p>No payments in this period</p><span>Paid and unpaid orders will be listed here.</span></div>} />
        {ledger.length > 40 && <p className="mq-muted-copy mq-payments-ledger__note">Showing the 40 most recent payments of {ledger.length} in this period. Export the ledger for the full list.</p>}
      </section>
    </section>

    <div className="mq-payment-setup-block">
      <header className="mq-subsection-head"><p className="mq-eyebrow">PAYMENT METHODS</p><h2>Accepted payment methods</h2><p>Guests see each method that is switched on and has payment details or instructions.</p></header>
      <div className="mq-payment-setup-summary"><ShieldCheck /><div><b>{readyCount} payment {readyCount === 1 ? "method" : "methods"} ready</b><p>Save to update your guest page.</p></div><button className="mq-primary-button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save payment settings"}<Check /></button></div>
      {error && <p className="mq-form-error mq-payment-setup-error">{error}</p>}
      <PaymentMethodsEditor methods={methods} onChange={setMethods} />
    </div>
  </div>;
}

export function WifiManager() {
  const { data, updateBusiness } = useWorkspace();
  const business = data.business!;
  const [name, setName] = useState(business.wifiName);
  const [password, setPassword] = useState(business.wifiPassword);
  const typed = { ...business, wifiName: name, wifiPassword: password };
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setName(business.wifiName);
    setPassword(business.wifiPassword);
  }, [business.id, business.wifiName, business.wifiPassword]);
  const save = async (event: FormEvent) => { event.preventDefault(); setBusy(true); try { await updateBusiness({ wifiName: name, wifiPassword: password }); toast.success("Guest Wi-Fi details updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save Wi-Fi"); } finally { setBusy(false); } };
  return <div className="mq-manager"><SectionTitle description="The network name and password shown on your guest page." /><div className="mq-wifi-settings"><form className="mq-panel mq-editor-form" onSubmit={save}><div className="mq-settings-icon"><Wifi /></div><h3>Network details</h3><p>Guests can copy these details from their digital hub.</p><label>Network name (SSID)<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Business_Guest" /></label><label>Password<input required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Guest password" /></label><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save Wi-Fi details"}<Check /></button></form><div className="mq-panel mq-wifi-preview" style={guestTheme(business)}><span className="mq-eyebrow">WHAT YOUR GUESTS SEE</span>{hasWifi(typed) ? <WifiPanel business={typed} /> : <EmptyState icon={<Wifi />} title="Not on your guest page yet" copy="Guests see Wi-Fi once it has a name and a password." />}</div></div></div>;
}

export function PromotionsManager() {
  const { data, savePromotion } = useWorkspace();
  const business = data.business!;
  const [editor, setEditor] = useState<import("../types").Promotion | null>(null);
  const [busy, setBusy] = useState(false);
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, title: "", description: "", imageUrl: business.heroImageUrl, active: true, displayOrder: data.promotions.length + 1 });
  const cards = [
    { label: "All promotions", value: formatNumber(data.promotions.length), icon: Star, tone: "teal" as const, footer: "Offers and announcements" },
    { label: "Visible now", value: formatNumber(data.promotions.filter((item) => item.active).length), icon: CheckCircle2, tone: "teal" as const, footer: "Published to guests" },
    { label: "Hidden drafts", value: formatNumber(data.promotions.filter((item) => !item.active).length), icon: ExternalLink, tone: "blue" as const, footer: "Not on the guest hub" },
    { label: "Scheduled", value: formatNumber(data.promotions.filter((item) => item.startDate || item.endDate).length), icon: CalendarDays, tone: "amber" as const, footer: "Date-bounded offers" },
  ];
  const save = async (event: FormEvent) => { event.preventDefault(); if (!editor) return; setBusy(true); try { await savePromotion(editor); toast.success("Promotion saved"); setEditor(null); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save promotion"); } finally { setBusy(false); } };
  return <div className="mq-manager"><SectionTitle description="Publish offers and updates directly to the guest experience." action={<button className="mq-primary-button" onClick={openNew}><Plus /> New promotion</button>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-promotion-grid">{data.promotions.map((promotion) => <article className="mq-promotion-card" key={promotion.id}><div className="mq-promotion-card__image" style={{ backgroundImage: promotion.imageUrl ? `url(${promotion.imageUrl})` : undefined }}><span className={promotion.active ? "mq-published" : "mq-draft"}>{promotion.active ? "Live" : "Hidden"}</span></div><div><p className="mq-eyebrow">PROMOTION</p><h3>{promotion.title}</h3><p>{promotion.description}</p><div><button className="mq-secondary-button" onClick={() => setEditor(promotion)}><Edit3 /> Edit</button><button className={`mq-toggle ${promotion.active ? "is-on" : ""}`} onClick={async () => { try { await savePromotion({ ...promotion, active: !promotion.active }); toast.success(promotion.active ? "Promotion hidden" : "Promotion published"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update"); } }} aria-label={`${promotion.active ? "Hide" : "Publish"} promotion`}><i /></button></div></div></article>)}</div>{!data.promotions.length && <EmptyState icon={<Star />} title="No promotions yet" copy="Create an offer or announcement for your guests." action={<button className="mq-primary-button" onClick={openNew}>Create promotion</button>} />}{editor && <Modal title={editor.title ? "Edit promotion" : "New promotion"} onClose={() => setEditor(null)} wide><form className="mq-editor-form" onSubmit={save}><PhotoField label="Photo" value={editor.imageUrl} onChange={(imageUrl) => setEditor({ ...editor, imageUrl })} /><label>Title<input required value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} placeholder="e.g. 20% off island tours" /></label><label>Description<textarea required value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} /></label><div className="mq-form-grid"><label>Display order<input type="number" min="0" value={editor.displayOrder} onChange={(event) => setEditor({ ...editor, displayOrder: Number(event.target.value) })} /></label><label className="mq-checkbox-label"><input type="checkbox" checked={editor.active} onChange={(event) => setEditor({ ...editor, active: event.target.checked })} /> Visible to guests</label></div><div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save promotion"}<Check /></button></div></form></Modal>}</div>;
}

export function FeedbackManager() {
  const { data, updateFeedbackStatus, saveLoyaltyMember, updateLoyaltyStamps } = useWorkspace();
  const business = data.business!;
  const [member, setMember] = useState<LoyaltyMember | null>(null);
  const [busy, setBusy] = useState(false);
  const openNew = () => setMember({ id: uuid(), businessId: business.id, name: "", phone: "", stamps: 0, rewardCode: `${business.slug.split("-")[0].slice(0, 4)}-${uuid().slice(0, 4)}`.toUpperCase(), active: true, createdAt: new Date().toISOString() });
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!member) return; setBusy(true);
    try { await saveLoyaltyMember({ ...member, name: member.name.trim(), phone: member.phone.trim() }); toast.success("Loyalty member saved"); setMember(null); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save this member"); }
    finally { setBusy(false); }
  };
  const [tab, setTab] = useState<"feedback" | "loyalty">("feedback");
  const [filter, setFilter] = useState("all");
  const feedback = data.feedback.filter((item) => filter === "all" || item.status === filter);
  const averageRating = data.feedback.length ? data.feedback.reduce((sum, item) => sum + item.rating, 0) / data.feedback.length : 0;
  const cards = tab === "feedback" ? [
    { label: "All feedback", value: formatNumber(data.feedback.length), icon: MessageSquareText, tone: "teal" as const, footer: "Public and private" },
    { label: "Average rating", value: averageRating.toFixed(1), icon: Star, tone: "amber" as const, footer: "Out of 5 stars" },
    { label: "Needs attention", value: formatNumber(data.feedback.filter((item) => item.status === "new").length), icon: Edit3, tone: "blue" as const, footer: "New customer messages" },
    { label: "Replied", value: formatNumber(data.feedback.filter((item) => item.status === "replied").length), icon: CheckCircle2, tone: "teal" as const, footer: "Responses completed" },
  ] : [
    { label: "Loyalty members", value: formatNumber(data.loyalty.length), icon: Users, tone: "teal" as const, footer: "People with a loyalty card" },
    { label: "Stamps issued", value: formatNumber(data.loyalty.reduce((sum, member) => sum + member.stamps, 0)), icon: Star, tone: "amber" as const, footer: "Across all members" },
    { label: "Active members", value: formatNumber(data.loyalty.filter((member) => member.active).length), icon: CheckCircle2, tone: "teal" as const, footer: "Currently enrolled" },
    { label: "Inactive members", value: formatNumber(data.loyalty.filter((member) => !member.active).length), icon: Users, tone: "blue" as const, footer: "Not collecting stamps" },
  ];
  return <div className="mq-manager"><SectionTitle description="Read guest feedback and keep track of loyalty stamps." action={tab === "loyalty" && <button className="mq-primary-button" onClick={openNew}><Plus /> Add member</button>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-filter-tabs"><button className={tab === "feedback" ? "is-active" : ""} onClick={() => setTab("feedback")}>Customer feedback <span>{data.feedback.length}</span></button><button className={tab === "loyalty" ? "is-active" : ""} onClick={() => setTab("loyalty")}>Loyalty members <span>{data.loyalty.length}</span></button></div>{tab === "feedback" ? <div className="mq-inquiry-list">{data.feedback.length > 0 && <select className="mq-inquiry-filter" aria-label="Show feedback" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All feedback</option><option value="new">New</option><option value="read">Read</option><option value="replied">Replied</option></select>}{feedback.map((item) => <article className="mq-inquiry-card" key={item.id}><div className="mq-inquiry-card__head"><span className="mq-avatar-circle">{item.name.charAt(0)}</span><div><b>{item.name}</b><span>{relativeTime(item.createdAt)} · {item.isPrivate ? "Private" : "Public"}{item.sample ? " · sample feedback" : ""}</span></div><span className="mq-stars">{Array.from({ length: item.rating }, (_, index) => <Star key={index} />)}</span><StatusBadge status={item.status} /></div><p>{item.message}</p><div className="mq-inquiry-card__actions"><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "read")}>Mark read</button><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "replied")}>Mark replied</button></div></article>)}{!feedback.length && <EmptyState icon={<MessageSquareText />} title={data.feedback.length ? "Nothing in this list" : "No feedback yet"} copy="Private guest comments will appear here." />}</div> : <div className="mq-loyalty-list">{data.loyalty.map((member) => <article className="mq-loyalty-card" key={member.id}><span className="mq-avatar-circle">{member.name.charAt(0)}</span><div><h3>{member.name}</h3><p>{member.phone} · {member.rewardCode}</p></div><div className="mq-stamp-control"><button aria-label={`Take a stamp from ${member.name}`} onClick={() => void updateLoyaltyStamps(member.id, Math.max(0, member.stamps - 1))}><Minus /></button><span><b>{member.stamps}</b><small>stamps</small></span><button aria-label={`Give ${member.name} a stamp`} onClick={() => void updateLoyaltyStamps(member.id, member.stamps + 1)}><Plus /></button></div><StatusBadge status={member.active ? "active" : "inactive"} /><button className="mq-icon-button" onClick={() => setMember(member)} aria-label={`Edit ${member.name}`}><Edit3 /></button></article>)}{!data.loyalty.length && <EmptyState icon={<Star />} title="No loyalty members yet" copy="Add a guest, then give them a stamp on each visit." action={<button className="mq-secondary-button" onClick={openNew}>Add a member</button>} />}</div>}
    {member && <Modal title={data.loyalty.some((item) => item.id === member.id) ? "Edit loyalty member" : "Add loyalty member"} onClose={() => setMember(null)}><form className="mq-editor-form" onSubmit={save}>
      <label>Guest name<input required value={member.name} onChange={(event) => setMember({ ...member, name: event.target.value })} /></label>
      <label>Mobile number<input required type="tel" value={member.phone} onChange={(event) => setMember({ ...member, phone: event.target.value })} placeholder="+63…" /></label>
      <label className="mq-checkbox-label"><input type="checkbox" checked={member.active} onChange={(event) => setMember({ ...member, active: event.target.checked })} /> Collecting stamps</label>
      <div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setMember(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save member"}<Check /></button></div>
    </form></Modal>}
  </div>;
}

export function TagsManager() {
  const { data, saveTag } = useWorkspace();
  const business = data.business!;
  const [editor, setEditor] = useState<import("../types").QrTag | null>(null);
  const [busy, setBusy] = useState(false);
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, label: "", location: "", tagKey: `tag-${Math.random().toString(36).slice(2, 8)}`, active: true, scanCount: 0 });
  const recordedScans = data.scans.length || data.tags.reduce((sum, tag) => sum + tag.scanCount, 0);
  const cards = [
    { label: "Digital displays", value: formatNumber(data.tags.length), icon: QrCode, tone: "teal" as const, footer: "QR and NFC destinations" },
    { label: "Active displays", value: formatNumber(data.tags.filter((tag) => tag.active).length), icon: CheckCircle2, tone: "teal" as const, footer: "Accepting guest scans" },
    { label: "Recorded scans", value: formatNumber(recordedScans), icon: BarChart3, tone: "blue" as const, footer: "Across tagged displays" },
    { label: "Locations", value: formatNumber(new Set(data.tags.map((tag) => tag.location).filter(Boolean)).size), icon: Store, tone: "amber" as const, footer: "Tables, rooms and more" },
  ];
  const save = async (event: FormEvent) => { event.preventDefault(); if (!editor) return; setBusy(true); try { await saveTag(editor); toast.success("QR / NFC destination saved"); setEditor(null); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save tag"); } finally { setBusy(false); } };
  const download = (tag: import("../types").QrTag) => { const svg = document.getElementById(`mq-tag-qr-${tag.id}`); if (!svg) return; downloadFile(new XMLSerializer().serializeToString(svg), `${business.slug}-${tag.tagKey}-qr.svg`, "image/svg+xml"); toast.success("QR code downloaded"); };
  return <div className="mq-manager"><SectionTitle description="Create a destination for tables, rooms, reception and other locations." action={<button className="mq-primary-button" onClick={openNew}><Plus /> Add display</button>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-tag-grid">{data.tags.map((tag) => { const url = permanentGuestUrl(business, tag); return <article className="mq-tag-card" key={tag.id}><div className="mq-tag-card__qr"><QRCodeSVG id={`mq-tag-qr-${tag.id}`} value={url} size={126} level="M" fgColor="#102a2e" bgColor="#ffffff" /><span className={tag.active ? "mq-published" : "mq-draft"}>{tag.active ? "Active" : "Inactive"}</span></div><div className="mq-tag-card__info"><p className="mq-eyebrow">{tag.location || "DIGITAL DISPLAY"}</p><h3>{tag.label}</h3><p><QrCode />{formatNumber(tag.scanCount)} scans</p><span>{GUEST_LINK_HOST}/{business.slug}?tag={tag.tagKey}</span><div><button className="mq-secondary-button" onClick={() => void copyText(url).then(() => toast.success("QR link copied"))}><Copy /> QR link</button><button className="mq-secondary-button" onClick={() => void copyText(permanentGuestUrl(business, tag, "nfc")).then(() => toast.success("NFC link copied"))}><Copy /> NFC link</button><button className="mq-secondary-button" onClick={() => download(tag)}><ArrowDownToLine /> QR</button><button className="mq-icon-button" onClick={() => setEditor(tag)} aria-label={`Edit ${tag.label}`}><Edit3 /></button></div></div></article>; })}</div>{!data.tags.length && <EmptyState icon={<QrCode />} title="No QR / NFC displays yet" copy="Create your first destination for a table, room or reception desk." action={<button className="mq-primary-button" onClick={openNew}>Add display</button>} />}<section className="mq-panel mq-nfc-note"><ShieldCheck /><div><h3>One URL for QR and NFC</h3><p>Print the QR code or encode the same <b>{GUEST_LINK_HOST}/{business.slug}?tag=…</b> URL on an NFC tag. Updating the business content never requires reprinting the tag.</p></div></section>{editor && <Modal title={editor.label ? "Edit QR / NFC display" : "Add QR / NFC display"} onClose={() => setEditor(null)}><form className="mq-editor-form" onSubmit={save}><label>Display name<input required value={editor.label} onChange={(event) => setEditor({ ...editor, label: event.target.value })} placeholder="e.g. Table 12" /></label><label>Location<input value={editor.location} onChange={(event) => setEditor({ ...editor, location: event.target.value })} placeholder="e.g. Pool restaurant" /></label><label>Tag key<input required aria-label="Tag key" value={editor.tagKey} onChange={(event) => setEditor({ ...editor, tagKey: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /><small>This key is included in the permanent URL.</small></label><label className="mq-checkbox-label"><input type="checkbox" checked={editor.active} onChange={(event) => setEditor({ ...editor, active: event.target.checked })} /> Accept scans</label><div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save display"}<Check /></button></div></form></Modal>}</div>;
}

export function ReportsManager() {
  const { data, mode } = useWorkspace();
  const demo = mode === "demo";
  const sample = isSampleWorkspace(data);
  const [range, setRange] = useState("30");
  const days = Number(range) || 30;
  const now = useMemo(() => new Date(), []);
  const window = useMemo(() => resolveWindow(days, now), [days, now]);
  const comparison = useMemo(() => compareSummary(data, window), [data, window]);
  const summary = comparison.current;
  const statusMix = useMemo(() => getOrderStatusMix(data, window), [data, window]);
  const recentScans = useMemo(() => [...data.scans].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8), [data.scans]);

  const exportEventsCsv = () => {
    downloadFile(buildEventsCsv(data), `merqato-report-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv");
    toast.success("Report exported");
  };
  const exportExcel = () => {
    downloadFile(buildExcelWorkbook(buildWorkbookSheets(data, window, now)), `${data.business!.slug}-report-${window.endKey}.xls`, "application/vnd.ms-excel");
    toast.success("Excel workbook exported");
  };
  const cards = [
    { label: "Revenue", value: formatPeso(Math.round(summary.revenue)), icon: CircleDollarSign, tone: "teal" as const, delta: formatDelta(comparison.delta.revenue), deltaTone: deltaTone(comparison.delta.revenue), footer: `${formatNumber(summary.orderCount - summary.cancelledOrders)} orders · avg ${formatPeso(Math.round(summary.averageOrder))}` },
    { label: "Gross profit", icon: BarChart3, tone: "amber" as const, ...grossProfitCard(comparison) },
    { label: "Collected", value: formatPeso(Math.round(summary.collected)), icon: WalletCards, tone: "blue" as const, delta: formatDelta(comparison.delta.collected), deltaTone: deltaTone(comparison.delta.collected), footer: `${formatPeso(Math.round(summary.outstanding))} outstanding` },
    { label: "Orders", value: formatNumber(summary.orderCount), icon: ShoppingBag, tone: "violet" as const, delta: formatDelta(comparison.delta.orders), deltaTone: deltaTone(comparison.delta.orders), footer: `${summary.cancelledOrders} cancelled · ${summary.uniqueGuests} guests` },
  ];

  return <div className="mq-manager mq-modern-reports">
    <SectionTitle description="Sales, stays, guests and stock for the period you choose." action={<div className="mq-modern-report-actions"><select aria-label="Activity chart range" title="Activity chart date range" value={range} onChange={(event) => setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select><button className="mq-secondary-button" onClick={exportEventsCsv} title="Export all workspace events"><ArrowDownToLine /> Export CSV</button><button className="mq-secondary-button" onClick={exportExcel} title="Export a multi-sheet Excel workbook"><FileSpreadsheet /> Export Excel</button></div>} />
    {!sample && <div className="mq-modern-report-note"><span><BarChart3 /></span><div><b>Waiting for you</b><p>{`${data.feedback.filter((item) => item.status === "new").length} new feedback items · ${summary.pendingVerification} payments to verify`}</p></div></div>}
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>

    <RevenuePanel data={data} window={window} now={now} />
    <ActivityPanel data={data} window={window} now={now} />
    <ChannelPanel data={data} window={window} />

    <div className="mq-modern-report-grid mq-modern-report-grid--tables">
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">ORDERS</p><h2>Recent orders</h2><p>Latest orders in the last {days} days with estimated profit.</p></div><Link to={withDemo("/dashboard/orders", demo)}>View all <ArrowRight /></Link></header><RecentOrdersTable data={data} window={window} limit={8} /></section>
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">PIPELINE</p><h2>Order health</h2><p>Fulfillment status across the selected period.</p></div></header><ProgressList items={statusMix} /><div className="mq-modern-report-callout"><MessageSquareText /><span><b>{summary.cancelledOrders} cancelled · {summary.cancellationRate.toFixed(1)}% cancellation rate</b><small>{summary.feedbackCount} feedback items in this period · average rating {summary.averageRating ? summary.averageRating.toFixed(1) : "—"}.</small></span></div></section>
    </div>

    <CategoryPanel data={data} window={window} />
    <ProductPanel data={data} window={window} />
    <RoomPanel data={data} window={window} now={now} />
    <GuestPanel data={data} window={window} />
    <PatternPanel data={data} window={window} now={now} />
    <InventoryPanel data={data} />

    <section className="mq-panel mq-modern-panel mq-modern-report-table">
      <header><div><p className="mq-eyebrow">DISCOVERY LOG</p><h2>Recent scans</h2><p>QR and NFC activity from your permanent destinations.</p></div></header>
      <DataTable columns={[
        { key: "source", header: "Source", render: (scan) => <span className="mq-modern-source"><QrCode />{scan.source === "nfc" ? "NFC tap" : "QR scan"}</span> },
        { key: "destination", header: "Destination", render: (scan) => <span className="mq-modern-table__stack"><b>{scan.tagKey || "Digital hub"}</b><small>{scan.tagId || "Permanent link"}</small></span> },
        { key: "when", header: "When", render: (scan) => <time>{relativeTime(scan.createdAt)}</time> },
      ]} rows={recentScans} getRowKey={(scan) => scan.id} empty={<div className="mq-modern-empty"><QrCode /><p>No scans yet</p><span>Share your guest link to start collecting activity.</span></div>} />
    </section>
  </div>;
}

export function RoomsManager() {
  const { data, saveRoomType } = useWorkspace();
  const business = data.business!;
  const [editor, setEditor] = useState<RoomType | null>(null);
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(30);
  const now = useMemo(() => new Date(), []);
  const window = useMemo(() => resolveWindow(days, now), [days, now]);
  const insights = useMemo(() => getRoomInsights(data, window, now), [data, window, now]);
  const cards = [
    { label: "Room types", value: formatNumber(insights.rooms.length), icon: BedDouble, tone: "teal" as const, footer: `${insights.totalUnits} rooms in total` },
    { label: "Occupied tonight", value: `${insights.occupiedTonight}/${insights.totalUnits}`, icon: CalendarDays, tone: "blue" as const, footer: `${insights.occupancyTonight.toFixed(0)}% occupancy tonight` },
    { label: "Period occupancy", value: `${insights.occupancy.toFixed(1)}%`, icon: BarChart3, tone: "violet" as const, footer: `${formatNumber(insights.nightsSold)} room nights in ${days} days` },
    { label: "ADR / RevPAR", value: formatPeso(Math.round(insights.adr)), icon: CircleDollarSign, tone: "amber" as const, footer: `${formatPeso(Math.round(insights.revPar))} RevPAR · ${formatPeso(insights.revenue)} room revenue` },
  ];
  const exportRooms = () => exportCsv(`${business.slug}-rooms-${days}d.csv`, [
    ["Room type", "Units", "Nightly rate", "Nightly cost", "Nights sold", "Occupancy %", "ADR", "RevPAR", "Room revenue", "Occupied tonight"],
    ...insights.rooms.map((room) => [room.name, room.units, room.nightlyRate, room.nightlyCost, room.nightsSold, Math.round(room.occupancy * 10) / 10, Math.round(room.adr), Math.round(room.revPar), room.stayRevenue, room.occupiedTonight]),
  ], "Rooms exported");
  const editorTitle = data.rooms.some((room) => room.id === editor?.id) ? "Edit room type" : "Add room type";
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, name: "", units: 1, nightlyRate: 0, nightlyCost: 0 });
  const edit = (id: string) => setEditor({ ...data.rooms.find((room) => room.id === id)! });
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!editor) return; setBusy(true);
    try { await saveRoomType(editor); toast.success("Room type saved"); setEditor(null); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save room type"); }
    finally { setBusy(false); }
  };
  return <div className="mq-manager">
    <SectionTitle description="What guests read about your rooms, and the units and rates behind your occupancy figures." action={<div className="mq-section-actions"><button className="mq-secondary-button" onClick={openNew}><Plus /> Add room type</button></div>} />
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-operations-bar"><RangeTabs days={days} onChange={setDays} label="Rooms reporting period" /><button type="button" className="mq-secondary-button" onClick={exportRooms}><ArrowDownToLine /> Export CSV</button></div>
    {insights.rooms.length ? <div className="mq-data-table mq-rooms-table">
      <div className="mq-data-table__head"><span>Room type</span><span>Units</span><span>Rate / night</span><span>Occupied tonight</span><span>Occupancy ({days}d)</span><span>ADR</span><span>RevPAR</span><span /></div>
      {insights.rooms.map((room) => <div className="mq-data-table__row" key={room.id}>
        <div className="mq-table-item mq-table-item--room">{room.imageUrl && <img src={room.imageUrl} alt="" />}<span><b>{room.name}</b><small>Cost {formatPeso(room.nightlyCost)} / night · {room.nightsSold} nights sold</small></span></div>
        <b>{room.units}</b>
        <b>{room.nightlyRate > 0 ? formatPeso(room.nightlyRate) : "Not set"}</b>
        <span>{room.occupiedTonight}/{room.units}</span>
        <span className="mq-share-cell"><span><i style={{ width: `${Math.min(100, room.occupancy)}%`, background: "#2f7d73" }} /></span><small>{room.occupancy.toFixed(1)}%</small></span>
        <span>{formatPeso(Math.round(room.adr))}</span>
        <span>{formatPeso(Math.round(room.revPar))}</span>
        <button className="mq-icon-button" onClick={() => edit(room.id)} aria-label={`Edit ${room.name}`}><Edit3 /></button>
      </div>)}
    </div> : <EmptyState icon={<BedDouble />} title="No room types yet" copy="Add your rooms to show them to guests and to see how full you are." action={<button className="mq-primary-button" onClick={openNew}><Plus /> Add room type</button>} />}
    {editor && <Modal title={editorTitle} onClose={() => setEditor(null)} wide><form className="mq-editor-form" onSubmit={save}>
      <h3>For your guests</h3>
      <PhotoField label="Photo" value={editor.imageUrl} onChange={(imageUrl) => setEditor({ ...editor, imageUrl })} />
      <div className="mq-form-grid">
        <label>Room type name<input required value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} placeholder="e.g. Ocean Suite" /></label>
        <label>Label (optional)<input value={editor.highlight ?? ""} onChange={(event) => setEditor({ ...editor, highlight: event.target.value })} placeholder="e.g. Most popular" /></label>
      </div>
      <label>Description<textarea value={editor.description ?? ""} onChange={(event) => setEditor({ ...editor, description: event.target.value })} placeholder="The bed, the view, the bathroom" /><small>With a photo or a description, the room is on your guest page.</small></label>
      <label>Short line under it (optional)<input value={editor.details ?? ""} onChange={(event) => setEditor({ ...editor, details: event.target.value })} placeholder="e.g. 2 guests + extra bed, from ₱4,500 a night" /></label>
      <h3>For your team</h3>
      <div className="mq-form-grid">
        <label>Units<input required type="number" min="1" step="1" value={editor.units} onChange={(event) => setEditor({ ...editor, units: Number(event.target.value) })} /></label>
        <label>Nightly rate (PHP)<input required type="number" min="0" step="1" value={editor.nightlyRate} onChange={(event) => setEditor({ ...editor, nightlyRate: Number(event.target.value) })} /></label>
        <label>Nightly cost (PHP)<input required type="number" min="0" step="1" value={editor.nightlyCost} onChange={(event) => setEditor({ ...editor, nightlyCost: Number(event.target.value) })} /></label>
      </div>
      <p className="mq-form-note">These fill in your front-desk charges and reports. Guests do not see them, and stays already charged keep their price.</p>
      <div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save room type"}<Check /></button></div>
    </form></Modal>}
    {isSampleWorkspace(data) && <p className="mq-form-note">Room rates, costs and unit counts here are sample data.</p>}
  </div>;
}

export function InventoryManager() {
  const { data, saveInventoryItem } = useWorkspace();
  const business = data.business!;
  const insights = useMemo(() => getInventoryInsights(data), [data]);
  const [editor, setEditor] = useState<InventoryItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const categories = ["All", ...insights.categories];
  const items = insights.items.filter((item) => (category === "All" || item.category === category) && `${item.name} ${item.category}`.toLowerCase().includes(search.trim().toLowerCase()));
  const cards = [
    { label: "Stock items", value: formatNumber(insights.items.length), icon: Boxes, tone: "teal" as const, footer: `${insights.categories.length} categories` },
    { label: "Stock value", value: formatPeso(Math.round(insights.stockValue)), icon: CircleDollarSign, tone: "amber" as const, footer: "On-hand quantity × unit cost" },
    { label: "Low stock", value: formatNumber(insights.lowStock.length), icon: Package, tone: "blue" as const, footer: "At or below reorder level" },
    { label: "Out of stock", value: formatNumber(insights.outOfStock.length), icon: ShieldCheck, tone: "violet" as const, footer: "Needs restocking now" },
  ];
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, name: "", category: "General", unit: "units", quantity: 0, reorderLevel: 0, unitCost: 0 });
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!editor) return; setBusy(true);
    try { await saveInventoryItem(editor); toast.success("Stock item saved"); setEditor(null); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save stock item"); }
    finally { setBusy(false); }
  };
  const exportStock = () => exportCsv(`${business.slug}-inventory.csv`, [
    ["Item", "Category", "Unit", "Quantity", "Reorder level", "Unit cost", "Stock value", "Status"],
    ...items.map((item) => [item.name, item.category, item.unit, item.quantity, item.reorderLevel, item.unitCost, item.quantity * item.unitCost, item.quantity <= 0 ? "out" : item.quantity <= item.reorderLevel ? "low" : "healthy"]),
  ], "Stock exported");
  return <div className="mq-manager">
    <SectionTitle description="Track what you have on hand and what needs reordering." action={<div className="mq-section-actions"><button className="mq-secondary-button" onClick={exportStock}><ArrowDownToLine /> Export CSV</button><button className="mq-primary-button" onClick={openNew}><Plus /> Add stock item</button></div>} />
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-table-tools">
      <label className="mq-search-input"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search stock items…" aria-label="Search stock" /></label>
      <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter stock by category">{categories.map((item) => <option key={item}>{item}</option>)}</select>
      <span>{items.length} of {insights.items.length} items</span>
    </div>
    {items.length ? <div className="mq-data-table mq-stock-table">
      <div className="mq-data-table__head"><span>Item</span><span>Category</span><span>On hand</span><span>Reorder at</span><span>Unit cost</span><span>Stock value</span><span>Status</span><span /></div>
      {items.map((item) => {
        const state = item.quantity <= 0 ? "out" : item.quantity <= item.reorderLevel ? "low" : "healthy";
        return <div className="mq-data-table__row" key={item.id}>
          <div><b>{item.name}</b><small>{item.category}</small></div>
          <span>{item.category}</span>
          <b>{formatNumber(item.quantity)} {item.unit}</b>
          <span>{formatNumber(item.reorderLevel)} {item.unit}</span>
          <span>{formatPeso(item.unitCost)}</span>
          <b>{formatPeso(item.quantity * item.unitCost)}</b>
          <span className={`mq-stock-pill is-${state}`}>{state === "out" ? "Out" : state === "low" ? "Low" : "Healthy"}</span>
          <div className="mq-row-actions">
            <button className="mq-icon-button" onClick={() => setEditor({ ...item, quantity: item.quantity + 1 })} aria-label={`Receive one ${item.name}`} title="Receive 1"><Plus /></button>
            <button className="mq-icon-button" onClick={() => setEditor(item)} aria-label={`Edit ${item.name}`}><Edit3 /></button>
          </div>
        </div>;
      })}
    </div> : <EmptyState icon={<Boxes />} title={insights.items.length ? "No stock items match this view" : "No stock items yet"} copy={insights.items.length ? "Try another category or search term." : "Add the supplies you keep on hand to see low-stock alerts."} action={insights.items.length ? undefined : <button className="mq-primary-button" onClick={openNew}><Plus /> Add stock item</button>} />}
    <section className="mq-panel mq-modern-panel mq-restock-panel">
      <header><div><p className="mq-eyebrow">RESTOCK</p><h2>Restock suggestions</h2><p>Suggested order quantity brings each item to twice its reorder level.</p></div></header>
      {insights.suggestions.length ? <div className="mq-restock-list">{insights.suggestions.map(({ item, reason, suggestedQty, estimatedCost }) => <div key={item.id}><span className={`mq-stock-pill${reason === "out" ? " is-out" : " is-low"}`}>{reason === "out" ? "Out" : "Low"}</span><span><b>{item.name}</b><small>Order {suggestedQty} {item.unit} · on hand {item.quantity}, reorder at {item.reorderLevel}</small></span><strong>{formatPeso(estimatedCost)}</strong><button className="mq-secondary-button" onClick={() => setEditor({ ...item, quantity: item.quantity + suggestedQty })}>Receive {suggestedQty}</button></div>)}</div> : <p className="mq-muted-copy">Every stock item is above its reorder level.</p>}
    </section>
    {editor && <Modal title={insights.items.some((item) => item.id === editor.id) ? `Edit ${editor.name}` : "Add stock item"} onClose={() => setEditor(null)}><form className="mq-editor-form" onSubmit={save}>
      <label>Item name<input required value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} placeholder="e.g. San Miguel Pale Pilsen" /></label>
      <div className="mq-form-grid">
        <label>Category<input required value={editor.category} onChange={(event) => setEditor({ ...editor, category: event.target.value })} placeholder="e.g. Bar" /></label>
        <label>Unit<input required value={editor.unit} onChange={(event) => setEditor({ ...editor, unit: event.target.value })} placeholder="e.g. bottles" /></label>
        <label>Quantity on hand<input required type="number" min="0" step="1" value={editor.quantity} onChange={(event) => setEditor({ ...editor, quantity: Number(event.target.value) })} /></label>
        <label>Reorder level<input required type="number" min="0" step="1" value={editor.reorderLevel} onChange={(event) => setEditor({ ...editor, reorderLevel: Number(event.target.value) })} /></label>
        <label>Unit cost (PHP)<input required type="number" min="0" step="0.01" value={editor.unitCost} onChange={(event) => setEditor({ ...editor, unitCost: Number(event.target.value) })} /></label>
      </div>
      <div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save stock item"}<Check /></button></div>
    </form></Modal>}
    {isSampleWorkspace(data) && <p className="mq-form-note">Quantities, reorder points and unit costs here are sample data.</p>}
  </div>;
}

export function StaffManager() {
  const { data, inviteStaff } = useWorkspace();
  const business = data.business!;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffMember["role"]>("staff");
  const [permissions, setPermissions] = useState<string[]>(["orders:manage"]);
  const [busy, setBusy] = useState(false);
  const [invitationLink, setInvitationLink] = useState("");
  const cards = [
    { label: "Team members", value: formatNumber(data.staff.length), icon: Users, tone: "teal" as const, footer: "Including the owner" },
    { label: "Managers", value: formatNumber(data.staff.filter((member) => member.role === "manager").length), icon: ShieldCheck, tone: "blue" as const, footer: "Business-level access" },
    { label: "Full access", value: formatNumber(data.staff.filter((member) => member.permissions.includes("*")).length), icon: CheckCircle2, tone: "teal" as const, footer: "Unrestricted permissions" },
    { label: "Staff accounts", value: formatNumber(data.staff.filter((member) => member.role === "staff").length), icon: Store, tone: "amber" as const, footer: "Limited permissions" },
  ];
  const invite = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await inviteStaff({ id: uuid(), businessId: business.id, name, email, role, permissions: role === "manager" ? ["*"] : permissions });
      if (result.invitationUrl) setInvitationLink(result.invitationUrl);
      toast.success(result.invitationUrl ? "Invitation link ready to share" : `Invitation saved for ${email}`);
      setName("");
      setEmail("");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to invite staff");
    } finally {
      setBusy(false);
    }
  };
  return <div className="mq-manager"><SectionTitle description="Give your team the right access without sharing your owner password." action={<span className="mq-count-chip">{data.staff.length} members</span>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>{invitationLink && <div className="mq-invitation-link"><label>Invitation link<input readOnly value={invitationLink} /></label><button type="button" className="mq-secondary-button" onClick={() => void copyText(invitationLink).then(() => toast.success("Invitation link copied"))}><Copy /> Copy link</button></div>}<div className="mq-staff-layout"><section className="mq-panel mq-staff-list"><header><h2>Team members</h2><p>{isSampleWorkspace(data) ? "Sample team" : "Authorized for this business"}</p></header>{data.staff.map((member) => <div className="mq-staff-row" key={member.id}><span className="mq-avatar-circle">{member.name.charAt(0)}</span><div><b>{member.name}</b><span>{member.email}</span><small>{member.permissions.includes("*") ? "Full access" : member.permissions.join(", ")}</small></div><StatusBadge status={member.role} /></div>)}</section><form className="mq-panel mq-editor-form mq-invite-form" onSubmit={invite}><h3>Invite a team member</h3><p>They’ll sign in with their own account. Access is limited to this business.</p><label>Full name<input required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Role<select value={role} onChange={(event) => setRole(event.target.value as StaffMember["role"])}><option value="staff">Staff</option><option value="manager">Manager</option></select></label>{role === "staff" && <div className="mq-permissions"><span>Permissions</span>{[["orders:manage", "Manage orders"], ["bookings:manage", "Manage bookings"], ["menu:edit", "Edit menu"], ["business:edit", "Edit settings"]].map(([key, label]) => <label key={key}><input type="checkbox" checked={permissions.includes(key)} onChange={(event) => setPermissions((current) => event.target.checked ? [...current, key] : current.filter((item) => item !== key))} />{label}</label>)}</div>}<button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save invitation"}<Users /></button></form></div></div>;
}

export function SettingsManager() {
  const { data, updateBusiness, mode, startLive } = useWorkspace();
  const business = data.business!;
  const [form, setForm] = useState<Business>({ ...business });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setForm({ ...business });
  }, [business]);
  const save = async (event: FormEvent) => { event.preventDefault(); setBusy(true); try { await updateBusiness(form); toast.success("Business settings saved"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save settings"); } finally { setBusy(false); } };
  const patch = (key: keyof Business, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
  const normalizedReview = normalizeGoogleReviewUrl(form.googleReviewUrl);
  const downloadReviewQr = () => {
    const svg = document.getElementById("mq-review-link-qr");
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${form.slug || "business"}-google-review-qr.svg`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return <div className="mq-manager"><SectionTitle description="Edit your profile, branding and contact details. Changes appear on the guest hub." action={<button className={business.published ? "mq-secondary-button" : "mq-primary-button"} onClick={async () => { try { await updateBusiness({ published: !business.published }); toast.success(business.published ? "Moved to draft" : "Business published"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to publish"); } }}>{business.published ? "Unpublish" : "Publish business"}<ExternalLink /></button>} /><form className="mq-settings-form" onSubmit={save}><section className="mq-panel mq-settings-section"><header><div><h2>Business profile</h2><p>Your public name, story and location.</p></div><Store /></header><div className="mq-form-grid"><PhotoField label="Logo" hint="Also the icon in your guests' browser." logo value={form.logoUrl} onChange={(logoUrl) => patch("logoUrl", logoUrl)} /><PhotoField label="Main photo" hint="The large photo at the top of your guest page." value={form.heroImageUrl} onChange={(heroImageUrl) => patch("heroImageUrl", heroImageUrl)} /></div><div className="mq-form-grid"><label>Business name<input required value={form.name} onChange={(event) => patch("name", event.target.value)} /></label><label>Permanent slug<input value={form.slug} readOnly /><small>Your permanent URL cannot be changed after displays are created.</small></label></div><div className="mq-form-grid"><label>Category<input value={form.category} onChange={(event) => patch("category", event.target.value)} /></label><label>Location<input value={form.location} onChange={(event) => patch("location", event.target.value)} /></label></div><label>Tagline<textarea value={form.tagline} onChange={(event) => patch("tagline", event.target.value)} /></label><label>Description<textarea value={form.description} onChange={(event) => patch("description", event.target.value)} /><small>Shown under “About us” on your guest page.</small></label></section><section className="mq-panel mq-settings-section"><header><div><h2>Brand & typography</h2><p>Make the guest experience feel like your business.</p></div></header><div className="mq-form-grid"><label>Accent color<div className="mq-color-input"><input type="color" value={form.accentColor} onChange={(event) => patch("accentColor", event.target.value)} /><input value={form.accentColor} onChange={(event) => patch("accentColor", event.target.value)} /></div></label><label>Heading font<select value={form.headingFont} onChange={(event) => patch("headingFont", event.target.value)}><option>Playfair Display</option><option>Montserrat</option><option>DM Sans</option><option>Alegreya SC</option><option>Ruda</option></select></label><label>Body font<select value={form.bodyFont} onChange={(event) => patch("bodyFont", event.target.value)}><option>DM Sans</option><option>Inter</option><option>Montserrat</option><option>Ruda</option></select></label></div></section><section className="mq-panel mq-settings-section"><header><div><h2>Contact &amp; guest services</h2><p>Phone, email, directions and social links.</p></div></header><div className="mq-form-grid"><label>Phone<input value={form.phone} onChange={(event) => patch("phone", event.target.value)} /></label><label>Email<input type="email" value={form.email} onChange={(event) => patch("email", event.target.value)} /></label></div><label>Address<textarea value={form.address} onChange={(event) => patch("address", event.target.value)} /></label><div className="mq-form-grid"><label>Google Maps URL<input type="url" value={form.googleMapsUrl} onChange={(event) => patch("googleMapsUrl", event.target.value)} /></label><label>Facebook URL<input type="url" value={form.facebookUrl} onChange={(event) => patch("facebookUrl", event.target.value)} /></label><label>Instagram URL<input type="url" value={form.instagramUrl} onChange={(event) => patch("instagramUrl", event.target.value)} /></label><label>Your website<input type="url" value={form.guestInfo?.websiteUrl ?? ""} onChange={(event) => patch("guestInfo", { ...form.guestInfo, websiteUrl: event.target.value })} placeholder="https://…" /></label></div></section><section className="mq-panel mq-settings-section mq-settings-review"><header><div><h2>Google reviews</h2><p>Powers the review button, QR code and Google review guide on your guest hub.</p></div><Star /></header><label>Google review link<input type="url" value={form.googleReviewUrl} onChange={(event) => patch("googleReviewUrl", event.target.value)} onBlur={() => setForm((current) => ({ ...current, googleReviewUrl: normalizeGoogleReviewUrl(current.googleReviewUrl) }))} placeholder="https://g.page/r/…/review" /><small>In Google Business Profile (on a computer), open <b>Read reviews → Get more reviews → Share</b> and copy the review link. Paste it here and guests open Google's review form in one tap. A Google Maps place link that contains your place ID is converted automatically.</small></label><div className="mq-review-finder"><a className="mq-secondary-button" href={googleMapsSearchUrl({ name: form.name, address: form.address, location: form.location })} target="_blank" rel="noreferrer">Find my business on Google <ExternalLink /></a><span>Not sure where the link is? Open your listing on Google Maps, tap Share, and copy the review link.</span></div><div className="mq-review-link-status">{form.googleReviewUrl && isDirectGoogleReviewUrl(form.googleReviewUrl) ? <><span className="is-ready"><CheckCircle2 /> One-tap Google review ready — guests open your review form in one tap.</span><a className="mq-secondary-button" href={form.googleReviewUrl} target="_blank" rel="noreferrer">Test review link <ExternalLink /></a></> : form.googleReviewUrl && isGoogleLink(form.googleReviewUrl) ? <><span>This link opens your Google listing, so guests then tap “Write a review”. Paste your review form link for one tap.</span><a className="mq-secondary-button" href={form.googleReviewUrl} target="_blank" rel="noreferrer">Test link <ExternalLink /></a></> : form.googleReviewUrl ? <span>That does not look like a Google link yet. Guests will see a Google Maps search until it is fixed.</span> : <span>No Google review link saved yet — guests will see a Google Maps search for your business.</span>}</div>{normalizedReview && isGoogleLink(normalizedReview) && <div className="mq-review-qr"><div className="mq-review-qr__code"><QRCodeSVG id="mq-review-link-qr" value={normalizedReview} size={112} level="M" fgColor="#102a2e" bgColor="#ffffff" /></div><div className="mq-review-qr__info"><b>Ready to print or share</b><span>{isDirectGoogleReviewUrl(normalizedReview) ? "This QR opens your Google review form directly. Print it for tables, the front desk or receipts." : "This QR opens your saved Google link. Paste your review form link for a true one-tap QR."}</span><div className="mq-review-qr__actions"><button type="button" className="mq-secondary-button" onClick={() => void copyText(normalizedReview).then(() => toast.success("Google review link copied"))}><Copy /> Copy link</button><button type="button" className="mq-secondary-button" onClick={downloadReviewQr}><ArrowDownToLine /> Download QR</button></div></div></div>}</section><div className="mq-settings-save"><span>{mode === "demo" ? "Changes are saved in this browser." : "Changes are saved to your live workspace."}</span><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save all changes"}<Check /></button></div></form>{mode === "demo" && !BUILD_OPEN_ACCESS && <button className="mq-text-button" onClick={startLive}>Ready for live? Use account sign in</button>}</div>;
}
