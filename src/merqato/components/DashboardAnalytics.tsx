import { useMemo, useState } from "react";
import { ArrowDownToLine, Boxes, CalendarRange, PackageCheck, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import type { WorkspaceData } from "../types";
import {
  type AnalyticsWindow, type MixItem, type ProductRanking, CHART_COLORS, buildActivitySeries, buildRevenueSeries,
  formatDelta, getCategoryPerformance, getChannelMix, getChannelOrderMix, getGuestInsights, getHourlyPattern, getInventoryInsights,
  getMonthlyTrend, getPaymentMix, getProductInsights, getRoomInsights, getWeekdayPattern, profitUnknown, rankProducts, toCsv, toTransaction,
  type ComparedSummary,
} from "../dashboardData";
import { useWorkspace } from "../WorkspaceContext";
import { compactPeso, downloadFile, formatNumber, formatPeso, relativeTime, withDemo } from "../utils";
import { ActivityChart, ColumnChart, DataTable, DonutChart, RevenueChart } from "./DashboardVisuals";

export const RANGE_OPTIONS = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

export function RangeTabs({ days, onChange, label = "Reporting period" }: { days: number; onChange: (days: number) => void; label?: string }) {
  return <div className="mq-range-tabs" role="group" aria-label={label}>
    {RANGE_OPTIONS.map((option) => <button key={option.days} type="button" className={days === option.days ? "is-active" : ""} aria-pressed={days === option.days} onClick={() => onChange(option.days)}>{option.label}</button>)}
  </div>;
}

export function exportCsv(filename: string, rows: Array<Array<string | number | null | undefined>>, label = "CSV exported") {
  downloadFile(toCsv(rows), filename, "text/csv");
  toast.success(label);
}

export function deltaTone(delta: number | null): "up" | "down" | "flat" {
  if (delta === null || !Number.isFinite(delta) || Math.abs(delta) < 0.05) return "flat";
  return delta > 0 ? "up" : "down";
}

export function revenueMix(data: WorkspaceData, window: AnalyticsWindow): MixItem[] {
  return getCategoryPerformance(data, window).map((entry) => ({ label: entry.label, value: entry.revenue, color: entry.color }));
}

/** The gross profit card. Without a single cost there is nothing to show yet: revenue is not profit. */
export function grossProfitCard({ current, delta }: ComparedSummary) {
  if (profitUnknown(current)) return { value: "—", footer: "Enter what your items cost" };
  return {
    value: formatPeso(Math.round(current.profit)), delta: formatDelta(delta.profit), deltaTone: deltaTone(delta.profit),
    footer: current.uncosted > 0 ? `${formatPeso(Math.round(current.uncosted))} of sales left out: no cost yet` : `${formatPeso(Math.round(current.cost))} cost of what you sold`,
  };
}

/** Under a chart or table with sales nobody entered a cost for. */
export function CostHint() {
  const { mode } = useWorkspace();
  return <p className="mq-cost-hint">Gross profit leaves out sales with no cost. <Link to={withDemo("/dashboard/menu", mode === "demo")}>Enter what your items cost</Link></p>;
}

function ProfitCell({ sales }: { sales: { revenue: number; uncosted: number; profit: number; margin: number } }) {
  if (profitUnknown(sales)) return <span className="mq-profit-cell"><b>—</b><small>no cost entered</small></span>;
  return <span className="mq-profit-cell"><b>{formatPeso(sales.profit)}</b><small>{sales.margin.toFixed(1)}% margin</small></span>;
}

/** "₱240 profit", or why there is none, for the small print under an order's total. */
export function profitNote(order: { total: number; uncosted: number; profit: number }) {
  return profitUnknown({ revenue: order.total, uncosted: order.uncosted }) ? "no cost entered" : `${formatPeso(Math.round(order.profit))} profit`;
}

/** Revenue and profit panel used on Reports. */
export function RevenuePanel({ data, window, now }: { data: WorkspaceData; window: AnalyticsWindow; now: Date }) {
  const series = useMemo(() => buildRevenueSeries(data, window.days, now), [data, window.days, now]);
  const best = [...series].sort((a, b) => b.revenue - a.revenue)[0];
  return <section className="mq-panel mq-modern-panel">
    <header><div><p className="mq-eyebrow">SALES</p><h2>Revenue &amp; gross profit</h2><p>What you sold, and what was left after the cost of it.{best && best.revenue > 0 ? ` Best day: ${best.label}, ${formatPeso(best.revenue)}.` : ""}</p></div><button type="button" className="mq-mini-export" onClick={() => exportCsv(`${data.business!.slug}-revenue-${window.days}d.csv`, [["Date", "Revenue", "Cost", "No cost entered", "Gross profit", "Orders", "Room nights"], ...series.map((point) => [point.key, point.revenue, point.cost, point.uncosted, point.profit, point.orders, point.roomNights])])}><ArrowDownToLine /> CSV</button></header>
    <RevenueChart key={window.days} series={series} />
    {series.some((point) => point.uncosted > 0) && <CostHint />}
  </section>;
}

/** Revenue category table. */
export function CategoryPanel({ data, window }: { data: WorkspaceData; window: AnalyticsWindow }) {
  const categories = useMemo(() => getCategoryPerformance(data, window), [data, window]);
  const exportPanel = () => exportCsv(`${data.business!.slug}-categories-${window.days}d.csv`, [["Category", "Orders", "Revenue", "Cost", "Gross profit", "Margin %", "Share %"], ...categories.map((entry) => [entry.label, entry.orders, entry.revenue, entry.cost, entry.profit, Math.round(entry.margin * 10) / 10, Math.round(entry.share * 10) / 10])]);
  return <section className="mq-panel mq-modern-panel">
    <header><div><p className="mq-eyebrow">MIX</p><h2>Revenue by category</h2><p>What guests spent on in this period.</p></div><button type="button" className="mq-mini-export" onClick={exportPanel}><ArrowDownToLine /> CSV</button></header>
    <DataTable columns={[
      { key: "category", header: "Category", render: (entry) => <span className="mq-cat-label"><i style={{ background: entry.color }} /><b>{entry.label}</b></span> },
      { key: "orders", header: "Orders", render: (entry) => formatNumber(entry.orders) },
      { key: "revenue", header: "Revenue", render: (entry) => <b>{formatPeso(entry.revenue)}</b> },
      { key: "profit", header: "Gross profit", render: (entry) => <ProfitCell sales={entry} /> },
      { key: "share", header: "Share", render: (entry) => <span className="mq-share-cell"><span><i style={{ width: `${Math.min(100, entry.share)}%`, background: entry.color }} /></span><small>{entry.share.toFixed(1)}%</small></span> },
    ]} rows={categories} getRowKey={(entry) => entry.label} empty={<div className="mq-modern-empty"><Boxes /><p>No sales in this period</p><span>Recorded orders will be grouped by category here.</span></div>} />
  </section>;
}

/** Product-level sales, cost and margin. */
export function ProductPanel({ data, window }: { data: WorkspaceData; window: AnalyticsWindow }) {
  const [ranking, setRanking] = useState<ProductRanking>("top");
  const insights = useMemo(() => getProductInsights(data, window), [data, window]);
  const rows = useMemo(() => rankProducts(insights, ranking), [insights, ranking]);
  const all = insights.products;
  const exportPanel = () => exportCsv(`${data.business!.slug}-items-${ranking}-${window.days}d.csv`, [["Item", "Category", "Qty", "Orders", "Revenue", "Cost", "Gross profit", "Margin %"], ...rows.map((product) => [product.name, product.category, product.quantity, product.orders, product.revenue, product.cost, product.profit, Math.round(product.margin * 10) / 10])]);
  return <section className="mq-panel mq-modern-panel">
    <header><div><p className="mq-eyebrow">ITEMS</p><h2>Item performance</h2><p>Quantity, revenue, estimated cost, gross profit and margin per chargeable item.</p></div><div className="mq-panel-actions"><select aria-label="Item ranking" value={ranking} onChange={(event) => setRanking(event.target.value as ProductRanking)}><option value="top">Top sellers</option><option value="bottom">Lowest revenue</option><option value="most-profitable">Most profitable</option><option value="least-profitable">Least profitable</option></select><button type="button" className="mq-mini-export" onClick={exportPanel}><ArrowDownToLine /> CSV</button></div></header>
    <DataTable columns={[
      { key: "item", header: "Item", render: (product) => <span className="mq-modern-table__stack"><b>{product.name}</b><small>{product.category} · {formatNumber(product.orders)} orders</small></span> },
      { key: "qty", header: "Qty", render: (product) => formatNumber(product.quantity) },
      { key: "revenue", header: "Revenue", render: (product) => <b>{formatPeso(product.revenue)}</b> },
      { key: "cost", header: "Cost", render: (product) => profitUnknown(product) ? "—" : formatPeso(product.cost) },
      { key: "profit", header: "Gross profit", render: (product) => <ProfitCell sales={product} /> },
    ]} rows={rows.length ? rows : all.slice(0, 8)} getRowKey={(product) => product.key} empty={<div className="mq-modern-empty"><TrendingDown /><p>No item sales yet</p><span>Items appear once an order includes them.</span></div>} />
  </section>;
}

/** Room occupancy, ADR and RevPAR table. */
export function RoomPanel({ data, window, now, compact = false }: { data: WorkspaceData; window: AnalyticsWindow; now: Date; compact?: boolean }) {
  const insights = useMemo(() => getRoomInsights(data, window, now), [data, window, now]);
  if (!insights.rooms.length) {
    return <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">ROOMS</p><h2>Rooms &amp; stays</h2><p>Occupancy and nightly revenue will appear once room types are added.</p></div></header><div className="mq-modern-empty"><CalendarRange /><p>No room types yet</p><span>Add room types and nightly rates in Rooms &amp; Rates to track stays.</span></div></section>;
  }
  const exportPanel = () => exportCsv(`${data.business!.slug}-rooms-${window.days}d.csv`, [["Room type", "Units", "Nightly rate", "Nightly cost", "Nights sold", "Occupancy %", "ADR", "RevPAR", "Room revenue", "Occupied tonight"], ...insights.rooms.map((room) => [room.name, room.units, room.nightlyRate, room.nightlyCost, room.nightsSold, Math.round(room.occupancy * 10) / 10, Math.round(room.adr), Math.round(room.revPar), room.stayRevenue, room.occupiedTonight])]);
  return <section className="mq-panel mq-modern-panel">
    <header><div><p className="mq-eyebrow">ROOMS</p><h2>Rooms &amp; stays</h2><p>{insights.windowDays}-day occupancy and tonight&rsquo;s house count.</p></div><button type="button" className="mq-mini-export" onClick={exportPanel}><ArrowDownToLine /> CSV</button></header>
    <div className="mq-room-summary">
      <div><small>Occupancy tonight</small><b>{insights.occupiedTonight}/{insights.totalUnits}</b><span>{insights.occupancyTonight.toFixed(0)}% of rooms</span></div>
      <div><small>Period occupancy</small><b>{insights.occupancy.toFixed(1)}%</b><span>{formatNumber(insights.nightsSold)} room nights</span></div>
      <div><small>ADR</small><b>{formatPeso(Math.round(insights.adr))}</b><span>Average daily rate</span></div>
      <div><small>RevPAR</small><b>{formatPeso(Math.round(insights.revPar))}</b><span>Per available room</span></div>
      <div><small>Room revenue</small><b>{formatPeso(insights.revenue)}</b><span>{profitUnknown(insights) ? "No nightly cost entered" : `${formatPeso(insights.profit)} gross profit`}</span></div>
    </div>
    {!compact && <DataTable columns={[
      { key: "room", header: "Room type", render: (room) => <span className="mq-modern-table__stack"><b>{room.name}</b><small>{room.units} {room.units === 1 ? "unit" : "units"} · {room.nightlyRate > 0 ? `${formatPeso(room.nightlyRate)}/night` : "rate not set"}</small></span> },
      { key: "sold", header: "Nights sold", render: (room) => formatNumber(room.nightsSold) },
      { key: "occupancy", header: "Occupancy", render: (room) => <span className="mq-share-cell"><span><i style={{ width: `${Math.min(100, room.occupancy)}%`, background: CHART_COLORS.teal }} /></span><small>{room.occupancy.toFixed(1)}%</small></span> },
      { key: "adr", header: "ADR", render: (room) => formatPeso(Math.round(room.adr)) },
      { key: "revpar", header: "RevPAR", render: (room) => formatPeso(Math.round(room.revPar)) },
      { key: "revenue", header: "Room revenue", render: (room) => <b>{formatPeso(room.stayRevenue)}</b> },
      { key: "tonight", header: "Tonight", render: (room) => <span className="mq-tonight-cell">{room.occupiedTonight}/{room.units} occupied</span> },
    ]} rows={insights.rooms} getRowKey={(room) => room.id} empty={<div className="mq-modern-empty"><CalendarRange /><p>No rooms yet</p></div>} />}
  </section>;
}

/** Guest analytics grouped by phone number. */
export function GuestPanel({ data, window }: { data: WorkspaceData; window: AnalyticsWindow }) {
  const insights = useMemo(() => getGuestInsights(data, window), [data, window]);
  const exportPanel = () => exportCsv(`${data.business!.slug}-guests-${window.days}d.csv`, [["Guest", "Phone", "Orders in period", "Period spend", "Average order", "First order (all time)", "Returning guest"], ...insights.topGuests.map((guest) => [guest.name, guest.phone, guest.orders, guest.spend, guest.averageOrder, guest.firstOrderAt, guest.returning ? "yes" : "no"])]);
  return <section className="mq-panel mq-modern-panel">
    <header><div><p className="mq-eyebrow">GUESTS</p><h2>Guest insights</h2><p>Guests are grouped by phone number across non-cancelled orders.</p></div><button type="button" className="mq-mini-export" onClick={exportPanel}><ArrowDownToLine /> CSV</button></header>
    <div className="mq-guest-summary">
      <div><span><Users /></span><small>Unique guests</small><b>{formatNumber(insights.uniqueGuests)}</b></div>
      <div><span><TrendingUp /></span><small>Returning guests</small><b>{formatNumber(insights.returningGuests)}</b></div>
      <div><span><TrendingDown /></span><small>First-time guests</small><b>{formatNumber(insights.newGuests)}</b></div>
      <div><span><PackageCheck /></span><small>Repeat rate</small><b>{insights.repeatRate.toFixed(1)}%</b></div>
    </div>
    <DataTable columns={[
      { key: "guest", header: "Guest", render: (guest) => <span className="mq-modern-table__stack"><b>{guest.name}</b><small>{guest.phone}</small></span> },
      { key: "orders", header: "Orders", render: (guest) => formatNumber(guest.orders) },
      { key: "spend", header: "Spend", render: (guest) => <b>{formatPeso(guest.spend)}</b> },
      { key: "average", header: "Avg order", render: (guest) => formatPeso(Math.round(guest.averageOrder)) },
      { key: "last", header: "Last order", render: (guest) => <time>{relativeTime(guest.lastOrderAt)}</time> },
      { key: "type", header: "Type", render: (guest) => <span className={`mq-guest-tag${guest.returning ? " is-returning" : ""}`}>{guest.returning ? "Returning" : "First visit"}</span> },
    ]} rows={insights.topGuests} getRowKey={(guest) => guest.key} empty={<div className="mq-modern-empty"><Users /><p>No guests in this period</p><span>Guest analytics appear after the first recorded order.</span></div>} />
  </section>;
}

/** Hourly, weekday and monthly order patterns in business time. */
export function PatternPanel({ data, window, now }: { data: WorkspaceData; window: AnalyticsWindow; now: Date }) {
  const hourly = useMemo(() => getHourlyPattern(data, window), [data, window]);
  const weekday = useMemo(() => getWeekdayPattern(data, window), [data, window]);
  const monthly = useMemo(() => getMonthlyTrend(data, 6, now), [data, now]);
  const peakHour = [...hourly].sort((a, b) => b.orders - a.orders)[0];
  const bestDay = [...weekday].sort((a, b) => b.revenue - a.revenue)[0];
  return <section className="mq-panel mq-modern-panel mq-pattern-panel">
    <header><div><p className="mq-eyebrow">TIMING</p><h2>When guests order</h2><p>Order counts and revenue grouped in Palawan business time (UTC+8).{peakHour && peakHour.orders > 0 ? ` Busiest hour: ${peakHour.label}.` : ""}{bestDay && bestDay.revenue > 0 ? ` Strongest day: ${bestDay.label}.` : ""}</p></div></header>
    <div className="mq-pattern-grid">
      <div><h3>Orders by hour</h3><ColumnChart items={hourly.map((point) => ({ label: point.label, value: point.orders, color: CHART_COLORS.lagoon }))} ariaLabel="Orders by hour of day" labelEvery={3} /></div>
      <div><h3>Revenue by weekday</h3><ColumnChart items={weekday.map((point) => ({ label: point.label, value: point.revenue, color: CHART_COLORS.teal }))} ariaLabel="Revenue by weekday" formatValue={compactPeso} /></div>
      <div><h3>Last 6 months</h3><ColumnChart items={monthly.map((point) => ({ label: point.label, value: point.revenue, color: CHART_COLORS.gold }))} ariaLabel="Monthly revenue for the last six months" formatValue={compactPeso} /></div>
    </div>
  </section>;
}

/** Payment-method and order-channel mix for a window. */
export function ChannelPanel({ data, window }: { data: WorkspaceData; window: AnalyticsWindow }) {
  const payments = useMemo(() => getPaymentMix(data, window), [data, window]);
  const channels = useMemo(() => getChannelOrderMix(data, window), [data, window]);
  return <div className="mq-modern-report-grid">
    <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">PAYMENTS</p><h2>Revenue by payment method</h2><p>How guests paid in this period.</p></div></header><DonutChart items={payments} label="Revenue" valueFormatter={compactPeso} /></section>
    <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">CHANNELS</p><h2>Orders by channel</h2><p>Where the order was placed — QR, NFC or the front desk. Cancelled orders are left out.</p></div></header><DonutChart items={channels} label="Orders" /></section>
  </div>;
}

/** Stock value, low stock and restock suggestions. */
export function InventoryPanel({ data, compact = false }: { data: WorkspaceData; compact?: boolean }) {
  const insights = useMemo(() => getInventoryInsights(data), [data]);
  if (!insights.items.length) {
    return <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">STOCK</p><h2>Stock watch</h2><p>Track the supplies you need to keep on hand.</p></div></header><div className="mq-modern-empty"><Boxes /><p>No stock items yet</p><span>Add stock items in the Stock section to see low-stock alerts here.</span></div></section>;
  }
  if (compact) {
    return <section className="mq-panel mq-modern-panel mq-stock-watch">
      <header><div><p className="mq-eyebrow">STOCK</p><h2>Stock watch</h2><p>{formatPeso(insights.stockValue)} on hand · {insights.outOfStock.length} out, {insights.lowStock.length} low.</p></div></header>
      {insights.suggestions.length ? <div className="mq-stock-alert-list">{insights.suggestions.slice(0, 5).map(({ item, reason, suggestedQty }) => <div key={item.id}><span className={`mq-stock-pill${reason === "out" ? " is-out" : " is-low"}`}>{reason === "out" ? "Out" : "Low"}</span><span><b>{item.name}</b><small>{item.quantity} {item.unit} on hand · reorder at {item.reorderLevel}</small></span><strong>+{suggestedQty}</strong></div>)}</div> : <p className="mq-muted-copy">Every stock item is above its reorder level.</p>}
    </section>;
  }
  const exportPanel = () => exportCsv(`${data.business!.slug}-inventory.csv`, [["Item", "Category", "Unit", "Quantity", "Reorder level", "Unit cost", "Stock value", "Status"], ...insights.items.map((item) => [item.name, item.category, item.unit, item.quantity, item.reorderLevel, item.unitCost, item.quantity * item.unitCost, item.quantity <= 0 ? "out" : item.quantity <= item.reorderLevel ? "low" : "healthy"])]);
  const restockValue = insights.suggestions.reduce((sum, suggestion) => sum + suggestion.estimatedCost, 0);
  return <section className="mq-panel mq-modern-panel">
    <header><div><p className="mq-eyebrow">STOCK</p><h2>Inventory &amp; restocking</h2><p>{formatPeso(insights.stockValue)} on hand · {insights.suggestions.length} items need restocking (est. {formatPeso(restockValue)}).</p></div><div className="mq-panel-actions"><span className="mq-stock-counts"><i className="is-out">{insights.outOfStock.length} out</i><i className="is-low">{insights.lowStock.length} low</i></span><button type="button" className="mq-mini-export" onClick={exportPanel}><ArrowDownToLine /> CSV</button></div></header>
    <div className="mq-inventory-grid">
      <div>
        <h3>Stock on hand</h3>
        <DataTable columns={[
          { key: "item", header: "Item", render: (item) => <span className="mq-modern-table__stack"><b>{item.name}</b><small>{item.category}</small></span> },
          { key: "qty", header: "On hand", render: (item) => <span className="mq-modern-table__stack"><b>{formatNumber(item.quantity)} {item.unit}</b><small>reorder at {item.reorderLevel}</small></span> },
          { key: "value", header: "Value", render: (item) => formatPeso(item.quantity * item.unitCost) },
          { key: "status", header: "Status", render: (item) => <span className={`mq-stock-pill${item.quantity <= 0 ? " is-out" : item.quantity <= item.reorderLevel ? " is-low" : " is-ok"}`}>{item.quantity <= 0 ? "Out" : item.quantity <= item.reorderLevel ? "Low" : "Healthy"}</span> },
        ]} rows={insights.items} getRowKey={(item) => item.id} empty={<div className="mq-modern-empty"><Boxes /><p>No stock items</p></div>} />
      </div>
      <div>
        <h3>Restock suggestions</h3>
        {insights.suggestions.length ? <div className="mq-restock-list">{insights.suggestions.map(({ item, reason, suggestedQty, estimatedCost }) => <div key={item.id}><span className={`mq-stock-pill${reason === "out" ? " is-out" : " is-low"}`}>{reason === "out" ? "Out" : "Low"}</span><span><b>{item.name}</b><small>Order {suggestedQty} {item.unit}</small></span><strong>{formatPeso(estimatedCost)}</strong></div>)}</div> : <p className="mq-muted-copy">No restock needed right now.</p>}
      </div>
    </div>
  </section>;
}

/** Small activity log for recent orders in a window. */
export function RecentOrdersTable({ data, window, limit = 8 }: { data: WorkspaceData; window: AnalyticsWindow; limit?: number }) {
  const rows = useMemo(() => data.orders
    .filter((order) => {
      const time = new Date(order.createdAt).getTime();
      return time >= window.startMs && time < window.endMs;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map(toTransaction), [data.orders, window, limit]);
  return <DataTable columns={[
    { key: "order", header: "Order", render: (order) => <span className="mq-modern-table__stack"><b>{order.reference}</b><small>{order.customerName}</small></span> },
    { key: "category", header: "Category", render: (order) => <span className="mq-modern-table__stack"><b>{order.category}</b><small>{order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ").slice(0, 46)}{order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ").length > 46 ? "…" : ""}</small></span> },
    { key: "total", header: "Total", render: (order) => <span className="mq-profit-cell"><b>{formatPeso(order.total)}</b><small>{profitNote(order)}</small></span> },
    { key: "payment", header: "Payment", render: (order) => <span className="mq-modern-table__stack"><b>{order.paymentMethod}</b><small>{order.paymentStatus.replace(/_/g, " ")}</small></span> },
    { key: "when", header: "When", render: (order) => <time>{relativeTime(order.createdAt)}</time> },
  ]} rows={rows} getRowKey={(order) => order.id} empty={<div className="mq-modern-empty"><TrendingUp /><p>No orders in this period</p><span>Try a longer date range or record a front-desk charge.</span></div>} />;
}

/** Discovery trend: scans versus orders, plus QR/NFC mix. */
export function ActivityPanel({ data, window, now }: { data: WorkspaceData; window: AnalyticsWindow; now: Date }) {
  const series = useMemo(() => buildActivitySeries(data, window.days, now), [data, window.days, now]);
  const channelMix = useMemo(() => getChannelMix(data, window), [data, window]);
  return <div className="mq-modern-report-grid">
    <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">DISCOVERY</p><h2>Scans &amp; orders</h2><p>Scans and orders for the last {window.days} days.</p></div></header><ActivityChart series={series} /></section>
    <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">ARRIVALS</p><h2>How guests arrive</h2><p>QR codes versus NFC taps in this period.</p></div></header><DonutChart items={channelMix} label="Scans" /></section>
  </div>;
}
