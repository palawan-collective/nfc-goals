import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleDollarSign, Clock3, Copy, Compass, CreditCard, Flower2,
  Facebook, Globe2, Instagram, Mail, MapPin, MessageCircle, Minus, Phone, Plus, QrCode,
  Search, ShieldCheck, Sparkles, Star, Utensils, Wifi, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { BusinessMark, PalmMark } from "../components/Brand";
import { isPaymentMethodVisible, isValidPaymentQrUrl, paymentMethodKey } from "../payments";
import type { Business, MenuItem, Order, PaymentMethod } from "../types";
import { copyText, formatPeso, withDemo } from "../utils";

export default function GuestPage() {
  const { slug } = useParams();
  const { data, state, error, mode } = useWorkspace();
  if (state === "loading") return <div className="mq-guest-loading"><PalmMark /><span>Opening your digital destination…</span></div>;
  if (state === "error") return <div className="mq-guest-loading"><ShieldCheck /><h1>We couldn’t open this page</h1><p>{error}</p><Link to="/">Return to MerQato One</Link></div>;
  if (state === "not-found" || !data.business || (data.business.slug !== slug && mode !== "demo")) {
    return <div className="mq-guest-loading"><Compass /><h1>This destination isn’t available</h1><p>Check the link or ask the business to publish their digital hub.</p><Link to="/">Return to MerQato One</Link></div>;
  }
  return <GuestExperience />;
}

function GuestExperience() {
  const { slug } = useParams();
  const location = useLocation();
  const { data, mode, recordScan } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const params = new URLSearchParams(location.search);
  const tagKey = params.get("tag") || undefined;
  const source = params.get("source") === "nfc" ? "nfc" as const : "qr" as const;
  const scanKey = useRef("");
  useEffect(() => {
    const key = `${business.id}:${tagKey || "home"}:${source}`;
    if (scanKey.current === key) return;
    scanKey.current = key;
    void recordScan(tagKey, source).catch(() => undefined);
  }, [business.id, tagKey, source, recordScan]);

  const hostname = window.location.hostname;
  const guestHost = hostname === "go.merqato.digital" || hostname.endsWith(".go.merqato.digital");
  const basePath = guestHost ? `/${slug}` : `/g/${slug}`;
  const section = location.pathname.startsWith(`${basePath}/`) ? location.pathname.slice(basePath.length + 1).split("/")[0] : "home";
  const path = (next: string) => withDemo(next === "home" ? basePath : `${basePath}/${next}`, demo);
  const activePromotion = data.promotions.find((promotion) => promotion.active);

  return (
    <div className="mq-guest-page" style={{ "--guest-accent": business.accentColor, "--guest-heading": `"${business.headingFont}", Georgia, serif`, "--guest-body": `"${business.bodyFont}", sans-serif` } as CSSProperties}>
      {section === "home" ? <GuestHome business={business} data={data} path={path} activePromotion={activePromotion} /> : <GuestSection section={section} business={business} data={data} path={path} />}
      <footer className="mq-guest-powered"><ShieldCheck /><span>Powered by <b>MerQato One</b></span><Link to="/">×</Link></footer>
    </div>
  );
}

