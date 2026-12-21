import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3, Building2, Check, CheckCircle2, ChevronRight, CircleDollarSign,
  Globe2, LayoutDashboard, LifeBuoy, Menu, QrCode, Settings, ShieldCheck,
  Store, Users, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { businessTemplates } from "../demo";
import { MerqatoLogo, PalmMark } from "../components/Brand";
import * as live from "../live";
import type { Business, BusinessTemplate, QrTag } from "../types";
import { formatNumber, formatPeso, relativeTime, withDemo } from "../utils";
import { EmptyState, SectionTitle, StatusBadge } from "../components/DashboardManagers";

type SupportTicket = { id: string; subject: string; message: string; status: string; createdAt: string };
type MasterState = { authenticated: boolean; master: boolean; businesses: Business[]; templates: BusinessTemplate[] };

const tabs = [
  { id: "overview", label: "Platform Overview", icon: LayoutDashboard },
  { id: "businesses", label: "Businesses", icon: Building2 },
  { id: "templates", label: "Templates & Features", icon: Store },
  { id: "inventory", label: "QR / NFC Inventory", icon: QrCode },
  { id: "activity", label: "Platform Activity", icon: BarChart3 },
  { id: "support", label: "Support", icon: LifeBuoy },
  { id: "hosting", label: "Hosting Settings", icon: Settings },
];

