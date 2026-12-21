import { Link } from "react-router-dom";
import {
  BarChart3, Bell, CalendarDays, ChevronDown, ChevronRight, CircleDollarSign,
  LayoutDashboard, Menu as MenuIcon, MessageSquareText, QrCode, Settings,
  ShoppingBag, Star, Store, Users, WalletCards, Wifi,
} from "lucide-react";
import { createDemoData } from "../demo";
import { buildActivitySeries, getChannelMix, getOrderStatusMix } from "../dashboardData";
import { MerqatoLogo, PalmMark } from "./Brand";
import { formatNumber, formatPeso, withDemo } from "../utils";

const demo = createDemoData();
const activitySeries = buildActivitySeries(demo, 30, true);
const channelMix = getChannelMix(demo, true);
const orderMix = getOrderStatusMix(demo).filter((item) => item.value > 0);

/** Neutral sample identity for the marketing showcase - never a real client account. */
const showcaseBusiness = {
  name: "The Island Escape",
  category: "Island Resort & Restaurant",
  location: "Palawan, Philippines",
  heroImageUrl: "/images/merqato/resort-hero.jpg",
};
const showcaseCards = {
  menu: "/images/merqato/menu-lobster.jpg",
  services: "/images/merqato/guest-services.jpg",
  tours: "/images/merqato/tours-lagoon.jpg",
  spa: "/images/merqato/spa-service.jpg",
};

