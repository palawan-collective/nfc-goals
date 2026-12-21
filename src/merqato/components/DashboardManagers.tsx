import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, BarChart3, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleDollarSign, Clock3, Copy, Edit3, ExternalLink,
  FileText, Filter, MessageSquareText, Minus, Package, Plus, QrCode, Search,
  ShieldCheck, Star, Store, Trash2, Wifi, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import type { Booking, Feedback, MenuItem, Order, Promotion, QrTag, StaffMember } from "../types";
import { copyText, downloadFile, formatNumber, formatPeso, makeId, permanentGuestUrl, relativeTime, uuid, withDemo } from "../utils";
import { MetricCard } from "./DashboardVisuals";

export function SectionTitle({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mq-section-title"><div><p className="mq-eyebrow">WORKSPACE</p><h2>{title}</h2><p>{description}</p></div>{action}</div>;
}

export function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="mq-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`mq-modal ${wide ? "mq-modal--wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button onClick={onClose} aria-label="Close dialog"><X /></button></header>{children}</section></div>;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`mq-status-badge mq-status-${status.replace(/_/g, "-")}`}>{status.replace(/_/g, " ")}</span>;
}

export function EmptyState({ icon, title, copy, action }: { icon?: ReactNode; title: string; copy: string; action?: ReactNode }) {
  return <div className="mq-empty-state">{icon}<h3>{title}</h3><p>{copy}</p>{action}</div>;
}