export default function MasterAdminPage() {
  const { mode, data, startDemo, updateBusiness } = useWorkspace();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [state, setState] = useState<MasterState>({ authenticated: mode === "demo", master: mode === "demo", businesses: mode === "demo" && data.business ? [data.business] : [], templates: businessTemplates });
  const [tags, setTags] = useState<QrTag[]>(mode === "demo" ? data.tags : []);
  const [orders, setOrders] = useState(mode === "demo" ? data.orders : []);
  const [support, setSupport] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(mode !== "demo");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [ticket, setTicket] = useState({ subject: "", message: "" });
  const [hosting, setHosting] = useState({ provider: "cloudflare", domain: "", config: "{}" });

  const load = useCallback(async () => {
    if (mode === "demo") {
      setState({ authenticated: true, master: true, businesses: data.business ? [data.business] : [], templates: businessTemplates });
      setTags(data.tags); setOrders(data.orders); setLoading(false); return;
    }
    setLoading(true); setError("");
    try {
      const result = await live.getMasterWorkspace();
      setState(result);
      if (result.master) {
        const operations = await live.getMasterOperations();
        setTags(operations.tags); setOrders(operations.orders); setSupport(operations.support);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load master administration"); }
    finally { setLoading(false); }
  }, [mode, data.business, data.tags, data.orders]);

  useEffect(() => { void load(); }, [load]);

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); setLoginBusy(true); setError("");
    try { await live.signIn(email, password); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Sign-in failed"); }
    finally { setLoginBusy(false); }
  };

  if (mode === "live" && !state.authenticated) return <MasterLogin email={email} password={password} setEmail={setEmail} setPassword={setPassword} busy={loginBusy} error={error} onSubmit={signIn} onDemo={() => { startDemo(); navigate("/master-admin?demo=1"); }} />;
  if (mode === "live" && state.authenticated && !state.master) return <div className="mq-master-denied"><ShieldCheck /><h1>Master access required</h1><p>This account does not have MerQato platform administrator permissions. Business owners should use their own dashboard.</p><Link to="/dashboard">Go to owner dashboard</Link></div>;
  if (loading) return <div className="mq-dashboard-loading"><MerqatoLogo /><span>Loading platform administration…</span></div>;
  if (error && !state.master) return <div className="mq-master-denied"><ShieldCheck /><h1>Unable to load administration</h1><p>{error}</p><button onClick={() => void load()}>Try again</button></div>;

  const businesses = state.businesses;
  const published = businesses.filter((business) => business.published).length;
  const toggleBusiness = async (business: Business) => {
    try {
      if (mode === "demo") {
        if (data.business?.id === business.id) await updateBusiness({ published: !business.published });
        setState((current) => ({ ...current, businesses: current.businesses.map((item) => item.id === business.id ? { ...item, published: !item.published } : item) }));
        toast.success("Demo business status updated");
      } else { await live.saveBusiness({ ...business, published: !business.published }); toast.success("Business status updated"); await load(); }
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update business"); }
  };
  const toggleTemplate = async (template: BusinessTemplate) => {
    try {
      if (mode === "demo") setState((current) => ({ ...current, templates: current.templates.map((item) => item.id === template.id ? { ...item, active: !item.active } : item) }));
      else { await live.saveTemplate({ ...template, active: !template.active }); await load(); }
      toast.success("Template updated");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update template"); }
  };
  const createTicket = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (mode === "demo") setSupport((current) => [{ id: `demo-${Date.now()}`, ...ticket, status: "open", createdAt: new Date().toISOString() }, ...current]);
      else { await live.createSupportTicket(ticket.subject, ticket.message); await load(); }
      setTicket({ subject: "", message: "" }); toast.success("Support ticket created");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to create ticket"); }
  };
  const updateTicket = async (id: string, status: string) => {
    if (mode === "demo") setSupport((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    else { await live.updateSupportTicket(id, status); await load(); }
  };
  const saveHosting = async (event: FormEvent) => {
    event.preventDefault();
    try { let config: Record<string, unknown> = {}; try { config = JSON.parse(hosting.config); } catch { toast.error("Hosting configuration must be valid JSON"); return; } if (mode === "live") await live.saveHostingSettings(null, hosting.provider, hosting.domain, config); toast.success("Hosting settings saved"); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save hosting settings"); }
  };

  return <div className="mq-master-admin">
    {mobileOpen && <button className="mq-dashboard-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
    <aside className={`mq-master-sidebar ${mobileOpen ? "is-open" : ""}`}><div className="mq-master-sidebar__brand"><Link to="/"><MerqatoLogo light /></Link><span>MASTER ADMIN</span><button onClick={() => setMobileOpen(false)}><X /></button></div><div className="mq-master-label"><ShieldCheck /><span><b>MerQato platform</b><small>Administration console</small></span></div><nav>{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? "is-active" : ""} onClick={() => { setTab(id); setMobileOpen(false); }}><Icon />{label}</button>)}</nav><div className="mq-master-sidebar__bottom"><Link to={withDemo("/dashboard", mode === "demo")}><Store /> Owner dashboard</Link><Link to="/"><Globe2 /> Public website</Link></div></aside>
    <div className="mq-master-main"><header className="mq-master-topbar"><button className="mq-dashboard-menu" onClick={() => setMobileOpen(true)}><Menu /></button><div><p className="mq-eyebrow">MERQATO ONE / ADMINISTRATION</p><h1>{tabs.find((item) => item.id === tab)?.label}</h1></div><span className="mq-master-account"><ShieldCheck /> Platform administrator</span></header><main className="mq-master-content">
      {tab === "overview" && <><div className="mq-metric-grid">{[{ label: "Businesses", value: businesses.length, icon: Building2 }, { label: "Published", value: published, icon: CheckCircle2 }, { label: "QR / NFC tags", value: tags.length, icon: QrCode }, { label: "Recent orders", value: orders.length, icon: CircleDollarSign }].map(({ label, value, icon: Icon }) => <article className="mq-metric-card" key={label}><div className="mq-metric-card__top"><span className="mq-metric-icon blue"><Icon /></span><small>{label}</small></div><strong>{formatNumber(value)}</strong></article>)}</div><div className="mq-master-overview-grid"><section className="mq-panel"><SectionTitle title="Business directory" description="Every tenant, with strict data separation." action={<button onClick={() => setTab("businesses")}>View all <ChevronRight /></button>} /><div className="mq-master-business-list">{businesses.slice(0, 5).map((business) => <div key={business.id}><span className="mq-business-avatar"><Store /></span><p><b>{business.name}</b><small>go.merqato.digital/{business.slug}</small></p><StatusBadge status={business.published ? "published" : "draft"} /><button onClick={() => void toggleBusiness(business)}>{business.published ? "Unpublish" : "Publish"}</button></div>)}{!businesses.length && <EmptyState title="No businesses yet" copy="Onboarded businesses will appear here." />}</div></section><section className="mq-panel mq-platform-health"><SectionTitle title="Platform safeguards" description="Built in from the start." /><div>{[[ShieldCheck, "Tenant-scoped API", "Business data is isolated by membership."], [CircleDollarSign, "Payment verification", "Manual payments never auto-confirm."], [Globe2, "Cloudflare deployment", "Workers, D1 and static assets on one platform."]].map(([Icon, title, copy]) => { const I = Icon as typeof ShieldCheck; return <div key={title as string}><I /><p><b>{title as string}</b><small>{copy as string}</small></p></div>; })}</div></section></div></>}
      {tab === "businesses" && <section className="mq-panel"><SectionTitle title="Businesses" description="Manage onboarding, visibility and tenant access." /><div className="mq-data-table mq-master-business-table"><div className="mq-data-table__head"><span>Business</span><span>Category</span><span>Permanent URL</span><span>Status</span><span>Actions</span></div>{businesses.map((business) => <div className="mq-data-table__row" key={business.id}><div><b>{business.name}</b><small>{business.location}</small></div><span>{business.category}</span><span>go.merqato.digital/{business.slug}</span><StatusBadge status={business.published ? "published" : "draft"} /><button className="mq-secondary-button" onClick={() => void toggleBusiness(business)}>{business.published ? "Unpublish" : "Publish"}</button></div>)}</div></section>}
      {tab === "templates" && <><SectionTitle title="Templates & Features" description="Starting points for every business category. Businesses can customize them freely." /><div className="mq-master-template-grid">{state.templates.map((template) => <article className="mq-master-template-card" key={template.id}><div><span><Store /></span><StatusBadge status={template.active ? "active" : "inactive"} /></div><h2>{template.name}</h2><p>{template.description}</p><small>{template.features.length} starting features</small><button className="mq-secondary-button" onClick={() => void toggleTemplate(template)}>{template.active ? "Deactivate" : "Activate"}</button></article>)}</div></>}
      {tab === "inventory" && <section className="mq-panel"><SectionTitle title="QR / NFC Inventory" description="Displays across every business, all pointing to permanent guest URLs." /><div className="mq-data-table"><div className="mq-data-table__head"><span>Display</span><span>Business</span><span>Tag key</span><span>Scans</span><span>Status</span></div>{tags.map((tag) => { const business = businesses.find((item) => item.id === tag.businessId); return <div className="mq-data-table__row" key={tag.id}><div><b>{tag.label}</b><small>{tag.location}</small></div><span>{business?.name || tag.businessId}</span><span>{tag.tagKey}</span><b>{formatNumber(tag.scanCount)}</b><StatusBadge status={tag.active ? "active" : "inactive"} /></div>; })}</div>{!tags.length && <EmptyState icon={<QrCode />} title="No tag inventory" copy="Business-created QR and NFC displays will appear here." />}</section>}
      {tab === "activity" && <div className="mq-report-grid"><section className="mq-panel"><SectionTitle title="Recent orders" description="Platform-wide order activity." /><div className="mq-report-list">{orders.slice(0, 12).map((order) => <div key={order.id}><span><CircleDollarSign /></span><p><b>{order.reference}</b><small>{order.customerName} · {formatPeso(order.total)}</small></p><StatusBadge status={order.paymentStatus} /></div>)}{!orders.length && <EmptyState title="No order activity" copy="Guest orders will appear here." />}</div></section><section className="mq-panel"><SectionTitle title="Platform notes" description="Operational checks for the master team." /><div className="mq-platform-notes"><p><CheckCircle2 /> Tenant policies enabled</p><p><CheckCircle2 /> Public order inserts restricted to pending</p><p><CheckCircle2 /> Payment confirmation restricted</p><p><CheckCircle2 /> Optional hosting settings only</p></div></section></div>}
      {tab === "support" && <div className="mq-support-layout"><section className="mq-panel"><SectionTitle title="Support inbox" description="Questions and onboarding requests from the platform team." /><div className="mq-support-list">{support.map((item) => <article key={item.id}><div><StatusBadge status={item.status} /><time>{relativeTime(item.createdAt)}</time></div><h3>{item.subject}</h3><p>{item.message}</p><select value={item.status} onChange={(event) => void updateTicket(item.id, event.target.value)}><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option></select></article>)}{!support.length && <EmptyState icon={<LifeBuoy />} title="Support inbox is clear" copy="New platform support requests will appear here." />}</div></section><form className="mq-panel mq-editor-form" onSubmit={createTicket}><h3>Create a support ticket</h3><p>Use this for internal platform follow-up.</p><label>Subject<input required value={ticket.subject} onChange={(event) => setTicket({ ...ticket, subject: event.target.value })} /></label><label>Message<textarea required value={ticket.message} onChange={(event) => setTicket({ ...ticket, message: event.target.value })} /></label><button className="mq-primary-button">Create ticket <LifeBuoy /></button></form></div>}
      {tab === "hosting" && <section className="mq-panel mq-hosting-panel"><SectionTitle title="Hosting settings" description="Cloudflare hosting configuration for this application." /><div className="mq-hosting-note"><Globe2 /><p><b>Cloudflare by design</b><span>Workers, D1 and R2 configuration stays on the server. Credentials and secrets must never be stored in the browser.</span></p></div><form className="mq-editor-form" onSubmit={saveHosting}><div className="mq-form-grid"><label>Provider<select value={hosting.provider} onChange={(event) => setHosting({ ...hosting, provider: event.target.value })}><option value="cloudflare">Cloudflare</option><option value="custom">Custom / existing host</option></select></label><label>Domain or project<input value={hosting.domain} onChange={(event) => setHosting({ ...hosting, domain: event.target.value })} placeholder="Optional" /></label></div><label>Future configuration (JSON)<textarea value={hosting.config} onChange={(event) => setHosting({ ...hosting, config: event.target.value })} /><small>Store non-secret settings only. Add credentials to your hosting provider’s secret manager.</small></label><button className="mq-primary-button">Save hosting settings <Check /></button></form></section>}
    </main></div>
  </div>;
}

function MasterLogin({ email, password, setEmail, setPassword, busy, error, onSubmit, onDemo }: { email: string; password: string; setEmail: (value: string) => void; setPassword: (value: string) => void; busy: boolean; error: string; onSubmit: (event: FormEvent) => void; onDemo: () => void }) {
  return <div className="mq-auth-page mq-master-login"><div className="mq-auth-art"><Link to="/"><MerqatoLogo light /></Link><div><PalmMark /><p className="mq-eyebrow">MERQATO ADMINISTRATION</p><h1>One platform.<br /><em>Every business.</em></h1><p>Manage tenants, templates, inventory, support and platform activity from a separate secure console.</p></div><span>Restricted to authorized MerQato administrators</span></div><div className="mq-auth-form-wrap"><form className="mq-auth-form" onSubmit={onSubmit}><MerqatoLogo /><p className="mq-eyebrow">MASTER ADMIN SIGN IN</p><h2>Platform access</h2><p>Use an account with master administrator permission.</p><label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Password<input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Checking access…" : "Sign in to administration"}</button><button type="button" className="mq-secondary-button" onClick={onDemo}>Explore demo administration</button><Link to="/dashboard">Business owner? Go to your dashboard</Link></form></div></div>;
}
