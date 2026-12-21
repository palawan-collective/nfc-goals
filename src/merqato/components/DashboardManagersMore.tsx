import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, BarChart3, CalendarDays, Check,
  CheckCircle2, CircleDollarSign, Copy, Edit3, ExternalLink, FileText, MessageSquareText, Minus,
  Plus, QrCode, ShieldCheck, Star, Store, Users, Wifi, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { createPaymentMethod, ensurePaymentMethodTemplates, isPaymentMethodConfigured, paymentMethodErrors } from "../payments";
import type { Business, LoyaltyMember, PaymentMethod, Promotion, QrTag, StaffMember } from "../types";
import { copyText, downloadFile, formatNumber, formatPeso, permanentGuestUrl, relativeTime, uuid, withDemo } from "../utils";
import { EmptyState, Modal, SectionTitle, StatusBadge } from "./DashboardManagers";
import PaymentMethodsEditor from "./PaymentMethodsEditor";
import { ActivityChart, DataTable, DonutChart, MetricCard, ProgressList } from "./DashboardVisuals";
import { buildActivitySeries, getChannelMix, getOrderStatusMix, getReportMetrics } from "../dashboardData";

export function PaymentsManager() {
  const { data, updateBusiness, mode } = useWorkspace();
  const business = data.business!;
  const [methods, setMethods] = useState<PaymentMethod[]>(() => ensurePaymentMethodTemplates(business.paymentMethods));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
  const pending = data.orders.filter((order) => order.paymentStatus !== "paid");
  const readyCount = methods.filter((method) => method.enabled && isPaymentMethodConfigured(method) && !method.isPlaceholder).length;

  return <div className="mq-manager">
    <SectionTitle title="Payments" description="Set each business payment destination explicitly, then review manual payment requests." action={<button className="mq-secondary-button" onClick={addCustom}><Plus /> Add custom method</button>} />
    <div className="mq-payment-setup-summary"><ShieldCheck /><div><b>{readyCount} payment {readyCount === 1 ? "method" : "methods"} ready</b><p>Only enabled, configured methods appear to guests. Demo placeholders are never real destinations.</p></div><button className="mq-primary-button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save payment settings"}<Check /></button></div>
    {error && <p className="mq-form-error mq-payment-setup-error">{error}</p>}
    <PaymentMethodsEditor methods={methods} onChange={setMethods} />
    <section className="mq-panel mq-verification-queue"><header><div><h2>Awaiting payment verification</h2><p>These orders have not been marked as paid.</p></div><span>{pending.length}</span></header>{pending.slice(0, 5).map((order) => <div key={order.id}><span><b>{order.reference}</b><small>{order.customerName} · {order.paymentMethod}</small></span><StatusBadge status={order.paymentStatus} /><b>{formatPeso(order.total)}</b><Link to={withDemo("/dashboard/orders", mode === "demo")}>Review <ArrowRight /></Link></div>)}{!pending.length && <p className="mq-muted-copy">No payment requests are waiting.</p>}</section>
  </div>;
}

export function WifiManager() {
  const { data, updateBusiness } = useWorkspace();
  const business = data.business!;
  const [name, setName] = useState(business.wifiName);
  const [password, setPassword] = useState(business.wifiPassword);
  const [busy, setBusy] = useState(false);
  const save = async (event: FormEvent) => { event.preventDefault(); setBusy(true); try { await updateBusiness({ wifiName: name, wifiPassword: password }); toast.success("Guest Wi-Fi details updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save Wi-Fi"); } finally { setBusy(false); } };
  return <div className="mq-manager"><SectionTitle title="Guest Wi-Fi" description="Share network details without exposing them in your public website code." /><div className="mq-wifi-settings"><form className="mq-panel mq-editor-form" onSubmit={save}><div className="mq-settings-icon"><Wifi /></div><h3>Network details</h3><p>Guests can copy these details from their digital hub.</p><label>Network name (SSID)<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Business_Guest" /></label><label>Password<input required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Guest password" /></label><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save Wi-Fi details"}<Check /></button></form><div className="mq-panel mq-wifi-preview"><span className="mq-eyebrow">GUEST PREVIEW</span><div className="mq-wifi-card"><span className="mq-wifi-card__icon"><Wifi /></span><h2>Guest Wi-Fi</h2><p>Use these details to connect.</p><div className="mq-wifi-detail"><span>Network name</span><b>{name || "Not set"}</b><Copy /></div><div className="mq-wifi-detail"><span>Password</span><b>{password || "Not set"}</b><Copy /></div></div></div></div></div>;
}

