import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight, ArrowUpRight, BarChart3, BedDouble, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleDollarSign, Copy, ExternalLink, Menu as MenuIcon,
  MessageSquareText, Package, Plus, QrCode, ReceiptText, ShoppingBag, Sparkles, Star, Store, WalletCards, Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { BusinessMark } from "./Brand";
import { ActivityChart, DataTable, DonutChart, MetricCard, ProgressList } from "./DashboardVisuals";
import { InventoryPanel, RangeTabs, deltaText, deltaTone, revenueMix } from "./DashboardAnalytics";
import {
  CHART_COLORS, buildActivitySeries, buildRevenueSeries, compareSummary, getChannelMixForWindow, getOrderStatusMix,
  getRoomInsights, getUpcomingBookings, resolveWindow, type MixItem,
} from "../dashboardData";
import { isPaymentMethodVisible } from "../payments";
import { copyText, formatNumber, formatPeso, permanentGuestUrl, relativeTime, withDemo } from "../utils";

export function DashboardOverview() {
  const { data, mode } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const link = (path: string) => withDemo(path, demo);
  const [days, setDays] = useState(30);
  const now = useMemo(() => new Date(), []);
  const window = useMemo(() => resolveWindow(days, now), [days, now]);
  const comparison = useMemo(() => compareSummary(data, window), [data, window]);
  const summary = comparison.current;
  const revenueSeries = useMemo(() => buildRevenueSeries(data, days, now), [data, days, now]);
  const activitySeries = useMemo(() => buildActivitySeries(data, days, demo, now), [data, days, demo, now]);
  const channelMix = useMemo(() => getChannelMixForWindow(data, window), [data, window]);
  const statusMix = useMemo(() => getOrderStatusMix(data, window), [data, window]);
  const categoryMix = useMemo(() => revenueMix(data, window), [data, window]);
  const roomInsights = useMemo(() => getRoomInsights(data, window, now), [data, window, now]);
  const upcoming = useMemo(() => getUpcomingBookings(data, 4, now), [data, now]);

  const recent = useMemo(() => [
    ...data.orders.map((order) => ({ id: order.id, icon: ShoppingBag, title: `Order ${order.reference} · ${order.customerName}`, note: `${formatPeso(order.total)} · ${order.paymentMethod} · ${order.paymentStatus.replace(/_/g, " ")}`, time: order.createdAt, color: "blue" })),
    ...data.bookings.map((booking) => ({ id: booking.id, icon: CalendarDays, title: `Booking · ${booking.service}`, note: `${booking.guestName} · ${booking.status}`, time: booking.createdAt, color: "amber" })),
    ...data.feedback.map((item) => ({ id: item.id, icon: Star, title: `Guest feedback · ${item.rating}★`, note: `${item.name} · ${item.isPrivate ? "Private" : "Public"}`, time: item.createdAt, color: "teal" })),
    ...data.scans.slice(0, 5).map((scan) => ({ id: scan.id, icon: QrCode, title: scan.source === "nfc" ? "NFC tap received" : "QR scan received", note: scan.tagKey || "Digital hub", time: scan.createdAt, color: "violet" })),
  ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 6), [data.orders, data.bookings, data.feedback, data.scans]);

  const promotion = data.promotions.find((item) => item.active);
  const health = [
    { label: "Guest page published", done: business.published, to: "/dashboard/settings" },
    { label: "Menu or catalogue added", done: data.menu.length > 0, to: "/dashboard/menu" },
    { label: "Payment options configured", done: business.paymentMethods.some(isPaymentMethodVisible), to: "/dashboard/payments" },
    { label: "QR / NFC destination created", done: data.tags.length > 0, to: "/dashboard/tags" },
  ];
  const trackedPayments = Math.max(0, summary.collected) + Math.max(0, summary.outstanding);
  const busiestOrderDay = Math.max(0, ...revenueSeries.map((point) => point.orders));
  const cards: Array<Parameters<typeof MetricCard>[0]> = [
    {
      label: "Revenue", value: formatPeso(Math.round(summary.revenue)), icon: CircleDollarSign, tone: "teal",
      delta: deltaText(comparison.delta.revenue), deltaTone: deltaTone(comparison.delta.revenue),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${summary.orderCount} orders · avg ${formatPeso(Math.round(summary.averageOrder))}`,
      featured: true,
      visual: { kind: "area", values: revenueSeries.map((point) => point.revenue), color: "#e8c77a", label: `Daily revenue trend over the last ${days} days` },
    },
    {
      label: "Gross profit", value: formatPeso(Math.round(summary.profit)), icon: BarChart3, tone: "amber",
      delta: deltaText(comparison.delta.profit), deltaTone: deltaTone(comparison.delta.profit),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${formatPeso(Math.round(summary.cost))} item cost`,
      visual: { kind: "ring", percent: summary.margin, color: CHART_COLORS.gold, valueLabel: `${summary.margin.toFixed(1)}%`, caption: "gross margin, after sample costs", label: `Gross margin ${summary.margin.toFixed(1)}% after sample item costs` },
    },
    {
      label: "Collected", value: formatPeso(Math.round(summary.collected)), icon: WalletCards, tone: "blue",
      delta: deltaText(comparison.delta.collected), deltaTone: deltaTone(comparison.delta.collected),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${summary.pendingVerification} payments to verify`,
      visual: { kind: "stack", label: `${formatPeso(Math.round(summary.collected))} collected and ${formatPeso(Math.round(summary.outstanding))} outstanding of ${formatPeso(Math.round(trackedPayments))} tracked`, segments: [
        { label: `Collected ${formatPeso(Math.round(summary.collected))}`, value: Math.max(0, summary.collected), color: CHART_COLORS.ocean },
        { label: `Outstanding ${formatPeso(Math.round(summary.outstanding))}`, value: Math.max(0, summary.outstanding), color: CHART_COLORS.gold },
      ] },
    },
    {
      label: "Orders", value: formatNumber(summary.orderCount), icon: ReceiptText, tone: "violet",
      delta: deltaText(comparison.delta.orders), deltaTone: deltaTone(comparison.delta.orders),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${summary.uniqueGuests} guests · ${summary.scanCount} scans`,
      visual: { kind: "bars", values: revenueSeries.map((point) => point.orders), color: CHART_COLORS.teal, label: `Daily orders over the last ${days} days; busiest day ${busiestOrderDay} orders` },
    },
  ];
  const quickActions = [
    { label: "Record charge", icon: ReceiptText, to: "/dashboard/orders" },
    { label: "Manage orders", icon: ShoppingBag, to: "/dashboard/orders" },
    { label: "Manage bookings", icon: CalendarDays, to: "/dashboard/bookings" },
    { label: "Rooms & rates", icon: BedDouble, to: "/dashboard/rooms" },
    { label: "Stock levels", icon: Package, to: "/dashboard/inventory" },
    { label: "Payments", icon: CircleDollarSign, to: "/dashboard/payments" },
    { label: "Guest Wi-Fi", icon: Wifi, to: "/dashboard/wifi" },
    { label: "Promotions", icon: Sparkles, to: "/dashboard/promotions" },
    { label: "Reports", icon: BarChart3, to: "/dashboard/reports" },
  ];
  const categoryItems: MixItem[] = categoryMix.length ? categoryMix : [];
  const scanToOrder = summary.scanCount > 0 ? (summary.orderCount / summary.scanCount) * 100 : 0;

  return <div className="mq-overview mq-modern-overview">
    <div className="mq-modern-overview__intro" style={{ backgroundImage: `linear-gradient(112deg, rgba(7,42,45,.96) 0%, rgba(12,66,66,.92) 52%, rgba(38,112,104,.82) 100%), url(${business.heroImageUrl})` }}>
      <div>
        <p className="mq-eyebrow">{business.name.toUpperCase()} · OWNER WORKSPACE</p>
        <h2>Your business, at a glance.</h2>
        <p>Revenue, stays, stock and guest activity — every figure is calculated from the same workspace records and updates as you work.</p>
      </div>
      <div className="mq-modern-overview__intro-side">
        <span className={demo ? "mq-modern-sample" : "mq-modern-live"}><i />{demo ? "Sample workspace" : "Live workspace"}</span>
        <small>{window.days} days · Palawan time (UTC+8)</small>
      </div>
    </div>

    <div className="mq-overview-toolbar">
      <RangeTabs days={days} onChange={setDays} label="Overview reporting period" />
      <p>Comparing {window.startKey} → {window.endKey} with the previous {days} days{demo ? " · transactions, costs, rooms and stock are sample data" : ""}.</p>
    </div>

    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>

    <div className="mq-modern-overview__grid">
      <section className="mq-panel mq-modern-panel mq-modern-activity">
        <header><div><p className="mq-eyebrow">SALES</p><h2>Revenue &amp; gross profit</h2><p>Daily sales and profit after sample item costs for the last {days} days, matching the revenue and gross-profit totals above.</p></div><Link to={link("/dashboard/reports")}>Full reports <ChevronRight /></Link></header>
        <div className="mq-modern-chart__legend" style={{ marginLeft: 0 }}><span><i style={{ background: CHART_COLORS.teal }} />Revenue</span><span><i style={{ background: CHART_COLORS.gold }} />Gross profit</span></div>
        <RevenueSparkBars series={revenueSeries} />
      </section>
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">MIX</p><h2>Revenue by category</h2><p>What guests spent on in this period.</p></div><Link to={link("/dashboard/reports")}>Breakdown <ChevronRight /></Link></header>
        <DonutChart items={categoryItems} label="Revenue" valueFormatter={(value) => `₱${Math.round(value / 1000)}k`} />
      </section>
    </div>

    <div className="mq-modern-overview__grid">
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">DISCOVERY</p><h2>Scans &amp; orders</h2><p>How guests reach the hub and how often they order · {scanToOrder.toFixed(1)}% scan-to-order.</p></div></header>
        <ActivityChart series={activitySeries} demo={demo} />
      </section>
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">ARRIVALS</p><h2>Channel mix</h2><p>How guests found your digital hub.</p></div></header>
        <DonutChart items={channelMix} label="Scans" />
      </section>
    </div>

    <div className="mq-overview-three">
      <section className="mq-panel mq-modern-panel mq-room-snapshot">
        <header><div><p className="mq-eyebrow">ROOMS</p><h2>Rooms tonight</h2><p>{roomInsights.totalUnits ? `${roomInsights.occupiedTonight} of ${roomInsights.totalUnits} rooms occupied · ${roomInsights.occupancyTonight.toFixed(0)}%` : "Room types not set up yet"}</p></div><Link to={link("/dashboard/rooms")}>Rooms &amp; rates <ChevronRight /></Link></header>
        {roomInsights.rooms.length ? <>
          <div className="mq-room-tonight">
            <div><small>Occupied tonight</small><b>{roomInsights.occupancyTonight.toFixed(0)}%</b><em>{roomInsights.occupiedTonight} of {roomInsights.totalUnits} rooms</em></div>
            <div><small>ADR · {days} days</small><b>{formatPeso(Math.round(roomInsights.adr))}</b><em>{roomInsights.occupancy.toFixed(0)}% period occupancy</em></div>
            <div><small>RevPAR · {days} days</small><b>{formatPeso(Math.round(roomInsights.revPar))}</b><em>{formatPeso(Math.round(roomInsights.revenue))} room revenue</em></div>
          </div>
          <div className="mq-room-bars">{roomInsights.rooms.map((room) => { const tonightShare = room.units > 0 ? (room.occupiedTonight / room.units) * 100 : 0; return <div key={room.id}><div><span>{room.name}</span><small>{room.occupiedTonight}/{room.units} tonight · {room.occupancy.toFixed(0)}% period</small></div><div className="mq-modern-progress__track"><span style={{ width: `${Math.min(100, Math.max(0, tonightShare))}%`, background: tonightShare > 0 ? CHART_COLORS.teal : "#d8e0dc" }} /></div></div>; })}</div>
        </> : <p className="mq-muted-copy">Add room types in Rooms &amp; Rates to track occupancy, ADR and RevPAR.</p>}
      </section>
      <InventoryPanel data={data} compact />
      <section className="mq-panel mq-modern-panel mq-upcoming-list">
        <header><div><p className="mq-eyebrow">BOOKINGS</p><h2>Upcoming requests</h2><p>Next guest services on the books.</p></div><Link to={link("/dashboard/bookings")}>All bookings <ChevronRight /></Link></header>
        {upcoming.length ? upcoming.map((booking) => <div key={booking.id} className="mq-upcoming-row"><span className="mq-upcoming-date"><b>{booking.requestedDate.slice(8, 10)}</b><small>{booking.requestedDate.slice(5, 7)}</small></span><span><b>{booking.service}</b><small>{booking.guestName} · {booking.requestedTime} · {booking.guests} guests</small></span><i className={`mq-dot mq-dot--${booking.status}`} /></div>) : <p className="mq-muted-copy">No upcoming confirmed or pending requests.</p>}
      </section>
    </div>

    <div className="mq-modern-overview__grid mq-modern-overview__grid--bottom">
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">LATEST</p><h2>Recent activity</h2><p>The latest signals from your guests, newest first.</p></div><Link to={link("/dashboard/reports")}>View reports <ChevronRight /></Link></header>
        <DataTable columns={[
          { key: "activity", header: "Activity", render: (row) => <div className="mq-modern-table__identity"><span className={`mq-modern-table__icon is-${row.color}`}><row.icon /></span><div><b>{row.title}</b><small>{row.note}</small></div></div> },
          { key: "when", header: "When", render: (row) => <time>{relativeTime(row.time)}</time> },
        ]} rows={recent.slice(0, 5)} getRowKey={(row) => row.id} empty={<div className="mq-modern-empty"><BarChart3 /><p>No activity yet</p><span>New guest interactions will appear here.</span></div>} />
      </section>
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">FULFILLMENT</p><h2>Order pipeline</h2><p>{days}-day order statuses · {summary.cancelledOrders} cancelled ({summary.cancellationRate.toFixed(1)}%).</p></div><Link to={link("/dashboard/orders")}>Manage <ChevronRight /></Link></header>
        <ProgressList items={statusMix} />
        <div className="mq-modern-report-callout"><MessageSquareText /><span><b>{data.feedback.filter((item) => item.status === "new").length} new feedback items</b><small>Reviews and private guest messages awaiting a reply.</small></span></div>
      </section>
    </div>

    <div className="mq-modern-overview__bottom">
      <section className="mq-panel mq-modern-panel mq-modern-quick-actions"><header><div><p className="mq-eyebrow">SHORTCUTS</p><h2>Quick actions</h2><p>Jump back into everyday work.</p></div></header><div className="mq-modern-quick-grid">{quickActions.map(({ label, icon: Icon, to }) => <Link key={label} to={link(to)}><span><Icon /></span><b>{label}</b><ChevronRight /></Link>)}</div></section>
      {promotion ? <Link to={link("/dashboard/promotions")} className="mq-overview-promotion mq-modern-promotion" style={{ backgroundImage: `linear-gradient(0deg, rgba(6,34,36,.9), rgba(6,34,36,.14)), url(${promotion.imageUrl})` }}><div><small>ACTIVE PROMOTION</small><h3>{promotion.title}</h3><p>{promotion.description}</p><span>Update offer <ArrowRight /></span></div></Link> : <section className="mq-panel mq-modern-panel mq-modern-checklist"><header><div><p className="mq-eyebrow">SETUP</p><h2>Finish your workspace</h2></div></header>{health.map((item) => <Link key={item.label} to={link(item.to)}><span className={item.done ? "is-done" : ""}>{item.done ? <Check /> : <ChevronRight />}</span>{item.label}</Link>)}</section>}
    </div>
    <section className="mq-panel mq-modern-panel mq-modern-health-strip"><div><Store /><span><b>Your digital hub is {business.published ? "live" : "still a draft"}</b><small>{business.published ? "Guests can browse without an account." : "Publish when you’re ready to share your link."}</small></span></div><Link to={link(`/g/${business.slug}`)} target="_blank">Open guest page <ArrowUpRight /></Link></section>
  </div>;
}

