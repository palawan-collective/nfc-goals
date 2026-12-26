import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight, ArrowUpRight, BarChart3, BedDouble, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleDollarSign, Compass, Copy, Flower2, Menu as MenuIcon,
  MessageSquareText, Package, Plus, QrCode, ReceiptText, ShoppingBag, Smartphone, Sparkles, Stamp, Star, Store, WalletCards, Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { BusinessMark } from "./Brand";
import { ActivityChart, DataTable, DonutChart, MetricCard, ProgressList, RevenueChart } from "./DashboardVisuals";
import GuestPageEditor from "./GuestPageEditor";
import { CostHint, InventoryPanel, RangeTabs, deltaTone, grossProfitCard, revenueMix } from "./DashboardAnalytics";
import {
  CHART_COLORS, buildActivitySeries, buildRevenueSeries, compareSummary, formatDelta, getChannelMix, getOrderStatusMix,
  getRoomInsights, getUpcomingBookings, resolveWindow,
  isSampleWorkspace,
} from "../dashboardData";
import { businessKeyLabel } from "../businessTime";
import { GUEST_LINK_HOST, GUEST_PREVIEW, compactPeso, copyText, formatNumber, formatPeso, permanentGuestUrl, relativeTime, withDemo } from "../utils";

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
  const activitySeries = useMemo(() => buildActivitySeries(data, days, now), [data, days, now]);
  const channelMix = useMemo(() => getChannelMix(data, window), [data, window]);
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
  // What this business still has to fill in. The sample is a finished one.
  const steps = isSampleWorkspace(data) ? [] : [
    { label: "Publish your guest page", note: "Guests can open it from then on.", done: business.published, to: "/dashboard/settings" },
    { label: "Add your menu or price list", note: "Guests order from it.", done: data.menu.length > 0, to: "/dashboard/menu", skip: !business.features.includes("menu") },
    { label: "Set your room rates", note: "And how many rooms you have of each type.", done: data.rooms.every((room) => room.nightlyRate > 0), to: "/dashboard/rooms", skip: !data.rooms.length },
    { label: "Add your payment details", note: "Account numbers, QR codes or payment links.", done: business.paymentMethods.some((method) => method.enabled && (method.accountNumber || method.qrCodeUrl || method.paymentUrl)), to: "/dashboard/payments" },
    { label: "Enter what your items cost you", note: "Shows what you earn. Guests never see it.", done: data.menu.some((item) => item.cost != null), to: "/dashboard/menu", skip: !data.menu.length },
    { label: "Put out your QR codes", note: "Done as soon as a guest scans one.", done: data.scans.length > 0, to: "/dashboard/tags" },
  ].filter((step) => !step.skip);
  const stepsLeft = steps.filter((step) => !step.done).length;
  const trackedPayments = Math.max(0, summary.collected) + Math.max(0, summary.outstanding);
  const busiestOrderDay = Math.max(0, ...revenueSeries.map((point) => point.orders));
  const cards: Array<Parameters<typeof MetricCard>[0]> = [
    {
      label: "Revenue", value: formatPeso(Math.round(summary.revenue)), icon: CircleDollarSign, tone: "teal",
      delta: formatDelta(comparison.delta.revenue), deltaTone: deltaTone(comparison.delta.revenue),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${formatNumber(summary.orderCount - summary.cancelledOrders)} orders · avg ${formatPeso(Math.round(summary.averageOrder))}`,
      featured: true,
      visual: { kind: "area", values: revenueSeries.map((point) => point.revenue), color: "#e8c77a", label: `Daily revenue trend over the last ${days} days` },
    },
    {
      label: "Gross profit", icon: BarChart3, tone: "amber", ...grossProfitCard(comparison),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      visual: summary.cost > 0 ? { kind: "ring", percent: summary.margin, color: CHART_COLORS.gold, valueLabel: `${summary.margin.toFixed(1)}%`, caption: "gross margin", label: `Gross margin ${summary.margin.toFixed(1)}%` } : undefined,
    },
    {
      label: "Collected", value: formatPeso(Math.round(summary.collected)), icon: WalletCards, tone: "blue",
      delta: formatDelta(comparison.delta.collected), deltaTone: deltaTone(comparison.delta.collected),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${summary.pendingVerification} payments to verify`,
      visual: { kind: "stack", label: `${formatPeso(Math.round(summary.collected))} collected and ${formatPeso(Math.round(summary.outstanding))} outstanding of ${formatPeso(Math.round(trackedPayments))} tracked`, segments: [
        { label: `Collected ${formatPeso(Math.round(summary.collected))}`, value: Math.max(0, summary.collected), color: CHART_COLORS.ocean },
        { label: `Outstanding ${formatPeso(Math.round(summary.outstanding))}`, value: Math.max(0, summary.outstanding), color: CHART_COLORS.gold },
      ] },
    },
    {
      label: "Orders", value: formatNumber(summary.orderCount), icon: ReceiptText, tone: "violet",
      delta: formatDelta(comparison.delta.orders), deltaTone: deltaTone(comparison.delta.orders),
      kicker: `Last ${days} days`, note: `Compared with the previous ${days} days`,
      footer: `${summary.cancelledOrders} cancelled · ${summary.uniqueGuests} guests`,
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

  return <div className="mq-overview mq-modern-overview">
    <div className="mq-modern-overview__intro" style={{ backgroundImage: `linear-gradient(112deg, rgba(7,42,45,.96) 0%, rgba(12,66,66,.92) 52%, rgba(38,112,104,.82) 100%), url(${business.heroImageUrl})` }}>
      <div>
        <p className="mq-eyebrow">{business.name.toUpperCase()}</p>
        <h2>Your business, at a glance.</h2>
        <p>Sales, stays, stock and guests. Everything here is counted from your own orders and bookings.</p>
      </div>
      <div className="mq-modern-overview__intro-side">
        <small>{businessKeyLabel(window.startKey)} – {businessKeyLabel(window.endKey)} · Palawan time</small>
      </div>
    </div>

    {stepsLeft > 0 && <section className="mq-panel mq-modern-panel mq-modern-checklist">
      <header><div><p className="mq-eyebrow">SETUP</p><h2>Finish setting up</h2><p>{stepsLeft} of {steps.length} left. Tap one to fill it in.</p></div></header>
      <div>{steps.map((step) => <Link key={step.label} to={link(step.to)}><span className={step.done ? "is-done" : ""}>{step.done ? <Check aria-label="Done" /> : <ChevronRight />}</span><div><b>{step.label}</b><small>{step.note}</small></div></Link>)}</div>
    </section>}

    <div className="mq-overview-toolbar">
      <RangeTabs days={days} onChange={setDays} label="Overview reporting period" />
      <p>The arrows compare these {days} days with the {days} days before.</p>
    </div>

    <div className="mq-modern-metric-grid">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div>

    <div className="mq-modern-overview__grid">
      <section className="mq-panel mq-modern-panel mq-modern-activity">
        <header><div><p className="mq-eyebrow">SALES</p><h2>Revenue &amp; gross profit</h2><p>What you sold, and what was left after the cost of it.</p></div><Link to={link("/dashboard/reports")}>Full reports <ChevronRight /></Link></header>
        <RevenueChart key={days} series={revenueSeries} />
        {summary.uncosted > 0 && <CostHint />}
      </section>
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">MIX</p><h2>Revenue by category</h2><p>What guests spent on in this period.</p></div><Link to={link("/dashboard/reports")}>Breakdown <ChevronRight /></Link></header>
        <DonutChart items={categoryMix} label="Revenue" valueFormatter={compactPeso} />
      </section>
    </div>

    <div className="mq-modern-overview__grid">
      <section className="mq-panel mq-modern-panel">
        <header><div><p className="mq-eyebrow">DISCOVERY</p><h2>Scans &amp; orders</h2><p>{formatNumber(summary.scanCount)} scans and {formatNumber(summary.guestOrders)} orders placed from the guest page.</p></div></header>
        <ActivityChart series={activitySeries} />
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
      {promotion && <Link to={link("/dashboard/promotions")} className="mq-overview-promotion mq-modern-promotion" style={{ backgroundImage: `linear-gradient(0deg, rgba(6,34,36,.9), rgba(6,34,36,.14)), url(${promotion.imageUrl})` }}><div><small>ACTIVE PROMOTION</small><h3>{promotion.title}</h3><p>{promotion.description}</p><span>Update offer <ArrowRight /></span></div></Link>}
    </div>
    <section className="mq-panel mq-modern-panel mq-modern-health-strip"><div><Store /><span><b>Your digital hub is {business.published ? "live" : "still a draft"}</b><small>{business.published ? "Guests can browse without an account." : "Publish when you’re ready to share your link."}</small></span></div><Link to={link(`/dashboard${GUEST_PREVIEW}`)}>View guest page <Smartphone /></Link></section>
  </div>;
}

/** Named as on the guest page, in the same order. */
const HUB_SWITCHES = [
  { key: "menu", label: "Menu & Order", icon: MenuIcon },
  { key: "bookings", label: "Guest Services", icon: CalendarDays },
  { key: "tours", label: "Tours & Activities", icon: Compass },
  { key: "spa", label: "Book a Service", icon: Flower2 },
  { key: "payments", label: "Payments", icon: CircleDollarSign },
  { key: "promotions", label: "Offers", icon: Sparkles },
  { key: "rewards", label: "Loyalty card", icon: Stamp },
  { key: "wifi", label: "Guest Wi-Fi", icon: Wifi },
  { key: "feedback", label: "Reviews & Feedback", icon: MessageSquareText },
];

export function DashboardHub() {
  const { data, mode, updateBusiness } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const url = permanentGuestUrl(business);
  const copy = async () => { await copyText(url); toast.success("Permanent guest link copied"); };
  return <div className="mq-hub-manager">
    <section className="mq-panel mq-hub-preview"><div className="mq-hub-preview__image" style={{ backgroundImage: `url(${business.heroImageUrl})` }}><BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} /><span className={business.published ? "mq-published" : "mq-draft"}>{business.published ? "Published" : "Draft"}</span></div><div><p className="mq-eyebrow">YOUR BRANDED DESTINATION</p><h2>{business.name}</h2><p>{business.tagline}</p><span>{business.category} · {business.location}</span></div></section>
    <div className="mq-hub-grid"><section className="mq-panel mq-hub-link"><header><div><h2>One permanent link</h2><p>QR codes and NFC tags use this same destination.</p></div><QrCode /></header><div className="mq-permanent-url"><span>{GUEST_LINK_HOST}/<b>{business.slug}</b></span><button onClick={() => void copy()}><Copy /> Copy</button></div><div className="mq-hub-actions"><Link className="mq-primary-button" to={withDemo(`/dashboard/hub${GUEST_PREVIEW}`, demo)}><Smartphone /> View guest page</Link><Link className="mq-secondary-button" to={withDemo(`/dashboard/tags`, demo)}>Manage QR & NFC <ArrowRight /></Link></div><p className="mq-form-note"><CheckCircle2 /> Changes to your content appear here immediately. The URL never needs to change.</p></section><section className="mq-panel mq-hub-qr"><header><h2>Guest QR code</h2><span>Scan to open</span></header><div className="mq-qr-large"><QRCodeSVG id="mq-hub-qr-code" value={url} size={176} level="M" fgColor="#102a2e" bgColor="#ffffff" /></div><p>{GUEST_LINK_HOST}/{business.slug}</p><button className="mq-secondary-button" onClick={() => { const svg = document.getElementById("mq-hub-qr-code"); if (svg) { const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${business.slug}-qr.svg`; link.click(); } }}>Download QR <ArrowUpRight /></button></section></div>
    <section className="mq-panel mq-feature-manager"><header><div><h2>What is on your guest page</h2><p>Tap to show or hide a part. Your contact details always show.</p></div></header><div>{HUB_SWITCHES.map(({ key, label, icon: Icon }) => {
      const enabled = business.features.includes(key);
      return <button key={key} className={enabled ? "is-enabled" : ""} aria-pressed={enabled} onClick={async () => {
        const features = enabled ? business.features.filter((feature) => feature !== key) : [...business.features, key];
        try { await updateBusiness({ features }); toast.success(enabled ? `${label} is hidden from guests` : `${label} is on your guest page`); }
        catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update your guest page"); }
      }}><Icon /><span>{label}</span><i>{enabled ? <Check /> : <Plus />}</i></button>;
    })}</div></section>
    <GuestPageEditor />
  </div>;
}
