import { Link } from "react-router-dom";
import {
  BarChart3, Bell, CalendarDays, ChevronDown, CircleDollarSign, LayoutDashboard,
  Menu as MenuIcon, MessageSquareText, QrCode, Settings, ShoppingBag, Star,
  WalletCards, Wifi,
} from "lucide-react";
import { createDemoData } from "../demo";
import { BusinessMark, MerqatoLogo, PalmMark } from "./Brand";
import { formatNumber, withDemo } from "../utils";

const demo = createDemoData();

const navItems = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "My Digital Hub", icon: QrCode },
  { label: "Menu & Catalog", icon: MenuIcon },
  { label: "Orders", icon: ShoppingBag },
  { label: "Bookings", icon: CalendarDays },
  { label: "Customers", icon: MessageSquareText },
  { label: "Payments", icon: WalletCards },
  { label: "Guest Wi-Fi", icon: Wifi },
  { label: "Promotions", icon: Star },
  { label: "QR & NFC", icon: QrCode },
  { label: "Reports", icon: BarChart3 },
  { label: "Settings", icon: Settings },
];

export function DashboardMockup() {
  const metrics = [
    { label: "QR Scans", value: demo.metrics.scans, change: "24%", icon: QrCode },
    { label: "Orders", value: demo.metrics.orders, change: "18%", icon: ShoppingBag },
    { label: "Bookings", value: demo.metrics.bookings, change: "32%", icon: CalendarDays },
    { label: "Reviews", value: demo.metrics.reviews, change: "20%", icon: Star },
  ];
  return (
    <div className="mq-dashboard-mock" aria-hidden="true">
      <aside className="mq-dashboard-mock__sidebar">
        <div className="mq-dashboard-mock__brand"><MerqatoLogo light compact /><span>MerQato <b>One</b></span></div>
        <div className="mq-dashboard-mock__business"><BusinessMark image={demo.business?.heroImageUrl} name="The Island Escape" /><span><b>The Island Escape</b><small>Resort & Restaurant</small></span><ChevronDown /></div>
        <nav>{navItems.map(({ label, icon: Icon, active }) => <span key={label} className={active ? "is-active" : ""}><Icon />{label}</span>)}</nav>
        <div className="mq-dashboard-mock__profile"><BusinessMark image={demo.business?.heroImageUrl} name="Maria" /><span><b>Maria Santos</b><small><i /> Online</small></span></div>
      </aside>
      <div className="mq-dashboard-mock__main">
        <header><div><BusinessMark image={demo.business?.heroImageUrl} name="The Island Escape" /><span><strong>The Island Escape <i>Published</i></strong><small>Resort & Restaurant · San Vicente, Palawan</small></span></div><div className="mq-dashboard-mock__tools"><span>Last 30 Days <ChevronDown /></span><Bell /><BusinessMark image={demo.business?.heroImageUrl} name="Maria" /></div></header>
        <div className="mq-dashboard-mock__content">
          <div className="mq-dashboard-mock__metrics">{metrics.map(({ label, value, change, icon: Icon }) => <div key={label}><span className="mq-metric-icon"><Icon /></span><small>{label}</small><strong>{formatNumber(value)}</strong><em>↗ {change}</em><svg viewBox="0 0 120 28" preserveAspectRatio="none"><path d="M1 23 C15 20 18 24 29 18 S45 21 55 14 S72 18 82 10 S100 13 119 3" /></svg></div>)}</div>
          <div className="mq-dashboard-mock__grid">
            <section className="mq-mock-panel mq-activity-chart"><div className="mq-mock-panel__head"><strong>Guest Activity</strong><span><i className="blue" /> Scans <i className="red" /> Orders</span></div><svg viewBox="0 0 360 145" preserveAspectRatio="none"><g className="mq-chart-grid"><path d="M28 20H350M28 55H350M28 90H350M28 125H350" /></g><path className="mq-chart-line mq-chart-line--blue" d="M30 110 C50 80 62 102 82 72 S112 88 132 52 S165 82 184 44 S215 62 236 30 S268 52 288 20 S320 34 348 10" /><path className="mq-chart-line mq-chart-line--red" d="M30 126 C52 98 68 120 88 92 S120 112 140 80 S172 100 192 72 S224 88 244 62 S276 82 296 54 S326 66 348 42" /></svg><div className="mq-chart-labels"><span>Nov 10</span><span>Nov 17</span><span>Nov 24</span><span>Dec 1</span></div></section>
            <section className="mq-mock-panel mq-recent"><div className="mq-mock-panel__head"><strong>Recent Activity</strong><span>View All →</span></div>{[
              { icon: ShoppingBag, title: "New order #ORD-1247", note: "2 items · Table 12", time: "2 min ago", color: "blue" },
              { icon: CalendarDays, title: "Booking request #BK-312", note: "", time: "5 min ago", color: "gold" },
              { icon: Star, title: "New review", note: "★★★★★", time: "8 min ago", color: "gold" },
              { icon: CircleDollarSign, title: "Payment awaiting verification", note: "GCash · ₱2,410", time: "12 min ago", color: "green" },
              { icon: MessageSquareText, title: "New loyalty member", note: "", time: "15 min ago", color: "purple" },
            ].map(({ icon: Icon, title, note, time, color }, index) => <div key={index}><span className={`mq-recent__icon ${color}`}><Icon /></span><p><b>{title}</b><small>{note}</small></p><time>{time}</time></div>)}</section>
          </div>
          <section className="mq-mock-panel mq-quick"><div className="mq-mock-panel__head"><strong>Quick Actions</strong><span>⌄</span></div><div>{[
            { icon: MenuIcon, label: "Edit Menu" }, { icon: CalendarDays, label: "Manage Bookings" }, { icon: MessageSquareText, label: "Update Promotions" }, { icon: WalletCards, label: "View Payments" }, { icon: QrCode, label: "QR & NFC Setup" }, { icon: Star, label: "Check Reviews" },
          ].map(({ icon: Icon, label }) => <span key={label}><Icon /><small>{label}</small></span>)}</div></section>
        </div>
      </div>
    </div>
  );
}

