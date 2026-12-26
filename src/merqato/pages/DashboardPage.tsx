import { useCallback, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, BedDouble, Bell, BellOff, Bot, Boxes, CalendarDays, ChevronDown, CircleAlert, EyeOff, LayoutDashboard,
  KeyRound, Menu, MessageSquareText, QrCode, Settings, ShoppingBag, Smartphone, Star, Store,
  Users, WalletCards, Wifi, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import AccountMenu from "../components/AccountMenu";
import { BusinessMark, MerqatoLogo } from "../components/Brand";
import DashboardSections from "../components/DashboardSections";
import DemoBar from "../components/DemoBar";
import GuestPreview from "../components/GuestPreview";
import Popover from "../components/Popover";
import SignIn from "../components/SignIn";
import { useArrivals } from "../components/useArrivals";
import { GUEST_PREVIEW, relativeTime, withDemo } from "../utils";
import { BUILD_OPEN_ACCESS } from "../buildMode";

/** The sections in the order an owner works: today's guests first, then what guests see, then running the business. */
const nav = [
  { heading: "Every day", items: [
    { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
    { label: "Orders", path: "/dashboard/orders", icon: ShoppingBag },
    { label: "Bookings", path: "/dashboard/bookings", icon: CalendarDays },
    { label: "Feedback & Loyalty", path: "/dashboard/feedback", icon: MessageSquareText },
  ] },
  { heading: "Your guest page", items: [
    { label: "My Digital Hub", path: "/dashboard/hub", icon: Store },
    { label: "Menu & Catalog", path: "/dashboard/menu", icon: Menu },
    { label: "Rooms & Rates", path: "/dashboard/rooms", icon: BedDouble },
    { label: "Promotions", path: "/dashboard/promotions", icon: Star },
    { label: "Payments", path: "/dashboard/payments", icon: WalletCards },
    { label: "Guest Wi-Fi", path: "/dashboard/wifi", icon: Wifi },
    { label: "QR & NFC", path: "/dashboard/tags", icon: QrCode },
  ] },
  { heading: "Your business", items: [
    { label: "AI Agent", path: "/dashboard/agent", icon: Bot },
    { label: "Guest Passes", path: "/dashboard/passes", icon: KeyRound },
    { label: "Reports", path: "/dashboard/reports", icon: BarChart3 },
    { label: "Stock & Supplies", path: "/dashboard/inventory", icon: Boxes },
    { label: "Staff Access", path: "/dashboard/staff", icon: Users },
    { label: "Settings", path: "/dashboard/settings", icon: Settings },
  ] },
];
const sections = nav.flatMap((group) => group.items);

const signInArt = {
  eyebrow: "YOUR BUSINESS, TOGETHER",
  title: <>Everything your business needs.<br /><em>One clear view.</em></>,
  copy: "Your guest page, orders, bookings and sales, all in one place.",
  foot: "Built for Palawan · Designed for every business",
};

export default function DashboardPage() {
  const { mode, state, error, authenticated, user, data, startDemo, startLive, refresh, signOut } = useWorkspace();
  const invited = new URLSearchParams(useLocation().search).has("invite");

  if (mode === "live" && !authenticated && state !== "loading" && state !== "error") {
    if (invited) return <SignIn key="invited" eyebrow="STAFF INVITATION" title="Join your team" copy="Use the email address your invitation was made for." art={signInArt} newLogin="first" onSignedIn={refresh} />;
    return <SignIn key="owner" eyebrow="OWNERS & STAFF" title="Welcome back" copy="Sign in to manage your business." art={signInArt} onSignedIn={refresh}>
      <div className="mq-auth-divider"><span>New to MerQato One?</span></div>
      <Link className="mq-secondary-button" to="/onboarding">Create an account for your business</Link>
      <button type="button" className="mq-text-button" onClick={startDemo}>See the Cayo Coco demo</button>
    </SignIn>;
  }

  if (state === "loading") return <div className="mq-dashboard-loading" role="status"><MerqatoLogo /><span className="mq-modern-loading-spinner" aria-hidden="true" /><p>Loading your dashboard…</p></div>;
  if (state === "error") return <div className="mq-dashboard-loading" role="alert"><CircleAlert /><h1>{invited ? "We couldn’t use this invitation" : "We couldn’t load the dashboard"}</h1><p>{error}</p><button className="mq-secondary-button" onClick={() => window.location.reload()}>Try again</button>{invited && <><button onClick={() => void signOut()}>Sign in with another email address</button><Link to="/dashboard">Go to your own dashboard</Link></>}</div>;
  if (state === "onboarding" || (authenticated && !data.business)) {
    return <div className="mq-dashboard-loading"><Store /><h1>Let’s create your digital home</h1><p>{!user?.noLogin && "Your login is ready. "}Set up your first business to continue.</p><Link className="mq-primary-button" to="/onboarding">Create a business</Link>{user?.master && <Link to="/master-admin">Go to master admin</Link>}{mode === "demo" ? !BUILD_OPEN_ACCESS && <button onClick={startLive}>Exit demo</button> : !user?.noLogin && <button onClick={() => void signOut()}>Sign out</button>}</div>;
  }
  return <DashboardShell />;
}

/** The dashboard pages behind a part of the guest page, with the switches in My Digital Hub that show it. */
const GUEST_PARTS: Record<string, string[]> = { menu: ["menu"], bookings: ["bookings", "tours", "spa"], promotions: ["promotions"], payments: ["payments"], wifi: ["wifi"], feedback: ["feedback"] };

function HiddenFromGuests({ section }: { section: string }) {
  const { data, updateBusiness } = useWorkspace();
  const { features } = data.business!;
  const parts = GUEST_PARTS[section];
  if (!parts || parts.some((part) => features.includes(part))) return null;
  const show = async () => {
    try { await updateBusiness({ features: [...features, parts[0]] }); toast.success("It is on your guest page now"); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update your guest page"); }
  };
  return <div className="mq-hidden-note"><EyeOff /><p>Guests do not see this. It is switched off on your guest page.</p><button className="mq-secondary-button" onClick={() => void show()}>Show it to guests</button></div>;
}

/** DashboardShell - renders the main dashboard with sidebar and content. Cache-bust: 2026.12.26.05 */
function DashboardShell() {
  const { data, ownerBusinesses, mode, user, signOut, selectBusiness } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closePreview = useCallback(() => navigate(location.pathname + location.search, { replace: true }), [navigate, location.pathname, location.search]);
  const business = data.business!;
  const demo = mode === "demo";
  const several = ownerBusinesses.length > 1;
  const link = (path: string) => withDemo(path, demo);
  const section = location.pathname.replace(/^\/dashboard\/?/, "") || "overview";
  const current = sections.find((item) => item.path === `/dashboard/${section}`) || sections[0];
  const pendingOrders = data.orders.filter((order) => order.orderStatus === "pending").length;
  const { latest, unseen, markSeen, sound, toggleSound } = useArrivals();
  // Where nobody signs in, the corner names the owner, as he will see it himself.
  const owner = data.staff.find((member) => member.role === "owner");
  const person = user?.noLogin && owner ? { ...user, name: owner.name, email: owner.email } : user;

  return <div className="mq-dashboard">
    {mobileOpen && <button className="mq-dashboard-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`mq-dashboard-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <div className="mq-dashboard-sidebar__top"><Link to={link("/dashboard")}><MerqatoLogo light /></Link><button onClick={() => setMobileOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="mq-business-switcher">
        <BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} />
        <div><strong>{business.name}</strong>{several && <small>Switch business</small>}</div>
        {several && <><ChevronDown /><select aria-label="Switch business" value={business.id} onChange={(event) => selectBusiness(event.target.value)}>{ownerBusinesses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></>}
      </div>
      <nav className="mq-dashboard-nav" aria-label="Owner dashboard">{nav.map(({ heading, items }) => <div key={heading} role="group" aria-label={heading}>
        <p>{heading}</p>
        {items.map(({ label, path, icon: Icon }) => <Link key={path} to={link(path)} className={current.path === path ? "is-active" : ""} aria-current={current.path === path ? "page" : undefined} onClick={() => setMobileOpen(false)}><Icon /><span>{label}</span>{label === "Orders" && pendingOrders > 0 && <i>{pendingOrders}</i>}</Link>)}
      </div>)}</nav>
    </aside>
    <div className="mq-dashboard-main">
      <DemoBar />
      <header className="mq-dashboard-topbar">
        <button className="mq-dashboard-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu /></button>
        <div className="mq-dashboard-topbar__business"><BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} /><div><strong>{business.name} <span className={business.published ? "mq-published" : "mq-draft"}>{business.published ? "Published" : "Draft"}</span></strong><small>{business.category} · {business.location}</small></div></div>
        <div className="mq-dashboard-topbar__actions">
          <Link to={link("/dashboard/reports")} className="mq-dashboard-report-shortcut"><BarChart3 /><span>View reports</span></Link>
          <Popover label={unseen ? `From your guests, ${unseen} new` : "From your guests"} buttonClassName="mq-icon-button" button={<><Bell />{unseen > 0 && <i />}</>} className="mq-notifications" onOpen={markSeen}>
            <strong>From your guests</strong>
            {latest.map((item) => <Link key={item.id} to={link(item.page)}><span /><p><b>{item.title}</b><small>{item.note}</small></p><time>{relativeTime(item.time)}</time></Link>)}
            {!latest.length && <p>Orders, requests and feedback show here as they come in.</p>}
            <button type="button" onClick={(event) => { event.stopPropagation(); toggleSound(); }}>{sound ? <Bell /> : <BellOff />}{sound ? "Sound is on" : "Sound is off"}</button>
          </Popover>
          {person && <AccountMenu user={person} onSignOut={() => void signOut()}>
            {person.master && <Link to="/master-admin">Master admin</Link>}
            <Link to="/onboarding">Add another business</Link>
          </AccountMenu>}
        </div>
      </header>
      <main className="mq-dashboard-content"><div className="mq-dashboard-content__heading"><h1>{current.label}</h1><Link to={link(location.pathname + GUEST_PREVIEW)} className="mq-secondary-button"><Smartphone /> View guest page</Link></div><HiddenFromGuests section={section} /><DashboardSections section={section} /></main>
    </div>
    {location.hash === GUEST_PREVIEW && <GuestPreview onClose={closePreview} />}
  </div>;
}