function GuestHome({ business, data, path, activePromotion }: { business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string; activePromotion?: ReturnType<typeof useWorkspace>["data"]["promotions"][number] }) {
  const cards = [
    { label: "Menu & Order", image: "/images/merqato/menu-lobster.jpg", icon: Utensils, to: "menu", show: business.features.includes("menu") || business.features.includes("orders") },
    { label: "Guest Services", image: "/images/merqato/guest-services.jpg", icon: BedDouble, to: "book", show: business.features.includes("bookings") || business.features.includes("wifi") },
    { label: "Tours & Activities", image: "/images/merqato/tours-lagoon.jpg", icon: Compass, to: "book", show: business.features.includes("tours") || business.features.includes("bookings") },
    { label: "Book a Service", image: "/images/merqato/spa-service.jpg", icon: Flower2, to: "book", show: business.features.includes("spa") || business.features.includes("bookings") },
  ].filter((card) => card.show);
  const more = [
    { label: "Payments", icon: CreditCard, to: "payments", show: business.paymentMethods.some(isPaymentMethodVisible) },
    { label: "Rewards & Offers", icon: Sparkles, to: "rewards", show: business.features.includes("rewards") || business.features.includes("promotions") },
    { label: "Guest Wi-Fi", icon: Wifi, to: "wifi", show: Boolean(business.wifiName) },
    { label: "Contact Reception", icon: Phone, to: "contact", show: true },
    { label: "Google Reviews", icon: Star, href: business.googleReviewUrl, show: Boolean(business.googleReviewUrl) },
    { label: "Find Us", icon: MapPin, to: "contact", show: true },
  ].filter((item) => item.show);
  return (
    <>
      <section className="mq-guest-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(3, 20, 35, .38), rgba(3, 20, 35, .08)), linear-gradient(0deg, rgba(3,20,35,.42), transparent 65%), url(${business.heroImageUrl})` }}>
        <div className="mq-guest-hero__top"><Link to={path("home")} className="mq-guest-brand"><PalmMark /><span><strong>{business.name}</strong><small>{business.category.toUpperCase()}</small></span></Link><span className="mq-guest-language"><Globe2 /> EN <ChevronRight /></span></div>
        <div className="mq-guest-hero__copy"><p>Welcome to</p><h1>{business.name}</h1><span />
          <p className="mq-guest-hero__tagline">{business.tagline}</p></div>
      </section>
      <div className="mq-guest-content">
        <div className="mq-guest-feature-grid">{cards.map(({ label, image, icon: Icon, to }) => <Link to={path(to)} className="mq-guest-feature" key={label} style={{ backgroundImage: `linear-gradient(0deg, rgba(3,18,24,.78), rgba(3,18,24,.04) 72%), url(${image})` }}><span className="mq-guest-feature__icon"><Icon /></span><b>{label}</b><ChevronRight /></Link>)}</div>
        <section className="mq-guest-more"><h2>Everything else you need</h2><div>{more.map(({ label, icon: Icon, to, href }) => href ? <a key={label} href={href} target="_blank" rel="noreferrer"><Icon /><span>{label}</span><ChevronRight /></a> : <Link key={label} to={path(to!)}><Icon /><span>{label}</span><ChevronRight /></Link>)}</div></section>
        {activePromotion && <Link to={path("rewards")} className="mq-guest-promotion" style={{ backgroundImage: `linear-gradient(90deg, rgba(5,25,30,.82), rgba(5,25,30,.18)), url(${activePromotion.imageUrl})` }}><div><small>SPECIAL OFFER</small><strong>{activePromotion.title}</strong><span>{activePromotion.description}</span><b>Update offer <ArrowRight /></b></div></Link>}
        <div className="mq-guest-social"><PalmMark /><span>Stay connected with us</span><div>{business.facebookUrl && <a href={business.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook /></a>}{business.instagramUrl && <a href={business.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram /></a>}{business.tripadvisorUrl && <a href={business.tripadvisorUrl} target="_blank" rel="noreferrer" aria-label="Tripadvisor"><CircleDollarSign /></a>}</div></div>
      </div>
    </>
  );
}

function GuestSection({ section, business, data, path }: { section: string; business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string }) {
  const titles: Record<string, string> = { menu: "Menu & Order", book: "Book a Service", payments: "Payments", wifi: "Guest Wi-Fi", rewards: "Rewards & Offers", feedback: "Leave Feedback", contact: "Contact & Location" };
  return (
    <div className="mq-guest-subpage">
      <header className="mq-guest-subheader"><Link to={path("home")} aria-label="Back to home"><ArrowLeft /></Link><div><small>{business.name}</small><h1>{titles[section] || "Digital Hub"}</h1></div><Link to={path("home")} className="mq-guest-subheader__home"><MapPin /></Link></header>
      {section === "menu" && <MenuFlow business={business} data={data} path={path} />}
      {section === "book" && <BookingFlow business={business} path={path} />}
      {section === "payments" && <PaymentsFlow business={business} />}
      {section === "wifi" && <WifiFlow business={business} />}
      {section === "rewards" && <RewardsFlow data={data} path={path} />}
      {section === "feedback" && <FeedbackFlow business={business} path={path} />}
      {section === "contact" && <ContactFlow business={business} />}
      {!titles[section] && <div className="mq-guest-empty"><Compass /><h2>Explore the digital hub</h2><Link to={path("home")}>Return home <ArrowRight /></Link></div>}
    </div>
  );
}

function MenuFlow({ business, data, path }: { business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string }) {
  const { createOrder } = useWorkspace();
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<Order | null>(null);
  const categories = ["All", ...Array.from(new Set(data.menu.map((item) => item.category)))];
  const items = data.menu.filter((item) => (category === "All" || item.category === category) && `${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase()));
  const cartItems = data.menu.filter((item) => (cart[item.id] || 0) > 0).map((item) => ({ item, quantity: cart[item.id] }));
  const total = cartItems.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
  const count = cartItems.reduce((sum, { quantity }) => sum + quantity, 0);
  const add = (item: MenuItem) => { if (!item.available) return; setCart((current) => ({ ...current, [item.id]: (current[item.id] || 0) + 1 })); setCartOpen(true); };
  if (confirmation) return <OrderConfirmation order={confirmation} business={business} path={path} onAgain={() => { setConfirmation(null); setCart({}); }} />;
  return (
    <div className="mq-menu-flow">
      <div className="mq-menu-search"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the menu…" aria-label="Search menu" />{search && <button onClick={() => setSearch("")} aria-label="Clear search"><X /></button>}</div>
      <div className="mq-category-tabs">{categories.map((item) => <button key={item} className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <div className="mq-menu-list">{items.map((item) => <article className={`mq-menu-item ${!item.available ? "is-unavailable" : ""}`} key={item.id}><img src={item.imageUrl} alt="" /><div><div className="mq-menu-item__title"><h2>{item.name}</h2>{item.special && <span><Sparkles /> Special</span>}</div><p>{item.description}</p><strong>{formatPeso(item.price)}</strong>{!item.available && <small>Currently unavailable</small>}</div><button disabled={!item.available} onClick={() => add(item)} aria-label={`Add ${item.name} to order`}><Plus /></button></article>)}</div>
      {!items.length && <div className="mq-guest-empty"><Search /><h2>No dishes found</h2><p>Try another search or category.</p></div>}
      {count > 0 && <button className="mq-cart-bar" onClick={() => setCartOpen(true)}><span><ShoppingBagIcon count={count} /> View order</span><b>{formatPeso(total)} <ChevronRight /></b></button>}
      {cartOpen && <div className="mq-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}><section className="mq-modal mq-cart-modal" role="dialog" aria-modal="true" aria-label="Your order"><header><div><small>Your order</small><h2>{count} {count === 1 ? "item" : "items"}</h2></div><button onClick={() => setCartOpen(false)} aria-label="Close order"><X /></button></header><div className="mq-cart-lines">{cartItems.map(({ item, quantity }) => <div key={item.id}><img src={item.imageUrl} alt="" /><span><b>{item.name}</b><small>{formatPeso(item.price)} each</small></span><div><button onClick={() => setCart((current) => ({ ...current, [item.id]: Math.max(0, quantity - 1) }))}><Minus /></button><b>{quantity}</b><button onClick={() => setCart((current) => ({ ...current, [item.id]: quantity + 1 }))}><Plus /></button></div></div>)}</div><OrderForm business={business} total={total} items={cartItems.map(({ item, quantity }) => ({ menuItemId: item.id, name: item.name, price: item.price, quantity }))} onSubmit={async (input) => { const order = await createOrder(input); setConfirmation(order); setCartOpen(false); }} /></section></div>}
    </div>
  );
}

function ShoppingBagIcon({ count }: { count: number }) {
  return <span className="mq-cart-count">{count}</span>;
}

function OrderForm({ business, total, items, onSubmit }: { business: Business; total: number; items: Array<{ menuItemId: string; name: string; price: number; quantity: number }>; onSubmit: (input: { customerName: string; customerPhone: string; items: Array<{ menuItemId: string; name: string; price: number; quantity: number }>; total: number; paymentMethod: string }) => Promise<void> }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState("Cash at counter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const methods = business.paymentMethods.filter(isPaymentMethodVisible).map((method) => method.name);
  if (!methods.includes("Cash at counter")) methods.unshift("Cash at counter");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await onSubmit({ customerName: name, customerPhone: phone, items, total, paymentMethod: payment });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to place the order."); }
    finally { setBusy(false); }
  };
  return <form className="mq-order-form" onSubmit={submit}><div className="mq-order-total"><span>Total</span><strong>{formatPeso(total)}</strong></div><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name for the order" /></label><label>Mobile number<input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+63…" /></label><label>Payment option<select value={payment} onChange={(event) => setPayment(event.target.value)}>{methods.map((method) => <option key={method}>{method}</option>)}</select></label><p className="mq-form-note"><ShieldCheck /> Payment is confirmed only after the business or payment provider verifies it.</p>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Sending order…" : "Place order request"}<ArrowRight /></button></form>;
}

function OrderConfirmation({ order, business, path, onAgain }: { order: Order; business: Business; path: (section: string) => string; onAgain: () => void }) {
  const method = business.paymentMethods.find((item) => item.name === order.paymentMethod);
  return <div className="mq-confirmation"><span className="mq-confirmation__icon"><CheckCircle2 /></span><p className="mq-eyebrow">ORDER REQUEST RECEIVED</p><h2>Thank you, {order.customerName.split(" ")[0]}.</h2><p>Your order <b>{order.reference}</b> is with the business. It has not been marked as paid.</p><div className="mq-confirmation__total"><span>Total</span><strong>{formatPeso(order.total)}</strong></div><div className="mq-confirmation__payment"><CreditCard /><div><b>{order.paymentMethod}</b><p>{method?.instructions || "Please pay at the counter and keep your order reference."}</p>{method && <PaymentDetails method={method} />}<small>Status: {order.paymentStatus === "pending" ? "Awaiting payment / verification" : "Awaiting verification"}</small></div></div><button className="mq-primary-button" onClick={onAgain}>Start another order <ArrowRight /></button><Link to={path("home")}>Back to home</Link></div>;
}

function BookingFlow({ business, path }: { business: Business; path: (section: string) => string }) {
  const { createBooking } = useWorkspace();
  const [service, setService] = useState(business.features.includes("spa") ? "Spa treatment" : business.features.includes("tours") ? "Island tour" : "Reservation");
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [time, setTime] = useState("10:00");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const services = business.features.includes("spa") ? ["Spa treatment", "Dinner reservation", "Island tour"] : business.features.includes("tours") ? ["Island tour", "Snorkelling", "Dinner reservation"] : ["Reservation", "Appointment", "Guest service"];
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try { const booking = await createBooking({ service, guestName: name, phone, requestedDate: date, requestedTime: time, guests, notes }); setReference(booking.id.slice(-8).toUpperCase()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to send the request."); }
    finally { setBusy(false); }
  };
  if (reference) return <div className="mq-confirmation"><span className="mq-confirmation__icon"><CalendarDays /></span><p className="mq-eyebrow">REQUEST RECEIVED</p><h2>We’ll take it from here.</h2><p>Your {service.toLowerCase()} request <b>#{reference}</b> is pending. The business will confirm availability with you.</p><div className="mq-booking-summary"><CalendarDays /><div><b>{date} at {time}</b><span>{guests} {guests === 1 ? "guest" : "guests"} · {service}</span></div></div><Link className="mq-primary-button" to={path("home")}>Back to home <ArrowRight /></Link></div>;
  return <form className="mq-guest-form" onSubmit={submit}><div className="mq-form-intro"><CalendarDays /><div><h2>Request your visit</h2><p>Tell us what you need. This is a request, not a confirmed booking.</p></div></div><label>Service<select value={service} onChange={(event) => setService(event.target.value)}>{services.map((item) => <option key={item}>{item}</option>)}</select></label><div className="mq-form-row"><label>Date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Time<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div><label>Number of guests<input required type="number" min={1} max={30} value={guests} onChange={(event) => setGuests(Number(event.target.value))} /></label><div className="mq-form-row"><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" /></label><label>Mobile number<input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+63…" /></label></div><label>Anything we should know?<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Preferences, occasion, accessibility needs…" /></label>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Sending request…" : "Send booking request"}<ArrowRight /></button></form>;
}

function PaymentsFlow({ business }: { business: Business }) {
  const methods = business.paymentMethods.filter(isPaymentMethodVisible);
  return <div className="mq-payments-flow"><div className="mq-form-intro"><CreditCard /><div><h2>Choose how to pay</h2><p>Use the option configured by {business.name}. No payment is confirmed automatically.</p></div></div>{methods.length ? methods.map((method) => <PaymentCard key={method.id} method={method} />) : <div className="mq-guest-empty"><CreditCard /><h2>Payment options are being updated</h2><p>Please contact reception for assistance.</p></div>}<p className="mq-form-note"><ShieldCheck /> If you have already paid, share your transaction reference with reception for manual verification.</p></div>;
}

function PaymentDetails({ method }: { method: PaymentMethod }) {
  const key = paymentMethodKey(method);
  const qrCodeUrl = method.qrCodeUrl && isValidPaymentQrUrl(method.qrCodeUrl) ? method.qrCodeUrl : "";
  const paymentUrl = method.paymentUrl && /^https:\/\//i.test(method.paymentUrl.trim()) ? method.paymentUrl : "";
  return <div className="mq-payment-destination">
    {method.isPlaceholder && <p className="mq-payment-placeholder-warning"><ShieldCheck /> Demo placeholder only — replace these details before accepting payments.</p>}
    {method.bankName && <div><span>Bank</span><b>{method.bankName}</b></div>}
    {method.accountName && <div><span>Account name</span><b>{method.accountName}</b></div>}
    {method.accountNumber && <div><span>{key === "bank" ? "Bank account number" : "Mobile / account number"}</span><b>{method.accountNumber}</b></div>}
    {qrCodeUrl ? <img className="mq-payment-destination__qr" src={qrCodeUrl} alt={`${method.name} payment QR code`} /> : key === "qrph" && <div className="mq-payment-destination__qr-placeholder"><QrCode /><span>QR Ph image not configured</span></div>}
    {paymentUrl && <a href={paymentUrl} target="_blank" rel="noreferrer" className="mq-secondary-button">Open official payment link <ArrowUpRight /></a>}
  </div>;
}

function PaymentCard({ method }: { method: PaymentMethod }) {
  return <article className="mq-payment-card"><div><span className="mq-payment-card__icon"><CreditCard /></span><h2>{method.name}</h2></div><p>{method.instructions}</p><PaymentDetails method={method} /><span className="mq-status-pill">Manual verification</span></article>;
}

function WifiFlow({ business }: { business: Business }) {
  const copy = async (value: string, label: string) => { await copyText(value); toast.success(`${label} copied`); };
  return <div className="mq-wifi-flow"><div className="mq-wifi-card"><span className="mq-wifi-card__icon"><Wifi /></span><p className="mq-eyebrow">STAY CONNECTED</p><h2>Guest Wi-Fi</h2><p>Use these details to connect to {business.name}.</p><div className="mq-wifi-detail"><span>Network name</span><b>{business.wifiName || "Ask reception"}</b><button onClick={() => void copy(business.wifiName, "Network name")} aria-label="Copy network name"><Copy /></button></div><div className="mq-wifi-detail"><span>Password</span><b>{business.wifiPassword || "Ask reception"}</b><button onClick={() => void copy(business.wifiPassword, "Password")} aria-label="Copy password"><Copy /></button></div><p><ShieldCheck /> Please do not share these details outside your group.</p></div></div>;
}

function RewardsFlow({ data, path }: { data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string }) {
  return <div className="mq-rewards-flow"><div className="mq-form-intro"><Sparkles /><div><h2>Offers for your next visit</h2><p>Published by the business, all in one place.</p></div></div>{data.promotions.filter((promotion) => promotion.active).map((promotion) => <article className="mq-reward-card" key={promotion.id} style={{ backgroundImage: `linear-gradient(0deg, rgba(4,25,30,.85), rgba(4,25,30,.05)), url(${promotion.imageUrl})` }}><div><small>MERQATO OFFER</small><h2>{promotion.title}</h2><p>{promotion.description}</p></div></article>)}<div className="mq-loyalty-note"><Star /><div><h3>Loyalty, made simple</h3><p>Ask reception about stamps and rewards. Your business can manage members and rewards from its dashboard.</p></div></div><Link to={path("contact")} className="mq-secondary-button">Ask reception <ArrowRight /></Link></div>;
}

function FeedbackFlow({ business, path }: { business: Business; path: (section: string) => string }) {
  const { submitFeedback } = useWorkspace();
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(""); try { await submitFeedback({ name, rating, message, isPrivate: true }); setSent(true); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to send feedback."); } finally { setBusy(false); } };
  if (sent) return <div className="mq-confirmation"><span className="mq-confirmation__icon"><CheckCircle2 /></span><p className="mq-eyebrow">PRIVATE FEEDBACK SENT</p><h2>Thank you for sharing.</h2><p>Your feedback has been sent privately to {business.name}. It will not appear as a public review.</p><Link className="mq-primary-button" to={path("home")}>Back to home <ArrowRight /></Link></div>;
  return <form className="mq-guest-form" onSubmit={submit}><div className="mq-form-intro"><MessageCircle /><div><h2>How was your experience?</h2><p>Your comments go privately to the business team.</p></div></div><label>Your rating<div className="mq-star-input">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} className={value <= rating ? "is-active" : ""} onClick={() => setRating(value)} aria-label={`${value} stars`}><Star /></button>)}</div></label><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name or initials" /></label><label>Your feedback<textarea required value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell us what worked well or what we could improve…" /></label><p className="mq-form-note"><ShieldCheck /> Private by default. For a public Google review, use the Google Reviews link on the home page.</p>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Sending…" : "Send private feedback"}<ArrowRight /></button></form>;
}

function ContactFlow({ business }: { business: Business }) {
  const maps = business.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`;
  return <div className="mq-contact-flow"><div className="mq-contact-card"><BusinessMark image={business.heroImageUrl} name={business.name} /><h2>{business.name}</h2><p>{business.tagline}</p><a href={`tel:${business.phone}`}><Phone /><span><small>Call reception</small><b>{business.phone || "Contact details unavailable"}</b></span><ArrowUpRight /></a><a href={`mailto:${business.email}`}><Mail /><span><small>Email us</small><b>{business.email || "Email unavailable"}</b></span><ArrowUpRight /></a><a href={maps} target="_blank" rel="noreferrer"><MapPin /><span><small>Find us</small><b>{business.address}</b></span><ArrowUpRight /></a>{business.phone && <a href={`https://wa.me/${business.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"><MessageCircle /><span><small>Message us</small><b>Chat with reception</b></span><ArrowUpRight /></a>}</div><a className="mq-map-button" href={maps} target="_blank" rel="noreferrer"><MapPin /> Get directions <ArrowUpRight /></a><div className="mq-contact-social">{business.facebookUrl && <a href={business.facebookUrl} target="_blank" rel="noreferrer"><Facebook /> Facebook</a>}{business.instagramUrl && <a href={business.instagramUrl} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>}{business.tripadvisorUrl && <a href={business.tripadvisorUrl} target="_blank" rel="noreferrer"><Globe2 /> Tripadvisor</a>}</div></div>;
}