export function PromotionsManager() {
  const { data, savePromotion, mode } = useWorkspace();
  const business = data.business!;
  const [editor, setEditor] = useState<Promotion | null>(null);
  const [busy, setBusy] = useState(false);
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, title: "", description: "", imageUrl: "/images/merqato/tours-lagoon.jpg", active: true, displayOrder: data.promotions.length + 1 });
  const cards = [
    { label: "All promotions", value: formatNumber(data.promotions.length), icon: Star, tone: "violet" as const, footer: "Offers and announcements" },
    { label: "Visible now", value: formatNumber(data.promotions.filter((item) => item.active).length), icon: CheckCircle2, tone: "teal" as const, footer: "Published to guests" },
    { label: "Hidden drafts", value: formatNumber(data.promotions.filter((item) => !item.active).length), icon: ExternalLink, tone: "blue" as const, footer: "Not on the guest hub" },
    { label: "Scheduled", value: formatNumber(data.promotions.filter((item) => item.startDate || item.endDate).length), icon: CalendarDays, tone: "amber" as const, footer: "Date-bounded offers" },
  ];
  const save = async (event: FormEvent) => { event.preventDefault(); if (!editor) return; setBusy(true); try { await savePromotion(editor); toast.success("Promotion saved"); setEditor(null); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save promotion"); } finally { setBusy(false); } };
    return <div className="mq-manager"><SectionTitle title="Promotions & Announcements" description="Publish offers and updates directly to the guest experience." action={<button className="mq-primary-button" onClick={openNew}><Plus /> New promotion</button>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-promotion-grid">{data.promotions.map((promotion) => <article className="mq-promotion-card" key={promotion.id}><div className="mq-promotion-card__image" style={{ backgroundImage: `url(${promotion.imageUrl})` }}><span className={promotion.active ? "mq-published" : "mq-draft"}>{promotion.active ? "Live" : "Hidden"}</span></div><div><p className="mq-eyebrow">PROMOTION</p><h3>{promotion.title}</h3><p>{promotion.description}</p><div><button className="mq-secondary-button" onClick={() => setEditor(promotion)}><Edit3 /> Edit</button><button className={`mq-toggle ${promotion.active ? "is-on" : ""}`} onClick={async () => { try { await savePromotion({ ...promotion, active: !promotion.active }); toast.success(promotion.active ? "Promotion hidden" : "Promotion published"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update"); } }} aria-label={`${promotion.active ? "Hide" : "Publish"} promotion`}><i /></button></div></div></article>)}</div>{!data.promotions.length && <EmptyState icon={<Star />} title="No promotions yet" copy="Create an offer or announcement for your guests." action={<button className="mq-primary-button" onClick={openNew}>Create promotion</button>} />}{editor && <Modal title={editor.title ? "Edit promotion" : "New promotion"} onClose={() => setEditor(null)} wide><form className="mq-editor-form" onSubmit={save}><div className="mq-editor-image"><img src={editor.imageUrl} alt="" /><label>Image URL<input value={editor.imageUrl} onChange={(event) => setEditor({ ...editor, imageUrl: event.target.value })} /></label></div><label>Title<input required value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} placeholder="e.g. 20% off island tours" /></label><label>Description<textarea required value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} /></label><div className="mq-form-grid"><label>Display order<input type="number" min="0" value={editor.displayOrder} onChange={(event) => setEditor({ ...editor, displayOrder: Number(event.target.value) })} /></label><label className="mq-checkbox-label"><input type="checkbox" checked={editor.active} onChange={(event) => setEditor({ ...editor, active: event.target.checked })} /> Visible to guests</label></div><div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save promotion"}<Check /></button></div></form></Modal>}</div>;
}