/** Lightweight grouped bars for the overview without the full report axis. */
function RevenueSparkBars({ series }: { series: Array<{ key: string; label?: string; revenue: number; profit: number }> }) {
  const max = Math.max(1, ...series.flatMap((point) => [point.revenue, Math.max(0, point.profit)]));
  const total = series.reduce((sum, point) => sum + point.revenue, 0);
  return <div className="mq-overview-bars" role="img" aria-label="Daily revenue and gross profit bars for the overview period">
    <div className="mq-overview-bars__plot">{series.map((point) => <div key={point.key} title={`${point.key}: ${formatPeso(point.revenue)} revenue, ${formatPeso(point.profit)} profit`}><span style={{ height: `${(point.revenue / max) * 100}%` }} /><i style={{ height: `${(Math.max(0, point.profit) / max) * 100}%` }} /></div>)}</div>
    <div className="mq-overview-bars__footer"><span>{series[0]?.label}</span><span>{series[series.length - 1]?.label}</span></div>
    {total === 0 && <p className="mq-overview-bars__empty">No sales recorded in this period yet.</p>}
  </div>;
}

export function DashboardHub() {
  const { data, mode, updateBusiness } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const url = permanentGuestUrl(business);
  const copy = async () => { await copyText(url); toast.success("Permanent guest link copied"); };
  return <div className="mq-hub-manager">
    <section className="mq-panel mq-hub-preview"><div className="mq-hub-preview__image" style={{ backgroundImage: `url(${business.heroImageUrl})` }}><BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} /><span className={business.published ? "mq-published" : "mq-draft"}>{business.published ? "Published" : "Draft"}</span></div><div><p className="mq-eyebrow">YOUR BRANDED DESTINATION</p><h2>{business.name}</h2><p>{business.tagline}</p><span>{business.category} · {business.location}</span></div></section>
    <div className="mq-hub-grid"><section className="mq-panel mq-hub-link"><header><div><h2>One permanent link</h2><p>QR codes and NFC tags use this same destination.</p></div><QrCode /></header><div className="mq-permanent-url"><span>go.merqato.digital/<b>{business.slug}</b></span><button onClick={() => void copy()}><Copy /> Copy</button></div><div className="mq-hub-actions"><a className="mq-primary-button" href={url} target="_blank" rel="noreferrer">Open guest experience <ExternalLink /></a><Link className="mq-secondary-button" to={withDemo(`/dashboard/tags`, demo)}>Manage QR & NFC <ArrowRight /></Link></div><p className="mq-form-note"><ShieldCheckIcon /> Changes to your content appear here immediately. The URL never needs to change.</p></section><section className="mq-panel mq-hub-qr"><header><h2>Guest QR code</h2><span>Scan to open</span></header><div className="mq-qr-large"><QRCodeSVG id="mq-hub-qr-code" value={url} size={176} level="M" fgColor="#102a2e" bgColor="#ffffff" /></div><p>go.merqato.digital/{business.slug}</p><button className="mq-secondary-button" onClick={() => { const svg = document.getElementById("mq-hub-qr-code"); if (svg) { const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${business.slug}-qr.svg`; link.click(); } }}>Download QR <ArrowUpRight /></button></section></div>
    <section className="mq-panel mq-feature-manager"><header><div><h2>Enabled experiences</h2><p>Choose what appears on your guest homepage.</p></div></header><div>{[
      { key: "menu", label: "Menu & ordering", icon: MenuIcon }, { key: "bookings", label: "Bookings", icon: CalendarDays }, { key: "payments", label: "Payments", icon: CircleDollarSign }, { key: "wifi", label: "Guest Wi-Fi", icon: Wifi }, { key: "promotions", label: "Promotions & rewards", icon: Sparkles }, { key: "feedback", label: "Reviews & feedback", icon: MessageSquareText },
    ].map(({ key, label, icon: Icon }) => { const enabled = business.features.includes(key); return <button key={key} className={enabled ? "is-enabled" : ""} onClick={async () => { const features = enabled ? business.features.filter((feature) => feature !== key) : [...business.features, key]; try { await updateBusiness({ features }); toast.success("Guest features updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update features"); } }}><Icon /><span>{label}</span><i>{enabled ? <Check /> : <PlusIcon />}</i></button>; })}</div></section>
  </div>;
}

function ShieldCheckIcon() { return <CheckCircle2 />; }
function PlusIcon() { return <span>+</span>; }
