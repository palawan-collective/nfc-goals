import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight, ArrowUpRight, BarChart3, BedDouble, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleDollarSign, ClipboardList, Copy, ExternalLink, Menu as MenuIcon, Package,
  MessageSquareText, QrCode, ShoppingBag, Sparkles, Star, Store, Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { BusinessMark, PalmMark } from "./Brand";
import { ActivityChart, DataTable, DonutChart, MetricCard, ProgressList } from "./DashboardVisuals";
import { buildActivitySeries, getChannelMix, getOrderStatusMix, getReportMetrics, getRevenueMix } from "../dashboardData";
import { demoRooms, demoStockItems } from "../demo";
import { isPaymentMethodVisible } from "../payments";
import { copyText, formatNumber, formatPeso, permanentGuestUrl, relativeTime, withDemo } from "../utils";

export function DashboardOverview() {
  const { data, mode } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const link = (path: string) => withDemo(path, demo);
  const [range, setRange] = useState("30");
  const days = Number(range) || 30;
  const series = useMemo(() => buildActivitySeries(data, days, demo), [data, days, demo]);
  const recent = useMemo(() => [
    ...data.orders.map((order) => ({ id: order.id, icon: ShoppingBag, title: `Order ${order.reference} · ${order.customerName}`, note: `${formatPeso(order.total)} · ${order.paymentMethod} · ${order.paymentStatus.replace(/_/g, " ")}`, time: order.createdAt, color: "violet" })),
    ...data.bookings.map((booking) => ({ id: booking.id, icon: CalendarDays, title: `Booking request · ${booking.service}`, note: booking.status, time: booking.createdAt, color: "amber" })),
    ...data.feedback.map((item) => ({ id: item.id, icon: Star, title: "New customer feedback", note: `${item.rating} stars · ${item.isPrivate ? "Private" : "Public"}`, time: item.createdAt, color: "teal" })),
    ...data.scans.slice(0, 4).map((scan) => ({ id: scan.id, icon: QrCode, title: scan.source === "nfc" ? "NFC tap received" : "QR scan received", note: scan.tagKey || "Digital hub", time: scan.createdAt, color: "blue" })),
  ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 6), [data.orders, data.bookings, data.feedback, data.scans]);
  const promotion = data.promotions.find((item) => item.active);
  const health = [
    { label: "Guest page published", done: business.published, to: "/dashboard/settings" },
    { label: "Menu or catalogue added", done: data.menu.length > 0, to: "/dashboard/menu" },
    { label: "Payment options configured", done: business.paymentMethods.some(isPaymentMethodVisible), to: "/dashboard/payments" },
    { label: "QR / NFC destination created", done: data.tags.length > 0, to: "/dashboard/tags" },
  ];
  const metrics = getReportMetrics(data);
  const avgOrder = data.orders.length ? metrics.orderValue / data.orders.length : 0;
  const cards = [
    { label: "Revenue", value: formatPeso(metrics.orderValue), icon: CircleDollarSign, tone: "violet" as const, delta: demo ? "+25%" : "Live", footer: `${formatNumber(metrics.orders)} orders · avg ${formatPeso(avgOrder)}`, trend: series.map((point) => point.orders), color: "#6c5ce7" },
    { label: "Collected", value: formatPeso(metrics.paidValue), icon: CheckCircle2, tone: "teal" as const, delta: demo ? "+32%" : "Live", footer: `${formatPeso(Math.max(0, metrics.orderValue - metrics.paidValue))} outstanding · ${metrics.pendingPayments} to verify`, trend: series.map((point) => point.orders), color: "#20b8a6" },
    { label: "Orders", value: formatNumber(metrics.orders), icon: ShoppingBag, tone: "blue" as const, delta: demo ? "+13%" : "Live", footer: `${formatNumber(metrics.scans)} scans · ${metrics.scanToOrder.toFixed(1)}% scan-to-order`, trend: series.map((point) => point.orders), color: "#3b82f6" },
    { label: "Bookings", value: formatNumber(metrics.bookings), icon: CalendarDays, tone: "amber" as const, delta: demo ? "+32%" : "Live", footer: "Guest service requests", trend: series.map((point) => point.bookings), color: "#f4b942" },
  ];
  const channelMix = getChannelMix(data, demo);
  const statusMix = getOrderStatusMix(data);
  const revenueMix = getRevenueMix(data);
  const rooms = data.rooms ?? (demo ? demoRooms : []);
  const stock = data.stock ?? (demo ? demoStockItems : []);
  const roomsOccupied = rooms.reduce((sum, room) => sum + room.unitsOccupied, 0);
  const roomsTotal = rooms.reduce((sum, room) => sum + room.unitsTotal, 0);
  const stockWatch = stock.filter((item) => item.onHand <= item.reorderAt).slice(0, 4);
  const stockValue = stock.reduce((sum, item) => sum + item.onHand * (item.unitCost || 0), 0);
  const upcoming = [...data.bookings]
    .filter((booking) => booking.status === "pending" || booking.status === "confirmed")
    .sort((a, b) => `${a.requestedDate} ${a.requestedTime}`.localeCompare(`${b.requestedDate} ${b.requestedTime}`))
    .slice(0, 4);
  const newFeedback = data.feedback.filter((item) => item.status === "new").length;
  const quickActions = [
    { label: "Record charge", icon: ClipboardList, to: "/dashboard/orders" }, { label: "Manage orders", icon: ShoppingBag, to: "/dashboard/orders" }, { label: "Manage bookings", icon: CalendarDays, to: "/dashboard/bookings" },
    { label: "Rooms & rates", icon: BedDouble, to: "/dashboard/rooms" }, { label: "Stock levels", icon: Package, to: "/dashboard/inventory" }, { label: "Payments", icon: CircleDollarSign, to: "/dashboard/payments" },
    { label: "Guest Wi-Fi", icon: Wifi, to: "/dashboard/wifi" }, { label: "Promotions", icon: Sparkles, to: "/dashboard/promotions" }, { label: "Reports", icon: BarChart3, to: "/dashboard/reports" },
  ];

  return <div className="mq-overview mq-modern-overview">
    <div className="mq-modern-overview__intro"><div><p className="mq-eyebrow">COMMAND CENTER</p><h2>Your business, at a glance.</h2><p>Revenue, stays, stock and guest activity — every figure is calculated from the same workspace records and updates as you work.</p><small className="mq-modern-overview__scope">{demo ? "Sample workspace · " : ""}{days} days · Palawan time (UTC+8){demo ? " · transactions, costs, rooms and stock are sample data" : ""}</small></div><span className={demo ? "mq-modern-sample" : "mq-modern-live"}><i />{demo ? "Sample workspace" : "Live workspace"}</span></div>
    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>
    <div className="mq-modern-overview__grid">
      <section className="mq-panel mq-modern-panel mq-modern-activity"><header><div><p className="mq-eyebrow">PERFORMANCE</p><h2>Guest activity</h2><p>Scans and orders over the selected period · {metrics.scanToOrder.toFixed(1)}% scan-to-order.</p></div><select value={range} onChange={(event) => setRange(event.target.value)} aria-label="Activity date range"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></header><ActivityChart series={series} demo={demo} /></section>
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">MIX</p><h2>Revenue by category</h2><p>What guests spent on in this period.</p></div><Link to={link("/dashboard/reports")}>Breakdown <ChevronRight /></Link></header>{revenueMix.length ? <ProgressList items={revenueMix.map((item) => ({ ...item, label: `${item.label} · ${formatPeso(item.value)}` }))} /> : <div className="mq-modern-empty"><CircleDollarSign /><p>No revenue yet</p><span>Category totals will appear after the first orders.</span></div>}</section>
    </div>
    <div className="mq-modern-overview__grid">
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">DISCOVERY</p><h2>Channel mix</h2><p>How guests found your digital hub.</p></div></header><DonutChart items={channelMix} label="Scans" /></section>
      {rooms.length > 0 && <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">ROOMS</p><h2>Rooms tonight</h2><p>{roomsOccupied} of {roomsTotal} rooms occupied · {roomsTotal ? Math.round((roomsOccupied / roomsTotal) * 100) : 0}%</p></div><Link to={link("/dashboard/rooms")}>Rooms &amp; rates <ChevronRight /></Link></header><div className="mq-room-list">{rooms.map((room) => <div className="mq-room-row" key={room.name}><div className="mq-room-row__main"><b>{room.name}</b><small>{room.unitsOccupied}/{room.unitsTotal} tonight{room.periodOccupancy !== undefined ? ` · ${room.periodOccupancy}% period` : ""}</small></div><div className="mq-room-bar" role="img" aria-label={`${room.name} ${room.unitsOccupied} of ${room.unitsTotal} occupied`}><span style={{ width: `${room.unitsTotal ? (room.unitsOccupied / room.unitsTotal) * 100 : 0}%` }} /></div></div>)}</div></section>}
    </div>
    {(stockWatch.length > 0 || upcoming.length > 0) && (
      <div className="mq-modern-overview__grid">
        {stockWatch.length > 0 && <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">STOCK</p><h2>Stock watch</h2><p>{formatPeso(stockValue)} sample stock value · {stock.filter((item) => item.onHand <= 0).length} out, {stock.filter((item) => item.onHand > 0 && item.onHand <= item.reorderAt).length} low.</p></div><Link to={link("/dashboard/inventory")}>Stock levels <ChevronRight /></Link></header><div className="mq-stock-list">{stockWatch.map((item) => <div className="mq-stock-row" key={item.name}><span className={`mq-stock-pill is-${item.onHand <= 0 ? "out" : "low"}`}>{item.onHand <= 0 ? "Out" : "Low"}</span><div className="mq-stock-row__main"><b>{item.name}</b><small>{item.onHand} {item.unit} on hand · reorder at {item.reorderAt}</small></div></div>)}</div></section>}
        {upcoming.length > 0 && <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">BOOKINGS</p><h2>Upcoming requests</h2><p>Next guest services on the books.</p></div><Link to={link("/dashboard/bookings")}>All bookings <ChevronRight /></Link></header><div className="mq-upcoming-list">{upcoming.map((booking) => { const [y, m, d] = (booking.requestedDate || "").split("-").map(Number); const month = m ? new Date(y, m - 1, 1).toLocaleDateString("en-PH", { month: "short" }) : ""; return <div className="mq-upcoming-row" key={booking.id}><span className="mq-upcoming-date"><b>{d || "—"}</b><small>{month}</small></span><div><b>{booking.service}</b><small>{booking.guestName} · {booking.requestedTime || ""} · {booking.guests} guests</small></div></div>; })}</div></section>}
      </div>
    )}
    <div className="mq-modern-overview__grid mq-modern-overview__grid--bottom">
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">LATEST</p><h2>Recent activity</h2><p>The latest signals from your guests.</p></div><Link to={link("/dashboard/reports")}>View reports <ChevronRight /></Link></header><DataTable columns={[
        { key: "activity", header: "Activity", render: (row) => <div className="mq-modern-table__identity"><span className={`mq-modern-table__icon is-${row.color}`}><row.icon /></span><div><b>{row.title}</b><small>{row.note}</small></div></div> },
        { key: "when", header: "When", render: (row) => <time>{relativeTime(row.time)}</time> },
      ]} rows={recent.slice(0, 5)} getRowKey={(row) => row.id} empty={<div className="mq-modern-empty"><BarChart3 /><p>No activity yet</p><span>New guest interactions will appear here.</span></div>} /></section>
      <section className="mq-panel mq-modern-panel"><header><div><p className="mq-eyebrow">FULFILLMENT</p><h2>Order pipeline</h2><p>Where current orders are moving.</p></div><Link to={link("/dashboard/orders")}>Manage <ChevronRight /></Link></header><ProgressList items={statusMix} />{newFeedback > 0 && <p className="mq-modern-feedback-note"><MessageSquareText /><span><b>{newFeedback} new feedback item{newFeedback === 1 ? "" : "s"}</b><small>Reviews and private guest messages awaiting a reply.</small></span></p>}</section>
    </div>
    <div className="mq-modern-overview__bottom">
      <section className="mq-panel mq-modern-panel mq-modern-quick-actions"><header><div><p className="mq-eyebrow">SHORTCUTS</p><h2>Quick actions</h2><p>Jump back into everyday work.</p></div></header><div className="mq-modern-quick-grid">{quickActions.map(({ label, icon: Icon, to }) => <Link key={label} to={link(to)}><span><Icon /></span><b>{label}</b><ChevronRight /></Link>)}</div></section>
      {promotion ? <Link to={link("/dashboard/promotions")} className="mq-overview-promotion mq-modern-promotion" style={{ backgroundImage: `linear-gradient(0deg, rgba(20,16,52,.88), rgba(20,16,52,.12)), url(${promotion.imageUrl})` }}><div><small>ACTIVE PROMOTION</small><h3>{promotion.title}</h3><p>{promotion.description}</p><span>Update offer <ArrowRight /></span></div></Link> : <section className="mq-panel mq-modern-panel mq-modern-checklist"><header><div><p className="mq-eyebrow">SETUP</p><h2>Finish your workspace</h2></div></header>{health.map((item) => <Link key={item.label} to={link(item.to)}><span className={item.done ? "is-done" : ""}>{item.done ? <Check /> : <ChevronRight />}</span>{item.label}</Link>)}</section>}
    </div>
    <section className="mq-panel mq-modern-panel mq-modern-health-strip"><div><Store /><span><b>Your digital hub is {business.published ? "live" : "still a draft"}</b><small>{business.published ? "Guests can browse without an account." : "Publish when you’re ready to share your link."}</small></span></div><Link to={link(`/g/${business.slug}`)} target="_blank">Open guest page <ArrowUpRight /></Link></section>
  </div>;
}

export function DashboardHub() {
  const { data, mode, updateBusiness } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const url = permanentGuestUrl(business);
  const copy = async () => { await copyText(url); toast.success("Permanent guest link copied"); };
  return <div className="mq-hub-manager">
    <section className="mq-panel mq-hub-preview"><div className="mq-hub-preview__image" style={{ backgroundImage: `url(${business.heroImageUrl})` }}><BusinessMark image={business.heroImageUrl} name={business.name} /><span className={business.published ? "mq-published" : "mq-draft"}>{business.published ? "Published" : "Draft"}</span></div><div><p className="mq-eyebrow">YOUR BRANDED DESTINATION</p><h2>{business.name}</h2><p>{business.tagline}</p><span>{business.category} · {business.location}</span></div></section>
    <div className="mq-hub-grid"><section className="mq-panel mq-hub-link"><header><div><h2>One permanent link</h2><p>QR codes and NFC tags use this same destination.</p></div><QrCode /></header><div className="mq-permanent-url"><span>go.merqato.digital/<b>{business.slug}</b></span><button onClick={() => void copy()}><Copy /> Copy</button></div><div className="mq-hub-actions"><a className="mq-primary-button" href={url} target="_blank" rel="noreferrer">Open guest experience <ExternalLink /></a><Link className="mq-secondary-button" to={withDemo(`/dashboard/tags`, demo)}>Manage QR & NFC <ArrowRight /></Link></div><p className="mq-form-note"><ShieldCheckIcon /> Changes to your content appear here immediately. The URL never needs to change.</p></section><section className="mq-panel mq-hub-qr"><header><h2>Guest QR code</h2><span>Scan to open</span></header><div className="mq-qr-large"><QRCodeSVG id="mq-hub-qr-code" value={url} size={176} level="M" fgColor="#102a2e" bgColor="#ffffff" /></div><p>go.merqato.digital/{business.slug}</p><button className="mq-secondary-button" onClick={() => { const svg = document.getElementById("mq-hub-qr-code"); if (svg) { const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${business.slug}-qr.svg`; link.click(); } }}>Download QR <ArrowUpRight /></button></section></div>
    <section className="mq-panel mq-feature-manager"><header><div><h2>Enabled experiences</h2><p>Choose what appears on your guest homepage.</p></div></header><div>{[
      { key: "menu", label: "Menu & ordering", icon: MenuIcon }, { key: "bookings", label: "Bookings", icon: CalendarDays }, { key: "payments", label: "Payments", icon: CircleDollarSign }, { key: "wifi", label: "Guest Wi-Fi", icon: Wifi }, { key: "promotions", label: "Promotions & rewards", icon: Sparkles }, { key: "feedback", label: "Reviews & feedback", icon: MessageSquareText },
    ].map(({ key, label, icon: Icon }) => { const enabled = business.features.includes(key); return <button key={key} className={enabled ? "is-enabled" : ""} onClick={async () => { const features = enabled ? business.features.filter((feature) => feature !== key) : [...business.features, key]; try { await updateBusiness({ features }); toast.success("Guest features updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update features"); } }}><Icon /><span>{label}</span><i>{enabled ? <Check /> : <PlusIcon />}</i></button>; })}</div></section>
  </div>;
}

function ShieldCheckIcon() { return <CheckCircle2 />; }
function PlusIcon() { return <span>+</span>; }