export function GuestMockup({ phone = false }: { phone?: boolean }) {
  const business = demo.business!;
  const cards = [
    { label: "Menu & Order", image: "/images/merqato/menu-lobster.jpg", icon: "♨" },
    { label: "Guest Services", image: "/images/merqato/guest-services.jpg", icon: "▱" },
    { label: "Tours & Activities", image: "/images/merqato/tours-lagoon.jpg", icon: "⌁" },
    { label: "Book a Service", image: "/images/merqato/spa-service.jpg", icon: "✿" },
  ];
  return (
    <div className={`mq-guest-mock ${phone ? "mq-guest-mock--phone" : ""}`} aria-hidden="true">
      <div className="mq-guest-mock__status"><span>9:41</span><span>● ● ●</span></div>
      <div className="mq-guest-mock__hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(4,24,35,.35), rgba(4,24,35,.05)), url(${business.heroImageUrl})` }}>
        <div className="mq-guest-mock__business"><PalmMark /><span><strong>The Island Escape</strong><small>RESORT & RESTAURANT</small></span></div>
        <span className="mq-guest-mock__language">◎ EN⌄</span>
        <h3>Welcome to<br />The Island Escape</h3>
        <p>Your stay, dining and island experience —<br />all in one place.</p>
      </div>
      <div className="mq-guest-mock__cards">{cards.map((card) => <div key={card.label} style={{ backgroundImage: `linear-gradient(0deg, rgba(4,18,24,.72), transparent 70%), url(${card.image})` }}><span>{card.icon}</span><b>{card.label}</b><i>›</i></div>)}</div>
      <div className="mq-guest-mock__more"><strong>Everything else you need</strong><div>{["Payments", "Rewards & Offers", "Guest Wi-Fi", "Contact Reception", "Google Reviews", "Find Us"].map((label) => <span key={label}>{label}<i>›</i></span>)}</div></div>
      <div className="mq-guest-mock__footer"><PalmMark /><span>Stay connected with us</span><b>f &nbsp; ◎ &nbsp; ◉</b></div>
      <div className="mq-guest-mock__powered">▣ Powered by <b>MerQato One</b></div>
    </div>
  );
}

export default function DeviceShowcase() {
  return (
    <section className="mq-showcase" aria-label="MerQato One guest and owner experiences">
      <div className="mq-showcase__glow" />
      <Link to={withDemo("/dashboard?demo=1", true)} className="mq-laptop" aria-label="Open the MerQato owner dashboard demo">
        <div className="mq-laptop__lid"><DashboardMockup /></div>
        <div className="mq-laptop__base"><span /></div>
      </Link>
      <Link to={withDemo("/g/island-escape?demo=1", true)} className="mq-tablet" aria-label="Open The Island Escape guest demo">
        <div className="mq-tablet__frame"><GuestMockup /></div>
      </Link>
      <Link to={withDemo("/g/island-escape?demo=1", true)} className="mq-phone" aria-label="Open the mobile guest experience demo">
        <div className="mq-phone__frame"><div className="mq-phone__island" /><GuestMockup phone /></div>
      </Link>
      <div className="mq-showcase__caption"><span>ONE SCAN</span><strong>A complete experience.</strong></div>
    </section>
  );
}