export function MenuManager() {
  const { data, saveMenuItem } = useWorkspace();
  const business = data.business!;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [editor, setEditor] = useState<MenuItem | null>(null);
  const [busy, setBusy] = useState(false);
  const categories = ["All", ...Array.from(new Set(data.menu.map((item) => item.category)))];
  const items = data.menu.filter((item) => (category === "All" || item.category === category) && `${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase()));
  const cards = [
    { label: "Catalogue items", value: formatNumber(data.menu.length), icon: Package, tone: "violet" as const, footer: `${categories.length - 1} categories` },
    { label: "Available", value: formatNumber(data.menu.filter((item) => item.available).length), icon: CheckCircle2, tone: "teal" as const, footer: "Visible to guests" },
    { label: "Featured", value: formatNumber(data.menu.filter((item) => item.special).length), icon: Star, tone: "amber" as const, footer: "Special offers" },
    { label: "Hidden items", value: formatNumber(data.menu.filter((item) => !item.available).length), icon: Store, tone: "blue" as const, footer: "Currently unavailable" },
  ];
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, category: categories[1] || "General", name: "", description: "", price: 0, imageUrl: "/images/merqato/menu-lobster.jpg", available: true, special: false, displayOrder: data.menu.length + 1 });
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!editor) return; setBusy(true);
    try { await saveMenuItem({ ...editor, price: Number(editor.price) }); toast.success("Menu item saved"); setEditor(null); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save item"); }
    finally { setBusy(false); }
  };
  return <div className="mq-manager">
    <SectionTitle title="Menu & Catalog" description="Update dishes, products, services, prices and availability." action={<button className="mq-primary-button" onClick={openNew}><Plus /> Add item</button>} />
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-table-tools"><label className="mq-search-input"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items…" /></label><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><span>{items.length} items</span></div>
    <div className="mq-data-table mq-menu-table"><div className="mq-data-table__head"><span>Item</span><span>Category</span><span>Price</span><span>Availability</span><span /></div>{items.map((item) => <div className="mq-data-table__row" key={item.id}><div className="mq-table-item"><img src={item.imageUrl} alt="" /><span><b>{item.name}</b><small>{item.description}</small></span></div><span>{item.category}{item.special && <i className="mq-special-dot">Special</i>}</span><b>{formatPeso(item.price)}</b><button className={`mq-toggle ${item.available ? "is-on" : ""}`} onClick={async () => { try { await saveMenuItem({ ...item, available: !item.available }); toast.success(item.available ? "Item hidden from guests" : "Item is available"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update"); } }} aria-label={`${item.available ? "Hide" : "Show"} ${item.name}`}><i /></button><button className="mq-icon-button" onClick={() => setEditor(item)} aria-label={`Edit ${item.name}`}><Edit3 /></button></div>)}</div>
    {!items.length && <EmptyState icon={<Package />} title="No items found" copy="Add your first menu item or change the filters." action={<button className="mq-secondary-button" onClick={openNew}>Add an item</button>} />}
    {editor && <Modal title={editor.name ? "Edit menu item" : "Add menu item"} onClose={() => setEditor(null)} wide><form className="mq-editor-form" onSubmit={save}><div className="mq-editor-image"><img src={editor.imageUrl} alt="" /><label>Image URL<input value={editor.imageUrl} onChange={(event) => setEditor({ ...editor, imageUrl: event.target.value })} /></label></div><div className="mq-form-grid"><label>Item name<input required value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} placeholder="e.g. Grilled fish" /></label><label>Category<input required value={editor.category} onChange={(event) => setEditor({ ...editor, category: event.target.value })} list="menu-categories" /><datalist id="menu-categories">{categories.slice(1).map((item) => <option key={item}>{item}</option>)}</datalist></label><label>Price (PHP)<input required type="number" min="0" step="0.01" value={editor.price} onChange={(event) => setEditor({ ...editor, price: Number(event.target.value) })} /></label><label>Display order<input type="number" min="0" value={editor.displayOrder} onChange={(event) => setEditor({ ...editor, displayOrder: Number(event.target.value) })} /></label></div><label>Description<textarea value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} placeholder="A short, appealing description" /></label><div className="mq-editor-checks"><label><input type="checkbox" checked={editor.available} onChange={(event) => setEditor({ ...editor, available: event.target.checked })} /> Available to guests</label><label><input type="checkbox" checked={editor.special} onChange={(event) => setEditor({ ...editor, special: event.target.checked })} /> Mark as special</label></div><div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save item"}<Check /></button></div></form></Modal>}
  </div>;
}

export function OrdersManager() {
  const { data, updateOrderStatus, requestPaymentVerification, mode } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Order | null>(null);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const orders = data.orders.filter((order) => filter === "all" || order.orderStatus === filter || order.paymentStatus === filter);
  const cards = [
    { label: "Total orders", value: formatNumber(data.orders.length), icon: CircleDollarSign, tone: "violet" as const, footer: `${orders.length} in this view` },
    { label: "Order value", value: formatPeso(data.orders.reduce((sum, order) => sum + order.total, 0)), icon: BarChart3, tone: "teal" as const, footer: "All order requests" },
    { label: "Paid orders", value: formatNumber(data.orders.filter((order) => order.paymentStatus === "paid").length), icon: CheckCircle2, tone: "blue" as const, footer: "Payment confirmed" },
    { label: "Needs review", value: formatNumber(data.orders.filter((order) => order.paymentStatus === "pending_verification").length), icon: ShieldCheck, tone: "amber" as const, footer: "Payment references" },
  ];
  const verify = async (event: FormEvent) => {
    event.preventDefault(); if (!selected) return; setBusy(true);
    try { await requestPaymentVerification(selected.id, reference, note); toast.success("Sent for verification — payment is still pending"); setSelected(null); setReference(""); setNote(""); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to request verification"); }
    finally { setBusy(false); }
  };
  return <div className="mq-manager"><SectionTitle title="Orders" description="Track order progress and route manual payments for verification." action={<span className="mq-live-chip"><i /> {mode === "demo" ? "Demo orders" : "Live orders"}</span>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-filter-tabs">{["all", "pending", "confirmed", "preparing", "ready", "completed", "pending_verification"].map((status) => <button key={status} className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>{status.replace(/_/g, " ")}</button>)}</div><div className="mq-data-table mq-orders-table"><div className="mq-data-table__head"><span>Order</span><span>Customer</span><span>Total</span><span>Payment</span><span>Status</span><span /></div>{orders.map((order) => <div className="mq-data-table__row" key={order.id}><div><b>{order.reference}</b><small>{relativeTime(order.createdAt)}</small></div><span><b>{order.customerName}</b><small>{order.customerPhone}</small></span><b>{formatPeso(order.total)}</b><StatusBadge status={order.paymentStatus} /><select value={order.orderStatus} onChange={async (event) => { try { await updateOrderStatus(order.id, event.target.value); toast.success("Order status updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update order"); } }}>{["pending", "confirmed", "preparing", "ready", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}</select><button className="mq-icon-button" onClick={() => { setSelected(order); setReference(order.paymentReference || ""); setNote(order.paymentNote || ""); }} aria-label={`View ${order.reference}`}><ChevronRight /></button></div>)}</div>{!orders.length && <EmptyState icon={<CircleDollarSign />} title="No orders in this view" copy="New guest order requests will appear here." />}
    {selected && <Modal title={`Order ${selected.reference}`} onClose={() => setSelected(null)} wide><div className="mq-order-detail"><div className="mq-order-detail__customer"><div><small>Customer</small><b>{selected.customerName}</b><span>{selected.customerPhone}</span></div><StatusBadge status={selected.orderStatus} /></div><div className="mq-order-lines">{selected.items.map((item) => <div key={item.menuItemId}><span>{item.name} <small>× {item.quantity}</small></span><b>{formatPeso(item.price * item.quantity)}</b></div>)}</div><div className="mq-order-detail__total"><span>Total</span><b>{formatPeso(selected.total)}</b></div><div className="mq-payment-detail"><CircleDollarSign /><div><b>{selected.paymentMethod}</b><p>Payment status: <StatusBadge status={selected.paymentStatus} /></p>{selected.paymentReference && <small>Reference: {selected.paymentReference}</small>}</div></div>{selected.paymentStatus !== "paid" && <form className="mq-verify-form" onSubmit={verify}><h3>Manual payment verification</h3><p>Recording a reference does not confirm payment. It sends the order for verification while keeping the payment pending.</p><label>Transaction reference<input required value={reference} onChange={(event) => setReference(event.target.value)} placeholder="e.g. GCash transaction ID" /></label><label>Note for the verification team<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add any useful context" /></label><button className="mq-secondary-button" disabled={busy}>{busy ? "Sending…" : "Send for verification"}<ShieldCheck /></button></form>}<label className="mq-status-select">Order status<select value={selected.orderStatus} onChange={async (event) => { await updateOrderStatus(selected.id, event.target.value); setSelected({ ...selected, orderStatus: event.target.value as Order["orderStatus"] }); }}>{["pending", "confirmed", "preparing", "ready", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}</select></label></div></Modal>}
  </div>;
}

export function BookingsManager() {
  const { data, updateBookingStatus } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const bookings = data.bookings.filter((booking) => filter === "all" || booking.status === filter);
  const cards = [
    { label: "Requests", value: formatNumber(data.bookings.length), icon: CalendarDays, tone: "violet" as const, footer: `${bookings.length} in this view` },
    { label: "Awaiting reply", value: formatNumber(data.bookings.filter((booking) => booking.status === "pending").length), icon: Clock3, tone: "amber" as const, footer: "Pending requests" },
    { label: "Confirmed", value: formatNumber(data.bookings.filter((booking) => booking.status === "confirmed").length), icon: CheckCircle2, tone: "teal" as const, footer: "Ready for guests" },
    { label: "Guest places", value: formatNumber(data.bookings.reduce((sum, booking) => sum + booking.guests, 0)), icon: Star, tone: "blue" as const, footer: "Across all requests" },
  ];
  return <div className="mq-manager"><SectionTitle title="Booking Requests" description="Review requests and confirm availability with your guests." action={<span className="mq-count-chip">{data.bookings.filter((booking) => booking.status === "pending").length} pending</span>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-filter-tabs">{["all", "pending", "confirmed", "completed", "cancelled"].map((status) => <button key={status} className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>{status}</button>)}</div><div className="mq-booking-grid">{bookings.map((booking) => <article className="mq-booking-card" key={booking.id}><div className="mq-booking-card__top"><span className="mq-booking-icon"><CalendarDays /></span><div><h3>{booking.service}</h3><p>{booking.guestName} · {booking.phone}</p></div><StatusBadge status={booking.status} /></div><div className="mq-booking-card__details"><span><Clock3 />{booking.requestedDate} at {booking.requestedTime}</span><span><CalendarDays />{booking.guests} guests</span></div>{booking.notes && <p className="mq-booking-note">“{booking.notes}”</p>}<div className="mq-booking-card__footer"><small>Requested {relativeTime(booking.createdAt)}</small><select value={booking.status} onChange={async (event) => { try { await updateBookingStatus(booking.id, event.target.value); toast.success("Booking request updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update request"); } }}>{["pending", "confirmed", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}</select></div></article>)}</div>{!bookings.length && <EmptyState icon={<CalendarDays />} title="No booking requests" copy="New requests from the guest hub will appear here." />}</div>;
}

export function InquiriesManager() {
  const { data, updateFeedbackStatus } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const items = data.feedback.filter((item) => filter === "all" || item.status === filter);
  const averageRating = data.feedback.length ? data.feedback.reduce((sum, item) => sum + item.rating, 0) / data.feedback.length : 0;
  const cards = [
    { label: "All feedback", value: formatNumber(data.feedback.length), icon: MessageSquareText, tone: "violet" as const, footer: `${items.length} in this view` },
    { label: "Average rating", value: averageRating.toFixed(1), icon: Star, tone: "amber" as const, footer: "Out of 5 stars" },
    { label: "New responses", value: formatNumber(data.feedback.filter((item) => item.status === "new").length), icon: Edit3, tone: "blue" as const, footer: "Waiting to be read" },
    { label: "Resolved", value: formatNumber(data.feedback.filter((item) => item.status === "replied").length), icon: CheckCircle2, tone: "teal" as const, footer: "Marked as replied" },
  ];
  return <div className="mq-manager"><SectionTitle title="Customer Inquiries" description="Read private feedback and keep track of your responses." action={<span className="mq-count-chip">{data.feedback.filter((item) => item.status === "new").length} new</span>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-filter-tabs">{["all", "new", "read", "replied"].map((status) => <button key={status} className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>{status}</button>)}</div><div className="mq-inquiry-list">{items.map((item) => <article className="mq-inquiry-card" key={item.id}><div className="mq-inquiry-card__head"><span className="mq-avatar-circle">{item.name.charAt(0)}</span><div><b>{item.name}</b><span>{relativeTime(item.createdAt)} · {item.isPrivate ? "Private feedback" : "Customer review"}</span></div><span className="mq-stars">{Array.from({ length: item.rating }, (_, index) => <Star key={index} />)}</span><StatusBadge status={item.status} /></div><p>{item.message}</p><div className="mq-inquiry-card__actions"><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "read")}>Mark read</button><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "replied")}>Mark replied</button></div></article>)}</div>{!items.length && <EmptyState icon={<MessageSquareText />} title="No inquiries here" copy="Private guest feedback will appear here." />}</div>;
}
