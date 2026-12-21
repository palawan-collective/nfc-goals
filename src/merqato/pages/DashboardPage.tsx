import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BarChart3, BedDouble, Bell, Boxes, CalendarDays, ChevronDown, CircleAlert, LayoutDashboard,
  LogOut, Menu, MessageSquareText, QrCode, Settings, ShoppingBag, Star, Store,
  UserRound, Users, WalletCards, Wifi, X,
} from "lucide-react";
import { useWorkspace } from "../WorkspaceContext";
import { BusinessMark, MerqatoLogo, PalmMark } from "../components/Brand";
import DashboardSections from "../components/DashboardSections";
import { withDemo } from "../utils";
import { BUILD_OPEN_ACCESS } from "../buildMode";
import * as live from "../live";

const nav = [
  { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { label: "My Digital Hub", path: "/dashboard/hub", icon: QrCode },
  { label: "Menu & Catalog", path: "/dashboard/menu", icon: Menu },
  { label: "Stock & Supplies", path: "/dashboard/inventory", icon: Boxes },
  { label: "Orders", path: "/dashboard/orders", icon: ShoppingBag },
  { label: "Bookings", path: "/dashboard/bookings", icon: CalendarDays },
  { label: "Rooms & Rates", path: "/dashboard/rooms", icon: BedDouble },
  { label: "Inquiries", path: "/dashboard/inquiries", icon: MessageSquareText },
  { label: "Payments", path: "/dashboard/payments", icon: WalletCards },
  { label: "Guest Wi-Fi", path: "/dashboard/wifi", icon: Wifi },
  { label: "Promotions", path: "/dashboard/promotions", icon: Star },
  { label: "Feedback & Loyalty", path: "/dashboard/feedback", icon: Star },
  { label: "QR & NFC", path: "/dashboard/tags", icon: QrCode },
  { label: "Reports", path: "/dashboard/reports", icon: BarChart3 },
  { label: "Staff Access", path: "/dashboard/staff", icon: Users },
  { label: "Settings", path: "/dashboard/settings", icon: Settings },
];

export default function DashboardPage() {
  const { mode, state, error, authenticated, data, signIn, startDemo, startLive, refresh } = useWorkspace();
  const location = useLocation();
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  if (mode === "live" && state === "unauthenticated") {
    const inviteRequested = Boolean(new URLSearchParams(location.search).get("invite"));
    const submit = async (event: FormEvent) => {
      event.preventDefault();
      setBusy(true);
      setFormError("");
      try {
        if (authMode === "signup") {
          await live.signUp(ownerName, email, password);
          await refresh();
        } else {
          await signIn(email, password);
        }
      } catch (cause) {
        setFormError(cause instanceof Error ? cause.message : "Unable to sign in.");
      } finally {
        setBusy(false);
      }
    };
    return <div className="mq-auth-page">
      <div className="mq-auth-art"><Link to="/"><MerqatoLogo light /></Link><div><PalmMark /><p className="mq-eyebrow">YOUR BUSINESS, TOGETHER</p><h1>Everything your business needs.<br /><em>One clear view.</em></h1><p>Manage your digital hub, guests and daily activity from one secure workspace.</p></div><span>Built for Palawan · Designed for every business</span></div>
      <div className="mq-auth-form-wrap"><form className="mq-auth-form" onSubmit={submit}>
        <MerqatoLogo /><p className="mq-eyebrow">OWNER & STAFF ACCESS</p>
        <h2>{authMode === "signup" ? "Create your account" : "Welcome back"}</h2>
        <p>{inviteRequested ? "Sign in or create an account to accept your workspace invitation." : "Sign in to manage your MerQato One workspace."}</p>
        {authMode === "signup" && <label>Full name<input required value={ownerName} onChange={(event) => setOwnerName(event.target.value)} placeholder="Full name" /></label>}
        <label>Email address<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@business.com" /></label>
        <label>Password<input required minLength={authMode === "signup" ? 8 : undefined} type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={authMode === "signup" ? "At least 8 characters" : "Your password"} /></label>
        {formError && <p className="mq-form-error">{formError}</p>}
        <button className="mq-primary-button" disabled={busy}>{busy ? "Please wait…" : authMode === "signup" ? "Create account" : "Sign in securely"}</button>
        <button type="button" className="mq-text-button" onClick={() => { setAuthMode((current) => current === "signin" ? "signup" : "signin"); setFormError(""); }}>{authMode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}</button>
        <div className="mq-auth-divider"><span>or explore first</span></div>
        <button type="button" className="mq-secondary-button" onClick={startDemo}>Open the demo workspace</button>
        <p className="mq-auth-note">Demo changes stay in this browser. Live workspaces require an authorized account.</p>
        {!inviteRequested && <Link to="/onboarding">New to MerQato One? Create your business</Link>}
      </form></div>
    </div>;
  }

  if (state === "loading") return <div className="mq-dashboard-loading" role="status"><MerqatoLogo /><span className="mq-modern-loading-spinner" aria-hidden="true" /><p>Loading your workspace…</p></div>;
  if (state === "error") return <div className="mq-dashboard-loading" role="alert"><CircleAlert /><h1>We couldn’t load the dashboard</h1><p>{error}</p><button className="mq-secondary-button" onClick={() => window.location.reload()}>Try again</button></div>;
  if (state === "onboarding" || (authenticated && !data.business)) {
    return <div className="mq-dashboard-loading"><Store /><h1>Let’s create your digital home</h1><p>Your account is ready. Set up your first MerQato One business to continue.</p><Link className="mq-primary-button" to="/onboarding">Create a business</Link>{mode === "demo" && !BUILD_OPEN_ACCESS && <button onClick={startLive}>Use live sign in</button>}</div>;
  }
  if (!authenticated && mode === "live") return <div className="mq-dashboard-loading"><UserRound /><h1>Sign in required</h1><Link to="/dashboard">Go to sign in</Link></div>;
  return <DashboardShell />;
}

function DashboardShell() {
  const { data, ownerBusinesses, mode, signOut, startLive, selectBusiness } = useWorkspace();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const business = data.business!;
  const demo = mode === "demo";
  const link = (path: string) => {
    const target = withDemo(path, demo);
    const selectedBusiness = new URLSearchParams(location.search).get("business");
    if (!selectedBusiness || !path.startsWith("/dashboard")) return target;
    const [targetPath, hash = ""] = target.split("#");
    const [pathname, query = ""] = targetPath.split("?");
    const params = new URLSearchParams(query);
    params.set("business", selectedBusiness);
    return `${pathname}?${params.toString()}${hash ? `#${hash}` : ""}`;
  };
  const section = location.pathname.replace(/^\/dashboard\/?/, "") || "overview";
  const current = nav.find((item) => item.path === `/dashboard/${section}`) || nav[0];
  const recent = [
    ...data.orders.slice(0, 3).map((order) => ({ id: order.id, title: `New order ${order.reference}`, note: order.paymentStatus === "paid" ? "Payment confirmed" : "Payment pending verification", time: order.createdAt })),
    ...data.bookings.slice(0, 3).map((booking) => ({ id: booking.id, title: `Booking request · ${booking.service}`, note: booking.status, time: booking.createdAt })),
    ...data.feedback.slice(0, 2).map((item) => ({ id: item.id, title: "New customer feedback", note: `${item.rating} stars · ${item.isPrivate ? "Private" : "Public"}`, time: item.createdAt })),
  ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 5);

  return <div className="mq-dashboard">
    {mobileOpen && <button className="mq-dashboard-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`mq-dashboard-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <div className="mq-dashboard-sidebar__top"><Link to={link("/dashboard")}><MerqatoLogo light /></Link><button onClick={() => setMobileOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="mq-business-switcher"><BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} /><div><strong>{business.name}</strong><select aria-label="Switch business" value={business.id} onChange={(event) => selectBusiness(event.target.value)}>{ownerBusinesses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}{!ownerBusinesses.length && <option value={business.id}>{business.name}</option>}</select></div><ChevronDown /></div><Link to={link("/onboarding")} className="mq-new-business-link">+ New business</Link>
      <nav className="mq-dashboard-nav" aria-label="Owner dashboard">{nav.map(({ label, path, icon: Icon }) => <Link key={path} to={link(path)} className={current.path === path ? "is-active" : ""} onClick={() => setMobileOpen(false)}><Icon /><span>{label}</span>{label === "Orders" && data.orders.filter((order) => order.orderStatus === "pending").length > 0 && <i>{data.orders.filter((order) => order.orderStatus === "pending").length}</i>}</Link>)}</nav>
      <div className="mq-sidebar-bottom"><Link to={link(`/g/${business.slug}`)} target="_blank"><Store /> View guest hub <span>↗</span></Link>{!BUILD_OPEN_ACCESS && <button onClick={async () => { if (demo) startLive(); else await signOut(); }}><LogOut /> {demo ? "Exit demo" : "Sign out"}</button>}</div>
    </aside>
    <div className="mq-dashboard-main">
      <header className="mq-dashboard-topbar"><button className="mq-dashboard-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu /></button><div className="mq-dashboard-topbar__business"><BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} /><div><strong>{business.name} <span className={business.published ? "mq-published" : "mq-draft"}>{business.published ? "Published" : "Draft"}</span></strong><small>{business.category} · {business.location}</small></div></div><div className="mq-dashboard-topbar__actions"><Link to={link("/dashboard/reports")} className="mq-dashboard-report-shortcut"><BarChart3 /><span>View reports</span></Link><div className="mq-popover-wrap"><button className="mq-icon-button" onClick={() => setNotificationsOpen((open) => !open)} aria-label="Notifications"><Bell />{recent.length > 0 && <i />}</button>{notificationsOpen && <div className="mq-popover mq-notifications"><strong>Recent activity</strong>{recent.map((item) => <div key={item.id}><span /><p><b>{item.title}</b><small>{item.note}</small></p><time>{new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div>)}</div>}</div><div className="mq-popover-wrap"><button className="mq-avatar-button" onClick={() => setProfileOpen((open) => !open)}><BusinessMark image={business.logoUrl || business.heroImageUrl} name="Owner" /><ChevronDown /></button>{profileOpen && <div className="mq-popover mq-profile-menu"><strong>{business.name}</strong><span>{BUILD_OPEN_ACCESS ? "Build workspace" : demo ? "Demo workspace" : "Authorized staff workspace"}</span><Link to={link("/dashboard/settings")}>Workspace settings</Link>{!BUILD_OPEN_ACCESS && (demo ? <button onClick={startLive}>Use live sign in</button> : <button onClick={() => void signOut()}>Sign out</button>)}</div>}</div></div></header>
      <main className="mq-dashboard-content"><div className="mq-dashboard-content__heading"><div><p className="mq-eyebrow">OWNER WORKSPACE / {current.label.toUpperCase()}</p><h1>{current.label}</h1></div><Link to={link(`/g/${business.slug}`)} target="_blank" className="mq-secondary-button">View live guest page <span>↗</span></Link></div><DashboardSections section={section} /></main>
    </div>
  </div>;
}