export function FeedbackManager() {
  const { data, updateFeedbackStatus, updateLoyaltyStamps } = useWorkspace();
  const [tab, setTab] = useState<"feedback" | "loyalty">("feedback");
  const averageRating = data.feedback.length ? data.feedback.reduce((sum, item) => sum + item.rating, 0) / data.feedback.length : 0;
  const cards = tab === "feedback" ? [
    { label: "All feedback", value: formatNumber(data.feedback.length), icon: MessageSquareText, tone: "violet" as const, footer: "Public and private" },
    { label: "Average rating", value: averageRating.toFixed(1), icon: Star, tone: "amber" as const, footer: "Out of 5 stars" },
    { label: "Needs attention", value: formatNumber(data.feedback.filter((item) => item.status === "new").length), icon: Edit3, tone: "blue" as const, footer: "New customer messages" },
    { label: "Replied", value: formatNumber(data.feedback.filter((item) => item.status === "replied").length), icon: CheckCircle2, tone: "teal" as const, footer: "Responses completed" },
  ] : [
    { label: "Loyalty members", value: formatNumber(data.loyalty.length), icon: Users, tone: "violet" as const, footer: "Active reward accounts" },
    { label: "Stamps issued", value: formatNumber(data.loyalty.reduce((sum, member) => sum + member.stamps, 0)), icon: Star, tone: "amber" as const, footer: "Across all members" },
    { label: "Active members", value: formatNumber(data.loyalty.filter((member) => member.active).length), icon: CheckCircle2, tone: "teal" as const, footer: "Currently enrolled" },
    { label: "Inactive members", value: formatNumber(data.loyalty.filter((member) => !member.active).length), icon: Users, tone: "blue" as const, footer: "Not collecting stamps" },
  ];
  return <div className="mq-manager"><SectionTitle title="Feedback & Loyalty" description="Respond to customers and manage their rewards." /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-filter-tabs"><button className={tab === "feedback" ? "is-active" : ""} onClick={() => setTab("feedback")}>Customer feedback <span>{data.feedback.length}</span></button><button className={tab === "loyalty" ? "is-active" : ""} onClick={() => setTab("loyalty")}>Loyalty members <span>{data.loyalty.length}</span></button></div>{tab === "feedback" ? <div className="mq-inquiry-list">{data.feedback.map((item) => <article className="mq-inquiry-card" key={item.id}><div className="mq-inquiry-card__head"><span className="mq-avatar-circle">{item.name.charAt(0)}</span><div><b>{item.name}</b><span>{relativeTime(item.createdAt)} · {item.isPrivate ? "Private" : "Public"}</span></div><span className="mq-stars">{Array.from({ length: item.rating }, (_, index) => <Star key={index} />)}</span><StatusBadge status={item.status} /></div><p>{item.message}</p><div className="mq-inquiry-card__actions"><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "read")}>Mark read</button><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "replied")}>Mark replied</button></div></article>)}{!data.feedback.length && <EmptyState icon={<MessageSquareText />} title="No feedback yet" copy="Private guest comments will appear here." />}</div> : <div className="mq-loyalty-list">{data.loyalty.map((member) => <article className="mq-loyalty-card" key={member.id}><span className="mq-avatar-circle">{member.name.charAt(0)}</span><div><h3>{member.name}</h3><p>{member.phone} · {member.rewardCode}</p></div><div className="mq-stamp-control"><button onClick={() => void updateLoyaltyStamps(member.id, Math.max(0, member.stamps - 1))}><Minus /></button><span><b>{member.stamps}</b><small>stamps</small></span><button onClick={() => void updateLoyaltyStamps(member.id, member.stamps + 1)}><Plus /></button></div><StatusBadge status={member.active ? "active" : "inactive"} /></article>)}{!data.loyalty.length && <EmptyState icon={<Star />} title="No loyalty members yet" copy="Member stamps and reward codes will appear here." />}</div>}</div>;
}