const navItems = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "My Digital Hub", icon: Store },
  { label: "Menu & Catalog", icon: MenuIcon },
  { label: "Orders", icon: ShoppingBag },
  { label: "Bookings", icon: CalendarDays },
  { label: "Inquiries", icon: MessageSquareText },
  { label: "Payments", icon: WalletCards },
  { label: "Guest Wi-Fi", icon: Wifi },
  { label: "Promotions", icon: Star },
  { label: "Feedback & Loyalty", icon: MessageSquareText },
  { label: "QR & NFC", icon: QrCode },
  { label: "Reports", icon: BarChart3 },
  { label: "Staff Access", icon: Users },
  { label: "Settings", icon: Settings },
];

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => `${(index / Math.max(1, values.length - 1)) * 120},${34 - (value / max) * 28}`).join(" ");
  return <svg className="mq-dm-sparkline" viewBox="0 0 120 36" preserveAspectRatio="none"><polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ActivityMockChart() {
  const width = 760;
  const height = 250;
  const left = 46;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const base = height - bottom;
  const max = Math.max(1, ...activitySeries.flatMap((point) => [point.scans, point.orders]));
  const x = (index: number) => left + (index / Math.max(1, activitySeries.length - 1)) * (width - left - right);
  const y = (value: number) => top + (1 - value / max) * (base - top);
  const line = (key: "scans" | "orders") => activitySeries.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)} ${y(point[key]).toFixed(2)}`).join(" ");
  const area = (key: "scans" | "orders") => `${line(key)} L${x(activitySeries.length - 1)} ${base} L${x(0)} ${base} Z`;
  const labelIndexes = [0, Math.floor((activitySeries.length - 1) * 0.33), Math.floor((activitySeries.length - 1) * 0.66), activitySeries.length - 1];
  return (
    <div className="mq-dm-chart">
      <div className="mq-dm-chart__legend"><span><i className="is-violet" /> Scans</span><span><i className="is-teal" /> Orders</span><small>Sample activity</small></div>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="mq-mock-scan-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6c5ce7" stopOpacity=".24" /><stop offset="100%" stopColor="#6c5ce7" stopOpacity="0" /></linearGradient>
          <linearGradient id="mq-mock-order-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20b8a6" stopOpacity=".16" /><stop offset="100%" stopColor="#20b8a6" stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((step) => {
          const lineY = top + (step / 4) * (base - top);
          return <g key={step}><line x1={left} x2={width - right} y1={lineY} y2={lineY} className="mq-dm-chart__grid" /><text x={left - 9} y={lineY + 4} textAnchor="end" className="mq-dm-chart__axis">{formatNumber(Math.round(max * (1 - step / 4)))}</text></g>;
        })}
        <path d={area("scans")} fill="url(#mq-mock-scan-fill)" />
        <path d={area("orders")} fill="url(#mq-mock-order-fill)" />
        <path d={line("scans")} className="mq-dm-chart__line mq-dm-chart__line--scans" />
        <path d={line("orders")} className="mq-dm-chart__line mq-dm-chart__line--orders" />
        {labelIndexes.map((index) => <text key={index} x={x(index)} y={height - 10} textAnchor={index === 0 ? "start" : index === activitySeries.length - 1 ? "end" : "middle"} className="mq-dm-chart__axis">{activitySeries[index]?.label}</text>)}
      </svg>
    </div>
  );
}

function ChannelMixMock() {
  const total = channelMix.reduce((sum, item) => sum + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="mq-dm-donut">
      <svg viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#edf0f7" strokeWidth="15" />
        {channelMix.map((item) => {
          const fraction = item.value / total;
          const dash = `${fraction * circumference} ${circumference}`;
          const currentOffset = offset;
          offset += fraction;
          return <circle key={item.label} cx="70" cy="70" r={radius} fill="none" stroke={item.color} strokeWidth="15" strokeDasharray={dash} strokeDashoffset={-currentOffset * circumference} transform="rotate(-90 70 70)" />;
        })}
        <text x="70" y="66" textAnchor="middle" className="mq-dm-donut__total">{formatNumber(total)}</text>
        <text x="70" y="83" textAnchor="middle" className="mq-dm-donut__caption">Scans</text>
      </svg>
      <div className="mq-dm-donut__legend">
        {channelMix.map((item) => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><b>{formatNumber(item.value)}</b><small>{Math.round((item.value / total) * 100)}%</small></div>)}
      </div>
    </div>
  );
}

export function DashboardMockup() {
  const business = showcaseBusiness;
  const mark = business.heroImageUrl;
  const orderValue = formatPeso(demo.orders.reduce((sum, order) => sum + order.total, 0));
  const metrics = [
    { label: "Guest scans", value: formatNumber(demo.metrics.scans), delta: "+24%", footer: "QR and NFC destinations", icon: QrCode, tone: "violet", color: "#6c5ce7", trend: activitySeries.map((point) => point.scans) },
    { label: "Orders", value: formatNumber(demo.metrics.orders), delta: "+18%", footer: `${orderValue} order value`, icon: ShoppingBag, tone: "blue", color: "#3b82f6", trend: activitySeries.map((point) => point.orders) },
    { label: "Bookings", value: formatNumber(demo.metrics.bookings), delta: "+32%", footer: "Guest service requests", icon: CalendarDays, tone: "amber", color: "#f4b942", trend: activitySeries.map((point) => point.bookings) },
    { label: "Feedback", value: formatNumber(demo.metrics.reviews), delta: "+20%", footer: "Reviews and private inquiries", icon: Star, tone: "teal", color: "#20b8a6", trend: activitySeries.map((point) => point.feedback) },
  ];
  const recent = [
    { icon: ShoppingBag, title: "New order #ORD-1247", note: "Awaiting payment verification", time: "2 min ago", tone: "violet" },
    { icon: CalendarDays, title: "Booking request · Island tour", note: "pending", time: "5 min ago", tone: "amber" },
    { icon: Star, title: "New guest feedback", note: "Sample workspace", time: "8 min ago", tone: "teal" },
    { icon: QrCode, title: "NFC tap received", note: "table-01", time: "12 min ago", tone: "blue" },
  ];
  return (
    <div className="mq-dashboard-mock" aria-hidden="true">
      <aside className="mq-dm-sidebar">
        <div className="mq-dm-brand"><MerqatoLogo light /></div>
        <div className="mq-dm-business"><img src={mark} alt="" /><span><b>{business.name}</b><small>{business.category}</small></span><ChevronDown /></div>
        <nav className="mq-dm-nav">{navItems.map(({ label, icon: Icon, active }) => <span key={label} className={active ? "is-active" : ""}><Icon />{label}</span>)}</nav>
        <div className="mq-dm-sidebar__bottom"><span><Store /> View guest hub</span></div>
      </aside>
      <div className="mq-dm-main">
        <header className="mq-dm-topbar">
          <div className="mq-dm-topbar__business"><img src={mark} alt="" /><span><b>{business.name} <i>Published</i></b><small>{business.category} · {business.location}</small></span></div>
          <div className="mq-dm-topbar__actions"><span><BarChart3 /> View reports</span><Bell /><img src={mark} alt="" /></div>
        </header>
        <div className="mq-dm-content">
          <div className="mq-dm-heading"><div><small>OWNER WORKSPACE / OVERVIEW</small><h2>Overview</h2></div><span className="mq-dm-live"><i /> Live workspace</span></div>
          <div className="mq-dm-intro">
            <div><small>COMMAND CENTER</small><h3>Your business, at a glance.</h3><p>Track guest interest, orders and service demand without digging through activity lists.</p></div>
            <span className="mq-dm-sample"><i /> Sample workspace</span>
          </div>
          <div className="mq-dm-metrics">
            {metrics.map(({ label, value, delta, footer, icon: Icon, tone, color, trend }) => (
              <article key={label} className={`mq-dm-metric mq-dm-metric--${tone}`}>
                <div className="mq-dm-metric__top"><span className="mq-dm-metric__icon"><Icon /></span><span className="mq-dm-metric__label">{label}</span><span className="mq-dm-metric__delta">{delta}</span></div>
                <div className="mq-dm-metric__value"><strong>{value}</strong><small>{footer}</small></div>
                <Sparkline values={trend} color={color} />
              </article>
            ))}
          </div>
          <div className="mq-dm-grid">
            <section className="mq-dm-panel mq-dm-activity">
              <header><div><small>PERFORMANCE</small><h4>Guest activity</h4></div><span className="mq-dm-select">Last 30 days <ChevronDown /></span></header>
              <ActivityMockChart />
            </section>
            <section className="mq-dm-panel mq-dm-channel">
              <header><div><small>DISCOVERY</small><h4>Channel mix</h4></div></header>
              <ChannelMixMock />
            </section>
          </div>
          <div className="mq-dm-grid mq-dm-grid--bottom">
            <section className="mq-dm-panel mq-dm-recent">
              <header><div><small>LATEST</small><h4>Recent activity</h4></div><span>View reports <ChevronRight /></span></header>
              <div className="mq-dm-table">
                {recent.map(({ icon: Icon, title, note, time, tone }) => (
                  <div key={title} className="mq-dm-table__row">
                    <span className={`mq-dm-table__icon is-${tone}`}><Icon /></span>
                    <div><b>{title}</b><small>{note}</small></div>
                    <time>{time}</time>
                  </div>
                ))}
              </div>
            </section>
            <section className="mq-dm-panel mq-dm-pipeline">
              <header><div><small>FULFILLMENT</small><h4>Order pipeline</h4></div><span>Manage <ChevronRight /></span></header>
              <div className="mq-dm-progress">
                {orderMix.map((item) => (
                  <div key={item.label}>
                    <div><span><i style={{ background: item.color }} />{item.label}</span><b>{item.value}</b></div>
                    <div className="mq-dm-progress__track"><span style={{ width: "62%", background: item.color }} /></div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GuestMockup() {
  const business = showcaseBusiness;
  const cards = [
    { label: "Menu & Order", image: showcaseCards.menu, icon: "♨" },
    { label: "Guest Services", image: showcaseCards.services, icon: "▱" },
    { label: "Tours & Activities", image: showcaseCards.tours, icon: "⌁" },
    { label: "Book a Service", image: showcaseCards.spa, icon: "✿" },
  ];
  return (
    <div className="mq-guest-mock" aria-hidden="true">
      <div className="mq-guest-mock__status"><span>9:41</span><span>● ● ●</span></div>
      <div className="mq-guest-mock__hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(4,24,35,.45), rgba(4,24,35,.08)), url(${business.heroImageUrl})` }}>
        <div className="mq-guest-mock__business"><PalmMark /><span><strong>{business.name}</strong><small>{business.category.toUpperCase()}</small></span></div>
        <span className="mq-guest-mock__language">◎ EN⌄</span>
        <h3>Welcome to<br />{business.name}</h3>
        <p>Beachfront bungalows, island flavours<br />and unhurried days.</p>
      </div>
      <div className="mq-guest-mock__cards">{cards.map((card) => <div key={card.label} style={{ backgroundImage: `linear-gradient(0deg, rgba(4,18,24,.72), transparent 70%), url(${card.image})` }}><span>{card.icon}</span><b>{card.label}</b><i>›</i></div>)}</div>
      <div className="mq-guest-mock__more"><strong>Everything else you need</strong><div>{["Payments", "Rewards & Offers", "Guest Wi-Fi", "Contact Reception", "Find Us", "Room Service"].map((label) => <span key={label}>{label}<i>›</i></span>)}</div></div>
      <div className="mq-guest-mock__footer"><PalmMark /><span>Stay connected with us</span><b>f &nbsp; ◎ &nbsp; ◉</b></div>
      <div className="mq-guest-mock__powered">▣ Powered by <b>Palawan Collective</b></div>
    </div>
  );
}

export default function DeviceShowcase() {
  return (
    <section className="mq-showcase" aria-label="Owner dashboard and guest experience preview">
      <div className="mq-showcase__glow" />
      <Link to={withDemo("/dashboard?demo=1", true)} className="mq-laptop" aria-label="Open the owner dashboard demo">
        <div className="mq-laptop__lid"><DashboardMockup /></div>
        <div className="mq-laptop__base"><span /></div>
      </Link>
      <Link to={withDemo("/g/cayo-coco-island-glamping?demo=1", true)} className="mq-tablet" aria-label="Open the guest experience demo">
        <div className="mq-tablet__frame"><GuestMockup /></div>
      </Link>
    </section>
  );
}
