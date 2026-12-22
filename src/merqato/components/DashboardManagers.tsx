import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownToLine, CalendarDays, Check, CheckCircle2, ChevronRight, CircleDollarSign, Clock3, Edit3,
  MessageSquareText, Package, Plus, ReceiptText, Search, ShieldCheck, Star, Store, Trash2, WalletCards, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import type { MenuItem, Order, OrderItem } from "../types";
import { formatNumber, formatPeso, relativeTime, uuid } from "../utils";
import { MetricCard } from "./DashboardVisuals";
import { exportCsv } from "./DashboardAnalytics";
import { buildLedger, isSampleWorkspace, toTransaction } from "../dashboardData";
import { paymentChoices } from "../payments";
import { sampleCategoryOrder, sampleProducts } from "../sampleLedger";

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
    { label: "Catalogue items", value: formatNumber(data.menu.length), icon: Package, tone: "teal" as const, footer: `${categories.length - 1} categories` },
    { label: "Available", value: formatNumber(data.menu.filter((item) => item.available).length), icon: CheckCircle2, tone: "teal" as const, footer: "Visible to guests" },
    { label: "Featured", value: formatNumber(data.menu.filter((item) => item.special).length), icon: Star, tone: "amber" as const, footer: "Special offers" },
    { label: "Hidden items", value: formatNumber(data.menu.filter((item) => !item.available).length), icon: Store, tone: "blue" as const, footer: "Currently unavailable" },
  ];
  const openNew = () => setEditor({ id: uuid(), businessId: business.id, category: categories[1] || "General", name: "", description: "", price: 0, imageUrl: business.heroImageUrl || "/images/merqato/menu-lobster.jpg", available: true, special: false, displayOrder: data.menu.length + 1 });
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!editor) return; setBusy(true);
    try { await saveMenuItem({ ...editor, price: Number(editor.price) }); toast.success("Menu item saved"); setEditor(null); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save item"); }
    finally { setBusy(false); }
  };
  return <div className="mq-manager">
    <SectionTitle title="Menu & Catalog" description="Update dishes, products, services, prices and availability. Items priced at ₱0 show as Included, Ask at the bar or Ask for price, and guests cannot order them." action={<button className="mq-primary-button" onClick={openNew}><Plus /> Add item</button>} />
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-table-tools"><label className="mq-search-input"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items…" /></label><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><span>{items.length} items</span></div>
    <div className="mq-data-table mq-menu-table"><div className="mq-data-table__head"><span>Item</span><span>Category</span><span>Price</span><span>Availability</span><span /></div>{items.map((item) => <div className="mq-data-table__row" key={item.id}><div className="mq-table-item"><img src={item.imageUrl} alt="" /><span><b>{item.name}</b><small>{item.description}</small></span></div><span>{item.category}{item.special && <i className="mq-special-dot">Special</i>}</span><b>{item.price > 0 ? formatPeso(item.price) : "Included / Ask"}</b><button className={`mq-toggle ${item.available ? "is-on" : ""}`} onClick={async () => { try { await saveMenuItem({ ...item, available: !item.available }); toast.success(item.available ? "Item hidden from guests" : "Item is available"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update"); } }} aria-label={`${item.available ? "Hide" : "Show"} ${item.name}`}><i /></button><button className="mq-icon-button" onClick={() => setEditor(item)} aria-label={`Edit ${item.name}`}><Edit3 /></button></div>)}</div>
    {!items.length && <EmptyState icon={<Package />} title="No items found" copy="Add your first menu item or change the filters." action={<button className="mq-secondary-button" onClick={openNew}>Add an item</button>} />}
    {editor && <Modal title={editor.name ? "Edit menu item" : "Add menu item"} onClose={() => setEditor(null)} wide><form className="mq-editor-form" onSubmit={save}><div className="mq-editor-image"><img src={editor.imageUrl} alt="" /><label>Image URL<input value={editor.imageUrl} onChange={(event) => setEditor({ ...editor, imageUrl: event.target.value })} /></label></div><div className="mq-form-grid"><label>Item name<input required value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} placeholder="e.g. Grilled fish" /></label><label>Category<input required value={editor.category} onChange={(event) => setEditor({ ...editor, category: event.target.value })} list="menu-categories" /><datalist id="menu-categories">{categories.slice(1).map((item) => <option key={item}>{item}</option>)}</datalist></label><label>Price (PHP)<input required type="number" min="0" step="0.01" value={editor.price} onChange={(event) => setEditor({ ...editor, price: Number(event.target.value) })} /></label><label>Display order<input type="number" min="0" value={editor.displayOrder} onChange={(event) => setEditor({ ...editor, displayOrder: Number(event.target.value) })} /></label></div><label>Description<textarea value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} placeholder="A short, appealing description" /></label><div className="mq-editor-checks"><label><input type="checkbox" checked={editor.available} onChange={(event) => setEditor({ ...editor, available: event.target.checked })} /> Available to guests</label><label><input type="checkbox" checked={editor.special} onChange={(event) => setEditor({ ...editor, special: event.target.checked })} /> Mark as special</label></div><div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setEditor(null)}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save item"}<Check /></button></div></form></Modal>}
  </div>;
}

const ORDER_STATUSES: Array<Order["orderStatus"]> = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
const ORDER_FILTERS = ["all", "pending", "confirmed", "preparing", "ready", "completed", "cancelled", "pending_verification", "paid", "refunded"];

const channelLabel: Record<string, string> = { qr: "QR", nfc: "NFC", "front-desk": "Front desk" };

type ChargeLine = { key: string; menuItemId?: string; name: string; price: number; cost: number | ""; quantity: number; category?: string };

function emptyChargeLine(): ChargeLine {
  return { key: uuid().slice(0, 8), name: "", price: 0, cost: "", quantity: 1 };
}

export function OrdersManager() {
  const { data, updateOrderStatus, requestPaymentVerification, markOrderPaid, refundOrder } = useWorkspace();
  const business = data.business!;
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(50);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);

  const ledger = useMemo(() => buildLedger(data), [data]);
  const selected = selectedId ? data.orders.find((order) => order.id === selectedId) || null : null;
  const selectedTx = selected ? toTransaction(selected) : null;

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return ledger.filter((transaction) => {
      const matchesFilter = filter === "all" || transaction.orderStatus === filter || transaction.paymentStatus === filter;
      if (!matchesFilter) return false;
      if (!needle) return true;
      return `${transaction.reference} ${transaction.customerName} ${transaction.customerPhone} ${transaction.category} ${transaction.paymentMethod} ${transaction.roomNumber || ""}`.toLowerCase().includes(needle);
    });
  }, [ledger, filter, search]);

  const visible = filtered.slice(0, visibleCount);
  const billable = ledger.filter((transaction) => transaction.orderStatus !== "cancelled");
  const orderValue = billable.reduce((sum, transaction) => sum + transaction.total, 0);
  const grossProfit = billable.reduce((sum, transaction) => sum + transaction.profit, 0);
  const collected = billable.filter((transaction) => transaction.paymentStatus === "paid").reduce((sum, transaction) => sum + transaction.total, 0);
  const outstanding = billable.filter((transaction) => transaction.paymentStatus !== "paid" && transaction.paymentStatus !== "refunded").reduce((sum, transaction) => sum + transaction.total, 0);
  const paidCount = billable.filter((transaction) => transaction.paymentStatus === "paid").length;
  const verifying = billable.filter((transaction) => transaction.paymentStatus === "pending_verification").length;
  const refunded = ledger.filter((transaction) => transaction.paymentStatus === "refunded").reduce((sum, transaction) => sum + (transaction.refundedAmount ?? 0), 0);

  const cards = [
    { label: "Total orders", value: formatNumber(ledger.length), icon: ReceiptText, tone: "teal" as const, footer: `${filtered.length} in this view · ${formatPeso(Math.round(grossProfit))} gross profit` },
    { label: "Order value", value: formatPeso(Math.round(orderValue)), icon: CircleDollarSign, tone: "amber" as const, footer: `${billable.length} billable · ${ledger.length - billable.length} cancelled` },
    { label: "Collected", value: formatPeso(Math.round(collected)), icon: WalletCards, tone: "blue" as const, footer: `${paidCount} paid orders` },
    { label: "Outstanding", value: formatPeso(Math.round(outstanding)), icon: ShieldCheck, tone: "violet" as const, footer: `${verifying} awaiting verification${refunded > 0 ? ` · ${formatPeso(Math.round(refunded))} refunded` : ""}` },
  ];

  const openOrder = (order: Order) => {
    setSelectedId(order.id);
    setReference(order.paymentReference || "");
    setNote(order.paymentNote || "");
  };

  const verify = async (event: FormEvent) => {
    event.preventDefault(); if (!selected) return; setBusy(true);
    try { await requestPaymentVerification(selected.id, reference, note); toast.success("Sent for verification — payment is still pending"); setSelectedId(null); setReference(""); setNote(""); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to request verification"); }
    finally { setBusy(false); }
  };

  const markPaid = async () => {
    if (!selected) return; setBusy(true);
    try { await markOrderPaid(selected.id, reference); toast.success(`${selected.reference} marked as paid`); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to mark as paid"); }
    finally { setBusy(false); }
  };

  const refund = async () => {
    if (!selected) return; setBusy(true);
    try { await refundOrder(selected.id); toast.success(`${selected.reference} refunded and cancelled`); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to refund order"); }
    finally { setBusy(false); }
  };

  const changeStatus = async (id: string, status: string) => {
    try { await updateOrderStatus(id, status); toast.success("Order status updated"); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update order"); }
  };

  const exportOrders = () => {
    exportCsv(`${business.slug}-orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Reference", "Created", "Guest", "Phone", "Category", "Items", "Total", "Cost", "Profit", "Payment method", "Payment status", "Order status", "Channel", "Room", "Refunded"],
      ...filtered.map((transaction) => [
        transaction.reference, transaction.createdAt, transaction.customerName, transaction.customerPhone, transaction.category,
        transaction.items.map((item) => `${item.quantity} × ${item.name}`).join("; "),
        transaction.total, transaction.cost, transaction.profit, transaction.paymentMethod, transaction.paymentStatus,
        transaction.orderStatus, transaction.channel, transaction.roomNumber || "", transaction.refundedAmount ?? "",
      ]),
    ], "Orders exported");
  };

  return <div className="mq-manager">
    <SectionTitle title="Orders" description="Record front-desk charges, follow fulfillment and confirm payments." action={<div className="mq-section-actions"><button className="mq-secondary-button" onClick={exportOrders}><ArrowDownToLine /> Export CSV</button><button className="mq-primary-button" onClick={() => setChargeOpen(true)}><Plus /> Record charge</button></div>} />
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-table-tools">
      <label className="mq-search-input"><Search /><input value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(50); }} placeholder="Search orders, guests, rooms…" aria-label="Search orders" /></label>
      <span>{filtered.length} of {ledger.length} orders</span>
    </div>
    <div className="mq-filter-tabs" role="group" aria-label="Filter orders">{ORDER_FILTERS.map((status) => <button key={status} type="button" className={filter === status ? "is-active" : ""} onClick={() => { setFilter(status); setVisibleCount(50); }}>{status.replace(/_/g, " ")}</button>)}</div>
    <div className="mq-data-table mq-orders-table">
      <div className="mq-data-table__head"><span>Order</span><span>Customer</span><span>Category</span><span>Total</span><span>Payment</span><span>Status</span><span /></div>
      {visible.map((transaction) => {
        const order = data.orders.find((entry) => entry.id === transaction.id)!;
        return <div className="mq-data-table__row" key={order.id}>
          <div><b>{order.reference}</b><small>{relativeTime(order.createdAt)} · {channelLabel[transaction.channel] || transaction.channel}</small></div>
          <span><b>{order.customerName}</b><small>{order.customerPhone}{transaction.roomNumber ? ` · ${transaction.roomNumber}` : ""}</small></span>
          <span><b>{transaction.category}</b><small>{order.items.length} {order.items.length === 1 ? "line" : "lines"} · {formatPeso(Math.round(transaction.profit))} profit</small></span>
          <b>{formatPeso(order.total)}</b>
          <StatusBadge status={order.paymentStatus} />
          <select aria-label={`Order status for ${order.reference}`} value={order.orderStatus} onChange={(event) => void changeStatus(order.id, event.target.value)}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select>
          <button className="mq-icon-button" onClick={() => openOrder(order)} aria-label={`View ${order.reference}`}><ChevronRight /></button>
        </div>;
      })}
    </div>
    {filtered.length > visible.length && <div className="mq-table-more">
      <span>Showing {visible.length} of {filtered.length} orders</span>
      <button type="button" className="mq-secondary-button" onClick={() => setVisibleCount((count) => count + 50)}>Show 50 more</button>
    </div>}
    {!filtered.length && <EmptyState icon={<CircleDollarSign />} title={ledger.length ? "No orders match this view" : "No orders yet"} copy={ledger.length ? "Try another status filter or search term." : "New guest order requests and front-desk charges will appear here."} />}

    {selected && selectedTx && <Modal title={`Order ${selected.reference}`} onClose={() => setSelectedId(null)} wide>
      <div className="mq-order-detail">
        <div className="mq-order-detail__customer">
          <div><small>Guest</small><b>{selected.customerName}</b><span>{selected.customerPhone}{selected.roomNumber ? ` · Room ${selected.roomNumber}` : ""}</span></div>
          <StatusBadge status={selected.orderStatus} />
        </div>
        <p className="mq-order-meta">{channelLabel[selectedTx.channel] || selectedTx.channel} · {new Date(selected.createdAt).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}{selected.sample ? " · sample transaction" : ""}{selected.note ? ` · ${selected.note}` : ""}</p>
        <div className="mq-order-lines">
          {selected.items.map((item) => {
            const unitCost = typeof item.cost === "number" ? item.cost : null;
            return <div key={`${item.menuItemId}-${item.name}`}>
              <span>{item.name} <small>× {item.quantity} · {formatPeso(item.price)} each{unitCost !== null ? ` · cost ${formatPeso(unitCost)}` : ""}</small></span>
              <b>{formatPeso(item.price * item.quantity)}</b>
            </div>;
          })}
        </div>
        <div className="mq-order-totals">
          <div><span>Total</span><b>{formatPeso(selectedTx.total)}</b></div>
          <div><span>Estimated cost</span><span>{formatPeso(selectedTx.cost)}</span></div>
          <div><span>Gross profit</span><span>{formatPeso(selectedTx.profit)} · {selectedTx.total > 0 ? ((selectedTx.profit / selectedTx.total) * 100).toFixed(1) : "0.0"}%</span></div>
          {selected.refundedAmount ? <div><span>Refunded</span><span>{formatPeso(selected.refundedAmount)}</span></div> : null}
        </div>
        <div className="mq-payment-detail"><CircleDollarSign /><div><b>{selected.paymentMethod}</b><p>Payment status: <StatusBadge status={selected.paymentStatus} /></p>{selected.paymentReference && <small>Reference: {selected.paymentReference}</small>}{selected.paidAt && <small>Paid {relativeTime(selected.paidAt)}</small>}{selected.paymentNote && <small>Note: {selected.paymentNote}</small>}</div></div>

        {selected.orderStatus !== "cancelled" && selected.paymentStatus !== "paid" && selected.paymentStatus !== "refunded" && <form className="mq-verify-form" onSubmit={verify}>
          <h3>Manual payment verification</h3>
          <p>Recording a reference does not confirm payment. It sends the order for verification while keeping the payment pending, or you can confirm the payment was received.</p>
          <label>Transaction reference<input required value={reference} onChange={(event) => setReference(event.target.value)} placeholder="e.g. GCash transaction ID" /></label>
          <label>Note for the verification team<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add any useful context" /></label>
          <div className="mq-verify-actions">
            <button className="mq-secondary-button" disabled={busy}>{busy ? "Sending…" : "Send for verification"}<ShieldCheck /></button>
            <button type="button" className="mq-primary-button" disabled={busy} onClick={() => void markPaid()}><Check /> Mark as paid</button>
          </div>
        </form>}

        {selected.paymentStatus === "paid" && selected.orderStatus !== "cancelled" && <div className="mq-refund-row">
          <div><CheckCircle2 /><span><b>Payment received</b><small>{selected.paidAt ? relativeTime(selected.paidAt) : "Recorded as paid"}{selected.paymentReference ? ` · ${selected.paymentReference}` : ""}</small></span></div>
          <button type="button" className="mq-secondary-button mq-danger-button" disabled={busy} onClick={() => void refund()}><Trash2 /> Refund payment</button>
        </div>}

        <label className="mq-status-select">Order status
          <select value={selected.orderStatus} onChange={(event) => void changeStatus(selected.id, event.target.value)}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select>
        </label>
      </div>
    </Modal>}

    {chargeOpen && <ChargeModal onClose={() => setChargeOpen(false)} onSaved={(order) => { setChargeOpen(false); openOrder(order); }} />}
  </div>;
}

function ChargeModal({ onClose, onSaved }: { onClose: () => void; onSaved: (order: Order) => void }) {
  const { data, recordCharge } = useWorkspace();
  const business = data.business!;
  // The sample workspace sells stays and tours as well as its menu; every other business charges from its own menu.
  const sample = isSampleWorkspace(data);
  const presets: Array<{ id: string; name: string; category: string; price: number; cost?: number }> = sample ? sampleProducts : data.menu.filter((item) => item.price > 0);
  const presetCategories = sample ? sampleCategoryOrder : Array.from(new Set(presets.map((item) => item.category)));
  const methodNames = paymentChoices(business.paymentMethods.filter((method) => method.enabled), "Cash");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(methodNames[0]);
  const [category, setCategory] = useState("Other");
  const [paid, setPaid] = useState(true);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<ChargeLine[]>([emptyChargeLine()]);
  const [busy, setBusy] = useState(false);

  const patchLine = (key: string, patch: Partial<ChargeLine>) => setLines((current) => current.map((line) => line.key === key ? { ...line, ...patch } : line));
  const applyProduct = (key: string, productId: string) => {
    const product = presets.find((item) => item.id === productId);
    if (!product) { patchLine(key, { menuItemId: undefined, name: "", price: 0, cost: "", category: undefined }); return; }
    patchLine(key, { menuItemId: product.id, name: product.name, price: product.price, cost: product.cost ?? "", category: product.category });
    setCategory(product.category);
  };
  const total = lines.reduce((sum, line) => sum + (Number(line.price) || 0) * (Number(line.quantity) || 0), 0);
  const estimatedCost = lines.reduce((sum, line) => sum + (typeof line.cost === "number" ? line.cost : 0) * (Number(line.quantity) || 0), 0);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      const items: OrderItem[] = lines.map((line) => {
        const item: OrderItem = { menuItemId: line.menuItemId || `custom-${line.key}`, name: line.name.trim(), price: Number(line.price) || 0, quantity: Number(line.quantity) || 0 };
        if (line.cost !== "" && Number.isFinite(Number(line.cost))) item.cost = Number(line.cost);
        if (line.category) item.category = line.category;
        return item;
      });
      const order = await recordCharge({ customerName, customerPhone, items, paymentMethod, category, channel: "front-desk", paid, roomNumber, note });
      toast.success(`Charge ${order.reference} recorded`);
      onSaved(order);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to record charge");
    } finally {
      setBusy(false);
    }
  };

  return <Modal title="Record a front-desk charge" onClose={onClose} wide>
    <form className="mq-editor-form mq-charge-form" onSubmit={submit}>
      <p className="mq-form-note"><ReceiptText /> For walk-ins, tabs and extras. Charges count towards reports, payments and guest history.</p>
      <div className="mq-form-grid">
        <label>Guest name<input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="e.g. Maya Villanueva" /></label>
        <label>Phone or room contact<input required value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="+63… or Room 4" /></label>
        <label>Room number (optional)<input value={roomNumber} onChange={(event) => setRoomNumber(event.target.value)} placeholder="e.g. 4" /></label>
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{Array.from(new Set([...presetCategories, "Other"])).map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Payment method<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>{methodNames.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className="mq-checkbox-label"><input type="checkbox" checked={paid} onChange={(event) => setPaid(event.target.checked)} /> Payment received now</label>
      </div>
      <div className="mq-charge-lines">
        <div className="mq-charge-lines__head"><span>Charge lines</span><button type="button" className="mq-text-button" onClick={() => setLines((current) => [...current, emptyChargeLine()])}><Plus /> Add line</button></div>
        {lines.map((line, index) => <div className="mq-charge-line" key={line.key}>
          <label>Preset<select value={line.menuItemId || ""} onChange={(event) => applyProduct(line.key, event.target.value)} aria-label={`Preset item for line ${index + 1}`}><option value="">Custom line</option>{presetCategories.map((group) => <optgroup key={group} label={group}>{presets.filter((product) => product.category === group).map((product) => <option key={product.id} value={product.id}>{product.name} — {formatPeso(product.price)}</option>)}</optgroup>)}</select></label>
          <label>Description<input required value={line.name} onChange={(event) => patchLine(line.key, { name: event.target.value })} placeholder="Item or service" aria-label={`Description for line ${index + 1}`} /></label>
          <label>Qty<input type="number" min="1" max="100" step="1" required value={line.quantity} onChange={(event) => patchLine(line.key, { quantity: Number(event.target.value) })} aria-label={`Quantity for line ${index + 1}`} /></label>
          <label>Price (PHP)<input type="number" min="0" step="0.01" required value={line.price} onChange={(event) => patchLine(line.key, { price: Number(event.target.value) })} aria-label={`Price for line ${index + 1}`} /></label>
          <label>Unit cost<input type="number" min="0" step="0.01" value={line.cost} onChange={(event) => patchLine(line.key, { cost: event.target.value === "" ? "" : Number(event.target.value) })} placeholder="optional" aria-label={`Unit cost for line ${index + 1}`} /></label>
          <button type="button" className="mq-icon-button" aria-label={`Remove line ${index + 1}`} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((entry) => entry.key !== line.key))}><Trash2 /></button>
        </div>)}
        <div className="mq-charge-total"><span>Total <b>{formatPeso(total)}</b></span><small>Estimated cost {formatPeso(estimatedCost)} · profit {formatPeso(total - estimatedCost)}</small></div>
      </div>
      <label>Note<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note, e.g. settled at checkout" /></label>
      <div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={onClose}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save charge"}<Check /></button></div>
    </form>
  </Modal>;
}

export function BookingsManager() {
  const { data, updateBookingStatus } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const categories = ["All", ...Array.from(new Set(data.bookings.map((booking) => booking.category || "Other")))];
  const needle = search.trim().toLowerCase();
  const bookings = useMemo(() => data.bookings
    .filter((booking) => (filter === "all" || booking.status === filter) && (category === "All" || (booking.category || "Other") === category))
    .filter((booking) => !needle || `${booking.service} ${booking.guestName} ${booking.phone} ${booking.notes}`.toLowerCase().includes(needle))
    .sort((a, b) => a.requestedDate.localeCompare(b.requestedDate) || a.requestedTime.localeCompare(b.requestedTime)), [data.bookings, filter, category, needle]);
  const cards = [
    { label: "Requests", value: formatNumber(data.bookings.length), icon: CalendarDays, tone: "teal" as const, footer: `${bookings.length} in this view` },
    { label: "Awaiting reply", value: formatNumber(data.bookings.filter((booking) => booking.status === "pending").length), icon: Clock3, tone: "amber" as const, footer: "Pending requests" },
    { label: "Confirmed", value: formatNumber(data.bookings.filter((booking) => booking.status === "confirmed").length), icon: CheckCircle2, tone: "teal" as const, footer: "Ready for guests" },
    { label: "Guest places", value: formatNumber(data.bookings.filter((booking) => booking.status !== "cancelled").reduce((sum, booking) => sum + booking.guests, 0)), icon: Star, tone: "blue" as const, footer: `Across ${data.bookings.filter((booking) => booking.status !== "cancelled").length} active requests` },
  ];
  const exportBookings = () => exportCsv(`${data.business!.slug}-bookings-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Created", "Guest", "Phone", "Service", "Category", "Requested date", "Requested time", "Guests", "Status", "Notes"],
    ...bookings.map((booking) => [booking.createdAt, booking.guestName, booking.phone, booking.service, booking.category || "", booking.requestedDate, booking.requestedTime, booking.guests, booking.status, booking.notes]),
  ], "Bookings exported");
  return <div className="mq-manager">
    <SectionTitle title="Booking Requests" description="Review requests from your guest page, then confirm availability with your guests." action={<div className="mq-section-actions"><button className="mq-secondary-button" onClick={exportBookings}><ArrowDownToLine /> Export CSV</button><span className="mq-count-chip">{data.bookings.filter((booking) => booking.status === "pending").length} pending</span></div>} />
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-table-tools">
      <label className="mq-search-input"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search bookings, guests…" aria-label="Search bookings" /></label>
      <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter bookings by category">{categories.map((item) => <option key={item}>{item}</option>)}</select>
      <span>{bookings.length} bookings</span>
    </div>
    <div className="mq-filter-tabs" role="group" aria-label="Filter bookings">{["all", "pending", "confirmed", "completed", "cancelled"].map((status) => <button key={status} type="button" className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>{status}</button>)}</div>
    <div className="mq-booking-grid">{bookings.map((booking) => <article className="mq-booking-card" key={booking.id}>
      <div className="mq-booking-card__top"><span className="mq-booking-icon"><CalendarDays /></span><div><h3>{booking.service}</h3><p>{booking.guestName} · {booking.phone}</p></div><StatusBadge status={booking.status} /></div>
      <div className="mq-booking-card__details"><span><Clock3 />{booking.requestedDate} at {booking.requestedTime}</span><span><CalendarDays />{booking.guests} guests</span>{booking.category && <span><Store />{booking.category}</span>}</div>
      {booking.notes && <p className="mq-booking-note">“{booking.notes}”</p>}
      <div className="mq-booking-card__footer"><small>{relativeTime(booking.createdAt)}{booking.sample ? " · sample request" : ""}</small><select aria-label={`Status for ${booking.guestName} ${booking.service}`} value={booking.status} onChange={async (event) => { try { await updateBookingStatus(booking.id, event.target.value); toast.success("Booking request updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update request"); } }}>{["pending", "confirmed", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
    </article>)}</div>
    {!bookings.length && <EmptyState icon={<CalendarDays />} title={data.bookings.length ? "No bookings match this view" : "No booking requests"} copy={data.bookings.length ? "Try another status, category or search term." : "New requests from the guest hub will appear here."} />}
  </div>;
}

export function InquiriesManager() {
  const { data, updateFeedbackStatus } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const items = data.feedback.filter((item) => filter === "all" || item.status === filter);
  const averageRating = data.feedback.length ? data.feedback.reduce((sum, item) => sum + item.rating, 0) / data.feedback.length : 0;
  const cards = [
    { label: "All feedback", value: formatNumber(data.feedback.length), icon: MessageSquareText, tone: "teal" as const, footer: `${items.length} in this view` },
    { label: "Average rating", value: averageRating.toFixed(1), icon: Star, tone: "amber" as const, footer: "Out of 5 stars" },
    { label: "New responses", value: formatNumber(data.feedback.filter((item) => item.status === "new").length), icon: Edit3, tone: "blue" as const, footer: "Waiting to be read" },
    { label: "Resolved", value: formatNumber(data.feedback.filter((item) => item.status === "replied").length), icon: CheckCircle2, tone: "teal" as const, footer: "Marked as replied" },
  ];
  return <div className="mq-manager"><SectionTitle title="Customer Inquiries" description="Read private feedback and keep track of your responses." action={<span className="mq-count-chip">{data.feedback.filter((item) => item.status === "new").length} new</span>} /><div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="mq-filter-tabs">{["all", "new", "read", "replied"].map((status) => <button key={status} className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>{status}</button>)}</div><div className="mq-inquiry-list">{items.map((item) => <article className="mq-inquiry-card" key={item.id}><div className="mq-inquiry-card__head"><span className="mq-avatar-circle">{item.name.charAt(0)}</span><div><b>{item.name}</b><span>{relativeTime(item.createdAt)} · {item.isPrivate ? "Private feedback" : "Customer review"}{item.sample ? " · sample" : ""}</span></div><span className="mq-stars">{Array.from({ length: item.rating }, (_, index) => <Star key={index} />)}</span><StatusBadge status={item.status} /></div><p>{item.message}</p><div className="mq-inquiry-card__actions"><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "read")}>Mark read</button><button className="mq-secondary-button" onClick={() => void updateFeedbackStatus(item.id, "replied")}>Mark replied</button></div></article>)}</div>{!items.length && <EmptyState icon={<MessageSquareText />} title="No inquiries here" copy="Private guest feedback will appear here." />}</div>;
}