export function TagsManager() {
  const { data, saveTag, mode } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const [editor, setEditor] = useState<QrTag | null>(null);
  const [busy, setBusy] = useState(false);
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, label: "", location: "", tagKey: `tag-${Math.random().toString(36).slice(2, 8)}`, active: true, scanCount: 0 });
  const cards = [
    { label: "Digital displays", value: formatNumber(data.tags.length), icon: QrCode, tone: "violet" as const, footer: "QR and NFC destinations" },
    { label: "Active displays", value: formatNumber(data.tags.filter((tag) => tag.active).length), icon: CheckCircle2, tone: "teal" as const, footer: "Accepting guest scans" },
    { label: "Recorded scans", value: formatNumber(data.tags.reduce((sum, tag) => sum + tag.scanCount, 0)), icon: BarChart3, tone: "blue" as const, footer: "Across tagged displays" },
    { label: "Locations", value: formatNumber(new Set(data.tags.map((tag) => tag.location).filter(Boolean)).size), icon: Store, tone: "amber" as const, footer: "Tables, rooms and more" },
  ];
  const save = async (event: FormEvent) => { event.preventDefault(); if (!editor) return; setBusy(true); try { await saveTag(editor); toast.success("QR / NFC destination saved"); setEditor(null); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save tag"); } finally { setBusy(false); } };
  const download = (tag: QrTag) => { const svg = document.getElementById(`mq-tag-qr-${tag.id}`); if (!svg) return; downloadFile(new XMLSerializer().serializeToString(svg), `${business.slug}-${tag.tagKey}-qr.svg`, "image/svg+xml"); toast.success("QR code downloaded"); };
  return <div className="mq-manager"><SectionTitle title="QR & NFC Displays" description="Create a destination for tables, rooms, reception and other locations." action={<button className="mq-primary-button" onClick={openNew}><Plus /> Add display</button>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-tag-grid">{data.tags.map((tag) => { const url = permanentGuestUrl(business, tag); return <article className="mq-tag-card" key={tag.id}><div className="mq-tag-card__qr"><QRCodeSVG id={`mq-tag-qr-${tag.id}`} value={url} size={126} level="M" fgColor="#102a2e" bgColor="#ffffff" /><span className={tag.active ? "mq-published" : "mq-draft"}>{tag.active ? "Active" : "Inactive"}</span></div><div className="mq-tag-card__info"><p className="mq-eyebrow">{tag.location || "DIGITAL DISPLAY"}</p><h3>{tag.label}</h3><p><QrCode />{formatNumber(tag.scanCount)} scans</p><span>go.merqato.digital/{business.slug}?tag={tag.tagKey}</span><div><button className="mq-secondary-button" onClick={() => void copyText(url).then(() => toast.success("QR link copied"))}><Copy /> QR link</button><button className="mq-secondary-button" onClick={() => void copyText(permanentGuestUrl(business, tag, "nfc")).then(() => toast.success("NFC link copied"))}><Copy /> NFC link</button><button className="mq-secondary-button" onClick={() => download(tag)}><ArrowDownToLine /> QR</button><button className="mq-icon-button" onClick={() => setEditor(tag)} aria-label={`Edit ${tag.label}`}><Edit3 /></button></div></div></article>; })}</div>{!data.tags.length && <EmptyState icon={<QrCode />} title="No QR / NFC displays yet" copy="Create your first destination for a table, room or reception desk." action={<button className="mq-primary-button" onClick={openNew}>Add display</button>} />}<section className="mq-panel mq-nfc-note"><ShieldCheck /><div><h3>One URL for QR and NFC</h3><p>Print the QR code or encode the same <b>go.merqato.digital/{business.slug}?tag=…</b> URL on an NFC tag. Updating the business content never requires reprinting the tag.</p></div></section>{editor && <Modal title={editor.label ? "Edit QR / NFC display" : "Add QR / NFC display"} onClose={() => setEditor(null)}><form className="mq-editor-form" onSubmit={save}><label>Display name<input required value={editor.label} onChange={(event) => setEditor({ ...editor, label: event.target.value })} placeholder="e.g. Table 12" /></label><label>Location<input value={editor.location} onChange={(event) => setEditor({ ...editor, location: event.target.value })} placeholder="e.g. Pool restaurant" /></label><label>Tag key<input required aria-label="Tag key" value={editor.tagKey} onChange={(event) => setEditor({ ...editor, tagKey: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /><small>This key is included in the permanent URL.</small></label><label className="mq-checkbox-label"><input type="checkbox" checked={editor.active} onChange={(event) => setEditor({ ...editor, active: event.target.checked })} /> Accept scans</label><div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save display"}<Check /></button></div></form></Modal>}</div>;
}

export function ReportsManager() {
  const { data, mode } = useWorkspace();
  const demo = mode === "demo";
  const [range, setRange] = useState("30");
  const days = Number(range) || 30;
  const series = useMemo(() => buildActivitySeries(data, days, demo), [data, days, demo]);
  const metrics = getReportMetrics(data);
  const channelMix = getChannelMix(data, demo);
  const statusMix = getOrderStatusMix(data);
  const recentOrders = [...data.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
  const recentScans = [...data.scans].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  const exportCsv = () => {
    const rows = [
      ["Date", "Type", "Reference", "Detail"],
      ...data.scans.map((scan) => [scan.createdAt, "scan", scan.tagKey || "home", scan.source === "nfc" ? "NFC tap" : "QR scan"]),
      ...data.orders.map((order) => [order.createdAt, "order", order.reference, `${order.customerName} · ${formatPeso(order.total)} · ${order.paymentStatus}`]),
      ...data.bookings.map((booking) => [booking.createdAt, "booking", booking.id, `${booking.guestName} · ${booking.service}`]),
      ...data.feedback.map((item) => [item.createdAt, "feedback", item.id, `${item.name} · ${item.rating} stars`]),
    ];
    downloadFile(rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n"), `merqato-report-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv");
    toast.success("Report exported");
  };
  const cards = [
    { label: "Guest scans", value: formatNumber(metrics.scans), icon: QrCode, tone: "violet" as const, delta: demo ? "Sample" : "Live", footer: "QR and NFC discovery", trend: series.map((point) => point.scans), color: "#6c5ce7" },
    { label: "Order value", value: formatPeso(metrics.orderValue), icon: CircleDollarSign, tone: "teal" as const, delta: `${formatPeso(metrics.paidValue)} paid`, footer: `${metrics.pendingPayments} awaiting verification`, trend: series.map((point) => point.orders), color: "#20b8a6" },
    { label: "Bookings", value: formatNumber(metrics.bookings), icon: CalendarDays, tone: "amber" as const, delta: demo ? "Sample" : "Live", footer: "Service requests", trend: series.map((point) => point.bookings), color: "#f4b942" },
    { label: "Scan → order", value: `${metrics.scanToOrder.toFixed(1)}%`, icon: BarChart3, tone: "blue" as const, delta: "Conversion", footer: "Across the selected workspace", trend: series.map((point) => point.scans ? (point.orders / point.scans) * 100 : 0), color: "#3b82f6" },
  ];

  return <div className="mq-manager mq-modern-reports">
    <SectionTitle title="Reports & Activity" description="A clear, visual view of discovery, demand and fulfillment." action={<div className="mq-modern-report-actions"><select aria-label="Activity chart range" title="Activity chart date range" value={range} onChange={(event) => setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select><button className="mq-secondary-button" onClick={exportCsv} title="Export all workspace events"><ArrowDownToLine /> Export CSV</button></div>} />
    <div className="mq-modern-report-note"><span><BarChart3 /></span><div><b>{demo ? "Exploring with sample data" : "Your live workspace report"}</b><p>{demo ? "Replace the demo workspace with live data to see your own trends." : `${data.feedback.filter((item) => item.status === "new").length} new feedback items · ${metrics.pendingPayments} payments awaiting verification`}</p></div><span className={demo ? "mq-modern-sample" : "mq-modern-live"}><i />{demo ? "Demo" : "Live"}</span></div>
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-modern-report-grid">
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">TREND</p><h2>Activity over time</h2><p>Scans and orders for the last {days} days.</p></div></header><ActivityChart series={series} demo={demo} /></section>
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">DISCOVERY</p><h2>How guests arrive</h2><p>QR codes versus NFC taps.</p></div></header><DonutChart items={channelMix} label="Scans" /></section>
    </div>
    <div className="mq-modern-report-grid mq-modern-report-grid--tables">
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">ORDERS</p><h2>Recent orders</h2><p>Latest order requests and payment states.</p></div><Link to={withDemo("/dashboard/orders", mode === "demo")}>View all <ArrowRight /></Link></header><DataTable columns={[
        { key: "order", header: "Order", render: (order) => <div className="mq-modern-table__stack"><b>{order.reference}</b><small>{relativeTime(order.createdAt)}</small></div> },
        { key: "customer", header: "Customer", render: (order) => <div className="mq-modern-table__stack"><b>{order.customerName}</b><small>{order.customerPhone}</small></div> },
        { key: "total", header: "Total", render: (order) => <b>{formatPeso(order.total)}</b> },
        { key: "status", header: "Payment", render: (order) => <StatusBadge status={order.paymentStatus} /> },
      ]} rows={recentOrders} getRowKey={(order) => order.id} empty={<div className="mq-modern-empty"><FileText /><p>No orders yet</p><span>New order requests will appear here.</span></div>} /></section>
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">PIPELINE</p><h2>Order health</h2><p>Current fulfillment status.</p></div></header><ProgressList items={statusMix} /><div className="mq-modern-report-callout"><MessageSquareText /><span><b>{data.feedback.filter((item) => item.status === "new").length} new feedback items</b><small>Review private guest inquiries from the Feedback section.</small></span></div></section>
    </div>
    <section className="mq-panel mq-modern-panel mq-modern-report-table"><header><div><p className="mq-eyebrow">DISCOVERY LOG</p><h2>Recent scans</h2><p>QR and NFC activity from your permanent destinations.</p></div></header><DataTable columns={[
      { key: "source", header: "Source", render: (scan) => <span className="mq-modern-source"><QrCode />{scan.source === "nfc" ? "NFC tap" : "QR scan"}</span> },
      { key: "destination", header: "Destination", render: (scan) => <div className="mq-modern-table__stack"><b>{scan.tagKey || "Digital hub"}</b><small>{scan.tagId || "Permanent link"}</small></div> },
      { key: "when", header: "When", render: (scan) => <time>{relativeTime(scan.createdAt)}</time> },
    ]} rows={recentScans} getRowKey={(scan) => scan.id} empty={<div className="mq-modern-empty"><QrCode /><p>No scans yet</p><span>Share your guest link to start collecting activity.</span></div>} /></section>
  </div>;
}

export function StaffManager() {
  const { data, inviteStaff, mode } = useWorkspace();
  const business = data.business!;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffMember["role"]>("staff");
  const [permissions, setPermissions] = useState<string[]>(["orders:manage"]);
  const [busy, setBusy] = useState(false);
  const [invitationLink, setInvitationLink] = useState("");
  const cards = [
    { label: "Team members", value: formatNumber(data.staff.length), icon: Users, tone: "violet" as const, footer: "Including the owner" },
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
  return <div className="mq-manager"><SectionTitle title="Staff Access" description="Give your team the right access without sharing your owner password." action={<span className="mq-count-chip">{data.staff.length} members</span>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>{invitationLink && <div className="mq-invitation-link"><label>Invitation link<input readOnly value={invitationLink} /></label><button type="button" className="mq-secondary-button" onClick={() => void copyText(invitationLink).then(() => toast.success("Invitation link copied"))}><Copy /> Copy link</button></div>}<div className="mq-staff-layout"><section className="mq-panel mq-staff-list"><header><h2>Team members</h2><p>{mode === "demo" ? "Sample team" : "Authorized for this business"}</p></header>{data.staff.map((member) => <div className="mq-staff-row" key={member.id}><span className="mq-avatar-circle">{member.name.charAt(0)}</span><div><b>{member.name}</b><span>{member.email}</span><small>{member.permissions.includes("*") ? "Full access" : member.permissions.join(", ")}</small></div><StatusBadge status={member.role} /></div>)}</section><form className="mq-panel mq-editor-form mq-invite-form" onSubmit={invite}><h3>Invite a team member</h3><p>They’ll sign in with their own account. Access is limited to this business.</p><label>Full name<input required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Role<select value={role} onChange={(event) => setRole(event.target.value as StaffMember["role"])}><option value="staff">Staff</option><option value="manager">Manager</option></select></label>{role === "staff" && <div className="mq-permissions"><span>Permissions</span>{[["orders:manage", "Manage orders"], ["bookings:manage", "Manage bookings"], ["menu:edit", "Edit menu"], ["business:edit", "Edit settings"]].map(([key, label]) => <label key={key}><input type="checkbox" checked={permissions.includes(key)} onChange={(event) => setPermissions((current) => event.target.checked ? [...current, key] : current.filter((item) => item !== key))} />{label}</label>)}</div>}<button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save invitation"}<Users /></button></form></div></div>;
}

export function SettingsManager() {
  const { data, updateBusiness, mode, startLive } = useWorkspace();
  const business = data.business!;
  const [form, setForm] = useState<Business>({ ...business });
  const [busy, setBusy] = useState(false);
  const save = async (event: FormEvent) => { event.preventDefault(); setBusy(true); try { await updateBusiness(form); toast.success("Business settings saved"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save settings"); } finally { setBusy(false); } };
  const patch = (key: keyof Business, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
  return <div className="mq-manager"><SectionTitle title="Business Settings" description="Edit your profile, branding and contact details. Changes appear on the guest hub." action={<button className={business.published ? "mq-secondary-button" : "mq-primary-button"} onClick={async () => { try { await updateBusiness({ published: !business.published }); toast.success(business.published ? "Moved to draft" : "Business published"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to publish"); } }}>{business.published ? "Unpublish" : "Publish business"}<ExternalLink /></button>} /><form className="mq-settings-form" onSubmit={save}><section className="mq-panel mq-settings-section"><header><div><h2>Business profile</h2><p>Your public name, story and location.</p></div><Store /></header><div className="mq-settings-profile"><img src={form.heroImageUrl} alt="Business cover" /><div><label>Business name<input required value={form.name} onChange={(event) => patch("name", event.target.value)} /></label><label>Permanent slug<input value={form.slug} readOnly /><small>Your permanent URL cannot be changed after displays are created.</small></label></div></div><div className="mq-form-grid"><label>Category<input value={form.category} onChange={(event) => patch("category", event.target.value)} /></label><label>Location<input value={form.location} onChange={(event) => patch("location", event.target.value)} /></label></div><label>Tagline<textarea value={form.tagline} onChange={(event) => patch("tagline", event.target.value)} /></label><label>Description<textarea value={form.description} onChange={(event) => patch("description", event.target.value)} /></label><label>Hero image URL<input value={form.heroImageUrl} onChange={(event) => patch("heroImageUrl", event.target.value)} /></label></section><section className="mq-panel mq-settings-section"><header><div><h2>Brand & typography</h2><p>Make the guest experience feel like your business.</p></div></header><div className="mq-form-grid"><label>Accent color<div className="mq-color-input"><input type="color" value={form.accentColor} onChange={(event) => patch("accentColor", event.target.value)} /><input value={form.accentColor} onChange={(event) => patch("accentColor", event.target.value)} /></div></label><label>Heading font<select value={form.headingFont} onChange={(event) => patch("headingFont", event.target.value)}><option>Playfair Display</option><option>Montserrat</option><option>DM Sans</option></select></label><label>Body font<select value={form.bodyFont} onChange={(event) => patch("bodyFont", event.target.value)}><option>DM Sans</option><option>Inter</option><option>Montserrat</option></select></label></div></section><section className="mq-panel mq-settings-section"><header><div><h2>Contact & guest services</h2><p>Phone, email, directions, reviews, social and Wi-Fi.</p></div></header><div className="mq-form-grid"><label>Phone<input value={form.phone} onChange={(event) => patch("phone", event.target.value)} /></label><label>Email<input type="email" value={form.email} onChange={(event) => patch("email", event.target.value)} /></label></div><label>Address<textarea value={form.address} onChange={(event) => patch("address", event.target.value)} /></label><div className="mq-form-grid"><label>Google Maps URL<input type="url" value={form.googleMapsUrl} onChange={(event) => patch("googleMapsUrl", event.target.value)} /></label><label>Google review URL<input type="url" value={form.googleReviewUrl} onChange={(event) => patch("googleReviewUrl", event.target.value)} /></label><label>Facebook URL<input type="url" value={form.facebookUrl} onChange={(event) => patch("facebookUrl", event.target.value)} /></label><label>Instagram URL<input type="url" value={form.instagramUrl} onChange={(event) => patch("instagramUrl", event.target.value)} /></label></div></section><div className="mq-settings-save"><span>{mode === "demo" ? "Demo changes are saved in this browser." : "Changes are saved to your live workspace."}</span><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save all changes"}<Check /></button></div></form>{mode === "demo" && <button className="mq-text-button" onClick={startLive}>Ready for live? Use account sign in</button>}</div>;
}
