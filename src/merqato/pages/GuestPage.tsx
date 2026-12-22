import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Banknote, BedDouble, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleDollarSign, Copy, Compass, CreditCard, Flower2,
  Facebook, Globe2, Instagram, Landmark, Lock, Mail, MapPin, MessageCircle, Minus, Phone, Plus,
  Search, ShieldCheck, Sparkles, Star, Utensils, Wifi, X,
} from "lucide-react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { useWorkspace } from "../WorkspaceContext";
import { BusinessMark, PalmMark } from "../components/Brand";
import { GuestRatingPanel, ReviewGuideCard } from "../components/Reviews";
import { RewardsHub } from "../components/Rewards";
import { isCashName, isPaymentMethodVisible, isValidPaymentQrUrl, paymentChoices, paymentMethodKey } from "../payments";
import {
  bookingServicesFor, cayoCocoExperiences, cayoCocoRooms,
  cayoCocoTransport, guestCardImages, isCayoCoco,
} from "../cayoCoco";
import { isSampleWorkspace } from "../dashboardData";
import type { Business, MenuItem, Order, PaymentMethod } from "../types";
import { copyText, formatPeso, isGuestHost, withDemo } from "../utils";

export default function GuestPage() {
  const { slug } = useParams();
  const { data, state, error } = useWorkspace();
  if (state === "loading") return <div className="mq-guest-loading"><PalmMark /><span>Opening your digital destination…</span></div>;
  if (state === "error") return <div className="mq-guest-loading"><ShieldCheck /><h1>We couldn’t open this page</h1><p>{error}</p><Link to="/">Return to MerQato</Link></div>;
  if (state === "not-found" || !data.business || data.business.slug !== slug) {
    return <div className="mq-guest-loading"><Compass /><h1>This destination isn’t available</h1><p>Check the link or ask the business to publish their digital hub.</p><Link to="/">Return to MerQato</Link></div>;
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

  useEffect(() => {
    const href = business.logoUrl;
    if (!href) return;
    const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]'));
    const previous = links.map((link) => link.getAttribute("href"));
    links.forEach((link) => link.setAttribute("href", href));
    return () => links.forEach((link, index) => { if (previous[index]) link.setAttribute("href", previous[index]!); });
  }, [business.logoUrl]);

  const basePath = isGuestHost() ? `/${slug}` : `/g/${slug}`;
  const section = location.pathname.startsWith(`${basePath}/`) ? location.pathname.slice(basePath.length + 1).split("/")[0] : "home";
  const path = (next: string) => withDemo(next === "home" ? basePath : `${basePath}/${next}`, demo);
  const activePromotion = data.promotions.find((promotion) => promotion.active);

  return (
    <div className="mq-guest-page" style={{ "--guest-accent": business.accentColor, "--guest-heading": `"${business.headingFont}", Georgia, serif`, "--guest-body": `"${business.bodyFont}", sans-serif` } as CSSProperties}>
      {!business.published && <p className="mq-guest-draft">Draft preview: only your team can open this page. <Link to={withDemo(`/dashboard/hub?business=${business.id}`, demo)}>Publish it</Link> to let guests in.</p>}
      {section === "home" ? <GuestHome business={business} path={path} activePromotion={activePromotion} /> : <GuestSection section={section} business={business} data={data} path={path} demo={demo} />}
      <footer className="mq-guest-powered"><ShieldCheck /><span><b>{business.name}</b> · {business.location}</span></footer>
    </div>
  );
}

function CayoCocoStay() {
  return (
    <>
      <section className="mq-guest-rooms">
        <p className="mq-eyebrow">STAY WITH US</p>
        <h2>Island rooms &amp; cottages</h2>
        <div className="mq-guest-rooms__list">
          {cayoCocoRooms.map((room) => (
            <article key={room.name} className="mq-guest-room">
              <img src={room.image} alt={room.name} loading="lazy" />
              <div>
                <small>{room.tag}</small>
                <h3>{room.name}</h3>
                <p>{room.description}</p>
                <b>{room.meta}</b>
              </div>
            </article>
          ))}
        </div>
        <div className="mq-guest-rooms__notes">
          <p><b>Check-in</b> 1:00–2:00 PM · <b>Check-out</b> 9:00–10:00 AM</p>
          <p>All rooms are hand built with the local fishing community. Fresh ocean air and fans instead of air-conditioning · pets on request · extra bed ₱5,000 per night · no parking on the island.</p>
        </div>
      </section>
      <section className="mq-guest-experiences">
        <p className="mq-eyebrow">ISLAND DAYS</p>
        <h2>Dining, reef &amp; island life</h2>
        <div className="mq-guest-experiences__grid">
          {cayoCocoExperiences.slice(0, 4).map((item) => (
            <article key={item.title} className="mq-guest-experience">
              <img src={item.image} alt="" loading="lazy" />
              <div><h3>{item.title}</h3><p>{item.description}</p></div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function CayoCocoReviews({ business, path }: { business: Business; path: (section: string) => string }) {
  return (
    <section className="mq-guest-reviews" aria-label="Reviews and feedback">
      <p className="mq-eyebrow">REVIEWS &amp; FEEDBACK</p>
      <h2>What guests are saying</h2>
      <p className="mq-guest-reviews__lead">Rated 4.3 out of 5 from 70 Google reviews and 7.8/10 from 42 Booking.com stays — plus one-tap instructions to leave your own Google review.</p>
      <GuestRatingPanel compact />
      <ReviewGuideCard business={business} feedbackPath={path("feedback")} headingLevel="h3" />
    </section>
  );
}

function GuestBrandMark({ business, className }: { business: Business; className: string }) {
  return business.logoUrl ? <img className={className} src={business.logoUrl} alt="" /> : <PalmMark className={className} />;
}

function GuestHome({ business, path, activePromotion }: { business: Business; path: (section: string) => string; activePromotion?: ReturnType<typeof useWorkspace>["data"]["promotions"][number] }) {
  const images = guestCardImages(business.slug);
  const cayo = isCayoCoco(business.slug);
  const cards = [
    { label: "Menu & Order", image: images.menu, icon: Utensils, to: "menu", show: business.features.includes("menu") || business.features.includes("orders") },
    { label: "Guest Services", image: images.services, icon: BedDouble, to: "book", show: business.features.includes("bookings") || business.features.includes("wifi") },
    { label: "Tours & Activities", image: images.tours, icon: Compass, to: "book", show: business.features.includes("tours") || business.features.includes("bookings") },
    { label: "Book a Service", image: images.spa, icon: Flower2, to: "book", show: business.features.includes("spa") || business.features.includes("bookings") },
  ].filter((card) => card.show);
  const more = [
    { label: "Payments", icon: CreditCard, to: "payments", show: business.paymentMethods.some(isPaymentMethodVisible) },
    { label: "Rewards & Offers", icon: Sparkles, to: "rewards", show: business.features.includes("rewards") || business.features.includes("promotions") },
    { label: "Guest Wi-Fi", icon: Wifi, to: "wifi", show: Boolean(business.wifiName) },
    { label: "Contact Reception", icon: Phone, to: "contact", show: true },
    { label: "Google Reviews", icon: Star, to: "feedback", show: true },
    { label: "Find Us", icon: MapPin, to: "contact", show: true },
  ].filter((item) => item.show);
  return (
    <>
      <section className="mq-guest-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(3, 20, 35, .38), rgba(3, 20, 35, .08)), linear-gradient(0deg, rgba(3,20,35,.42), transparent 65%), url(${business.heroImageUrl})` }}>
        <div className="mq-guest-hero__top"><Link to={path("home")} className="mq-guest-brand"><GuestBrandMark business={business} className="mq-guest-brand__logo" /><span><strong>{business.name}</strong><small>{business.category.toUpperCase()}</small></span></Link><span className="mq-guest-language"><Globe2 /> EN <ChevronRight /></span></div>
        <div className="mq-guest-hero__copy"><p>Welcome to</p><h1>{business.name}</h1><span />
          <p className="mq-guest-hero__tagline">{business.tagline}</p></div>
      </section>
      <div className="mq-guest-content">
        <div className="mq-guest-feature-grid">{cards.map(({ label, image, icon: Icon, to }) => <Link to={path(to)} className="mq-guest-feature" key={label} style={{ backgroundImage: `linear-gradient(0deg, rgba(3,18,24,.78), rgba(3,18,24,.04) 72%), url(${image})` }}><span className="mq-guest-feature__icon"><Icon /></span><b>{label}</b><ChevronRight /></Link>)}</div>
        {cayo && <CayoCocoStay />}
        {cayo && <CayoCocoReviews business={business} path={path} />}
        <section className="mq-guest-more"><h2>Everything else you need</h2><div>{more.map(({ label, icon: Icon, to }) => <Link key={label} to={path(to!)}><Icon /><span>{label}</span><ChevronRight /></Link>)}</div></section>
        {activePromotion && <Link to={path("rewards")} className="mq-guest-promotion" style={{ backgroundImage: `linear-gradient(90deg, rgba(5,25,30,.82), rgba(5,25,30,.18)), url(${activePromotion.imageUrl})` }}><div><small>SPECIAL OFFER</small><strong>{activePromotion.title}</strong><span>{activePromotion.description}</span><b>View offer <ArrowRight /></b></div></Link>}
        <div className="mq-guest-social"><GuestBrandMark business={business} className="mq-guest-social__logo" /><span>Stay connected with us</span><div>{business.facebookUrl && <a href={business.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook /></a>}{business.instagramUrl && <a href={business.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram /></a>}{business.tripadvisorUrl && <a href={business.tripadvisorUrl} target="_blank" rel="noreferrer" aria-label="Tripadvisor"><CircleDollarSign /></a>}</div></div>
      </div>
    </>
  );
}

function GuestSection({ section, business, data, path, demo }: { section: string; business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string; demo: boolean }) {
  const titles: Record<string, string> = { menu: "Menu & Order", book: "Book a Service", payments: "Payments", wifi: "Guest Wi-Fi", rewards: "Rewards & Offers", feedback: "Reviews & Feedback", contact: "Contact & Location" };
  return (
    <div className="mq-guest-subpage">
      <header className="mq-guest-subheader"><Link to={path("home")} aria-label="Back to home"><ArrowLeft /></Link><div><small>{business.name}</small><h1>{titles[section] || "Digital Hub"}</h1></div><Link to={path("home")} className="mq-guest-subheader__home"><MapPin /></Link></header>
      {section === "menu" && <MenuFlow business={business} data={data} path={path} />}
      {section === "book" && <BookingFlow business={business} path={path} />}
      {section === "payments" && <PaymentsFlow business={business} demo={demo} path={path} />}
      {section === "wifi" && <WifiFlow business={business} path={path} />}
      {section === "rewards" && <RewardsFlow business={business} data={data} path={path} />}
      {section === "feedback" && <FeedbackFlow business={business} path={path} />}
      {section === "contact" && <ContactFlow business={business} />}
      {!titles[section] && <div className="mq-guest-empty"><Compass /><h2>Explore the digital hub</h2><Link to={path("home")}>Return home <ArrowRight /></Link></div>}
    </div>
  );
}

/** ₱0 means no price is set. Only call an item included when its own description says so. */
function menuPriceLabel(item: MenuItem) {
  if (item.price > 0) return formatPeso(item.price);
  if (/included (in|throughout) your stay/i.test(item.description)) return "Included";
  return /\bbar\b/i.test(item.category) ? "Ask at the bar" : "Ask for price";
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
  const add = (item: MenuItem) => { if (!item.available || item.price <= 0) return; setCart((current) => ({ ...current, [item.id]: (current[item.id] || 0) + 1 })); setCartOpen(true); };
  if (confirmation) return <OrderConfirmation order={confirmation} business={business} path={path} onAgain={() => { setConfirmation(null); setCart({}); }} />;
  return (
    <div className="mq-menu-flow">
      <div className="mq-menu-search"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the menu…" aria-label="Search menu" />{search && <button onClick={() => setSearch("")} aria-label="Clear search"><X /></button>}</div>
      <div className="mq-category-tabs">{categories.map((item) => <button key={item} className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <div className="mq-menu-list">{items.map((item) => <article className={`mq-menu-item ${!item.available ? "is-unavailable" : ""}`} key={item.id}><img src={item.imageUrl} alt="" /><div><div className="mq-menu-item__title"><h2>{item.name}</h2>{item.special && <span><Sparkles /> Special</span>}</div><p>{item.description}</p><strong>{menuPriceLabel(item)}</strong>{!item.available && <small>Currently unavailable</small>}</div><button disabled={!item.available || item.price <= 0} onClick={() => add(item)} aria-label={`Add ${item.name} to order`}><Plus /></button></article>)}</div>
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
  const methods = paymentChoices(business.paymentMethods.filter(isPaymentMethodVisible), "Pay in person");
  const [payment, setPayment] = useState(methods[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
  const serviceOptions = bookingServicesFor(business);
  const [service, setService] = useState(serviceOptions[0]);
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [time, setTime] = useState("10:00");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try { const booking = await createBooking({ service, guestName: name, phone, requestedDate: date, requestedTime: time, guests, notes }); setReference(booking.id.slice(-8).toUpperCase()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to send the request."); }
    finally { setBusy(false); }
  };
  if (reference) return <div className="mq-confirmation"><span className="mq-confirmation__icon"><CalendarDays /></span><p className="mq-eyebrow">REQUEST RECEIVED</p><h2>We’ll take it from here.</h2><p>Your {service.toLowerCase()} request <b>#{reference}</b> is pending. The business will confirm availability with you.</p><div className="mq-booking-summary"><CalendarDays /><div><b>{date} at {time}</b><span>{guests} {guests === 1 ? "guest" : "guests"} · {service}</span></div></div><Link className="mq-primary-button" to={path("home")}>Back to home <ArrowRight /></Link></div>;
  return <form className="mq-guest-form" onSubmit={submit}><div className="mq-form-intro"><CalendarDays /><div><h2>Request your visit</h2><p>Tell us what you need. This is a request, not a confirmed booking.</p></div></div><label>Service<select value={service} onChange={(event) => setService(event.target.value)}>{serviceOptions.map((item) => <option key={item}>{item}</option>)}</select></label>{isCayoCoco(business.slug) && <p className="mq-form-note"><Compass /> Dives run with a minimum of 4 divers. Massages are subject to availability with one masseuse on the island, so couple massages are not available.</p>}<div className="mq-form-row"><label>Date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Time<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div><label>Number of guests<input required type="number" min={1} max={44} value={guests} onChange={(event) => setGuests(Number(event.target.value))} /></label><div className="mq-form-row"><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" /></label><label>Mobile number<input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+63…" /></label></div><label>Anything we should know?<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Preferences, occasion, accessibility needs…" /></label>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Sending request…" : "Send booking request"}<ArrowRight /></button></form>;
}

type PayMark = "qrph" | "gcash" | "maya";
type PayTile = "moreta" | "wallets" | "bank" | "paypal" | "cash";

const PAY_ASSETS = "/images/merqato/pay";

function PayMarkChip({ mark }: { mark: PayMark }) {
  return <img className="mq-pay-mark" src={`${PAY_ASSETS}/${mark}.png`} alt={mark === "qrph" ? "QR Ph" : mark === "gcash" ? "GCash" : "Maya"} />;
}

function PayTileImage({ tile, methods }: { tile: PayTile | "other"; methods: PaymentMethod[] }) {
  const accepts = (mark: PayMark) => methods.some((method) => paymentMethodKey(method) === mark);
  if (tile === "moreta") return <span className="mq-pay-card__tile"><img className="mq-pay-tile-logo" src={`${PAY_ASSETS}/moreta.png`} alt="" /></span>;
  if (tile === "wallets") return <span className="mq-pay-card__tile"><span className="mq-pay-tile-wallets"><span>{accepts("gcash") && <img className="mq-pay-tile-wallets__app" src={`${PAY_ASSETS}/gcash.png`} alt="" />}{accepts("qrph") && <img src={`${PAY_ASSETS}/qrph.png`} alt="" />}</span>{accepts("maya") && <img src={`${PAY_ASSETS}/maya.png`} alt="" />}</span></span>;
  if (tile === "paypal") return <img className="mq-pay-card__tile mq-pay-card__tile--img" src={`${PAY_ASSETS}/paypal-tile.png`} alt="" />;
  if (tile === "bank") return <span className="mq-pay-card__tile"><Landmark /></span>;
  if (tile === "cash") return <span className="mq-pay-card__tile"><Banknote /></span>;
  return <span className="mq-pay-card__tile"><CreditCard /></span>;
}

type PayOption = {
  id: string;
  title: string;
  copy: string;
  tag?: string;
  badge?: string;
  featured?: boolean;
  marks?: PayMark[];
  tile: PayTile | "other";
  methods: PaymentMethod[];
};

function payGroup(methods: PaymentMethod[], test: (method: PaymentMethod) => boolean) {
  return methods.filter(test);
}

/**
 * Cayo Coco's build-stage page is a static showcase of the supplied design, wording included.
 * Every other business gets a working chooser with only the methods it has switched on.
 */
function PaymentsFlow({ business, demo, path }: { business: Business; demo: boolean; path: (section: string) => string }) {
  const location = useLocation();
  const showcase = demo && isCayoCoco(business.slug);
  const visible = business.paymentMethods.filter(isPaymentMethodVisible);
  const amountRaw = Number(new URLSearchParams(location.search).get("amount") || "");
  const amount = Number.isFinite(amountRaw) && amountRaw > 0 ? amountRaw : (showcase ? 1240 : 0);

  const wallets = payGroup(visible, (m) => ["gcash", "qrph", "maya"].includes(paymentMethodKey(m)));
  const banks = payGroup(visible, (m) => paymentMethodKey(m) === "bank");
  const named = (pattern: RegExp) => payGroup(visible, (m) => pattern.test(m.name.toLowerCase()));
  const moreta = named(/morett?a/);
  const paypal = named(/paypal|card|international/);
  const cash = payGroup(visible, (m) => isCashName(m.name));
  const used = new Set([...moreta, ...wallets, ...banks, ...paypal, ...cash].map((m) => m.id));
  const others = visible.filter((m) => !used.has(m.id));

  const allOptions: PayOption[] = [
    {
      id: "moreta",
      title: "Moreta Pay (for foreign guests)",
      copy: "Perfect for foreigners visiting Palawan. Instantly pay using global cards, QR Ph, GCash, Maya, or international transfer.",
      tag: "Instant Verification · Best for Palawan",
      badge: "Recommended for international visitors",
      featured: true,
      marks: ["qrph", "gcash", "maya"],
      tile: "moreta",
      methods: moreta,
    },
    {
      id: "wallets",
      title: wallets.map((method) => method.name).join(" / ") || "GCash / Maya / QR Ph",
      copy: "Scan or pay instantly via your Philippine mobile wallet or any QR Ph code.",
      tag: "Instant Confirmation",
      tile: "wallets",
      methods: wallets,
    },
    {
      id: "bank",
      title: "Bank to bank transfer",
      copy: `Direct transfer via BDO, BPI, UnionBank, or InstaPay.${showcase ? " Instant receipt generated." : ""}`,
      tag: "Zero Fee",
      tile: "bank",
      methods: banks,
    },
    {
      id: "paypal",
      title: "PayPal / international cards",
      copy: "Settle with your PayPal account, international credit, or debit card.",
      tag: "Instant Receipt",
      tile: "paypal",
      methods: paypal,
    },
    {
      id: "cash",
      title: cash[0]?.name ?? "Cash at the resort",
      copy: showcase ? "Pay in PHP cash at check-in or settle your tab at the end of your stay." : "Pay in person with PHP cash.",
      tag: "On-Site",
      tile: "cash",
      methods: cash,
    },
    ...(showcase ? [] : others.map((method) => ({
      id: method.id,
      title: method.name,
      copy: `Settle with ${method.name} arranged directly with ${business.name}.`,
      tile: "other" as const,
      methods: [method],
    }))),
  ];

  const options = showcase ? allOptions : allOptions.filter((option) => option.methods.length);

  const [selected, setSelected] = useState("moreta");
  const current = options.find((option) => option.id === selected) ?? options[0];
  if (!current) return <div className="mq-payments-flow"><div className="mq-guest-empty"><CreditCard /><h2>Ask us how to pay</h2><p>{business.name} has not listed its payment options here yet.</p><Link to={path("contact")}>Contact reception <ArrowRight /></Link></div></div>;

  const proceed = () => {
    if (showcase) { toast("Visual preview — real payments run in your live guest portal."); return; }
    const link = current.methods.map((m) => m.paymentUrl?.trim() || "").find((url) => /^https:\/\//i.test(url));
    if (link) { window.open(link, "_blank", "noopener,noreferrer"); return; }
    toast("Complete your payment with the details shown above, then share your transaction reference with reception.");
  };

  return <div className="mq-payments-flow">
    <header className="mq-pay-head">
      <h2>Choose how to pay</h2>
      <p>{showcase && `Secure instant payments for your stay at ${business.name}. `}Choose your preferred method below.</p>
    </header>
    <div className="mq-pay-options" role={showcase ? undefined : "radiogroup"} aria-label={showcase ? undefined : "Payment method"}>
      {options.map((option) => {
        const active = !showcase && option.id === current.id;
        const highlight = showcase ? Boolean(option.featured) : active;
        const body = <>
          <PayTileImage tile={option.tile} methods={option.methods} />
          <span className="mq-pay-card__body">
            <span className="mq-pay-card__title-row">
              <span className="mq-pay-card__title">{option.title}</span>
              {option.badge && <span className="mq-pay-badge"><Check /> {option.badge}</span>}
            </span>
            <span className="mq-pay-card__copy">{option.copy}</span>
            {option.marks && <span className="mq-pay-marks">{option.marks.map((mark) => <PayMarkChip key={mark} mark={mark} />)}</span>}
            {showcase && <span className="mq-pay-card__tag">{option.tag}</span>}
          </span>
        </>;
        return <article key={option.id} className={`mq-pay-card${highlight ? " is-selected" : ""}`}>
          {showcase
            ? <div className="mq-pay-card__select mq-pay-card__select--static">{body}</div>
            : <button type="button" role="radio" aria-checked={active} className="mq-pay-card__select" onClick={() => setSelected(option.id)}>{body}</button>}
          {!showcase && active && <div className="mq-pay-card__details">
            {option.methods.map((method) => <div key={method.id} className="mq-pay-method"><b className="mq-pay-method__name">{method.name}</b>{method.instructions && <p>{method.instructions}</p>}<PaymentDetails method={method} /></div>)}
          </div>}
        </article>;
      })}
    </div>
    <button type="button" className="mq-pay-proceed" onClick={proceed}>Proceed to pay{amount > 0 ? ` ${formatPeso(amount)}` : ""} <ArrowRight /></button>
    {showcase && <p className="mq-pay-trust"><Lock /> 256-bit encrypted secure payments • Instant digital receipt sent to your email</p>}
    {!showcase && <p className="mq-form-note"><ShieldCheck /> If you have already paid, share your transaction reference with reception for manual verification.</p>}
  </div>;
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
    {qrCodeUrl && <img className="mq-payment-destination__qr" src={qrCodeUrl} alt={`${method.name} payment QR code`} />}
    {paymentUrl && <a href={paymentUrl} target="_blank" rel="noreferrer" className="mq-secondary-button">Open official payment link <ArrowUpRight /></a>}
  </div>;
}

/** QR payload phones understand natively, so a camera scan joins the network in one tap. */
export function wifiJoinUri(name: string, password: string) {
  const escape = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");
  return `WIFI:T:WPA;S:${escape(name)};P:${escape(password)};;`;
}

function WifiFlow({ business, path }: { business: Business; path: (section: string) => string }) {
  const ssid = business.wifiName?.trim() || "";
  const password = business.wifiPassword?.trim() || "";
  const ready = Boolean(ssid && password);
  const cayo = isCayoCoco(business.slug);
  const copy = async (value: string, label: string) => { if (!value) return; await copyText(value); toast.success(`${label} copied`); };
  const copyAll = async () => {
    if (!ready) { toast.error("Ask reception for the current Wi-Fi details."); return; }
    await copyText(`Network: ${ssid}\nPassword: ${password}`);
    toast.success("Wi-Fi details copied — open your Wi-Fi settings to join");
  };
  return <div className="mq-wifi-flow">
    <div className="mq-wifi-panel">
      <svg className="mq-wifi-panel__fronds" viewBox="0 0 420 420" aria-hidden="true">
        <g fill="currentColor">
          <path d="M412 8c-52 18-96 46-132 82-22 22-38 48-48 78 32-6 60-20 83-42 36-34 65-76 97-118Z" />
          <path d="M8 412c18-52 46-96 82-132 22-22 48-38 78-48-6 32-20 60-42 83-34 36-76 65-118 97Z" />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <path d="M400 18C330 62 268 112 214 172M262 76c-4 18-2 36 6 53M320 44c-4 20-1 39 8 57M96 404c44-70 94-132 154-186M82 300c18-4 36-2 53 6M50 358c20-4 39-1 57 8" />
        </g>
      </svg>

      <div className="mq-wifi-hero">
        <span className="mq-wifi-ripple" aria-hidden="true"><i /><i /><i /></span>
        <span className="mq-wifi-hero__icon"><Wifi /></span>
        <p className="mq-eyebrow">STAY CONNECTED</p>
        <h2>Guest Wi-Fi</h2>
        <p>{cayo ? `One-tap connection for guests at ${business.name} — available resort-wide.` : `Use these details to get online at ${business.name}.`}</p>
      </div>

      <div className="mq-wifi-sheet">
        <div className="mq-wifi-field">
          <span className="mq-wifi-field__copy"><small>Network name</small><b>{ssid || "Ask reception"}</b></span>
          {ssid && <button type="button" onClick={() => void copy(ssid, "Network name")} aria-label="Copy network name"><Copy /><span>Copy</span></button>}
        </div>
        <div className="mq-wifi-field">
          <span className="mq-wifi-field__copy"><small>Network password</small><b>{password || "Ask reception"}</b></span>
          {password && <button type="button" onClick={() => void copy(password, "Password")} aria-label="Copy password"><Copy /><span>Copy</span></button>}
        </div>

        <button type="button" className="mq-wifi-connect" onClick={() => void copyAll()}>
          <span><b>Copy &amp; connect</b><small>One tap copies both details</small></span>
          <ArrowRight />
        </button>

        {ready && <div className="mq-wifi-qr">
          <span className="mq-wifi-qr__copy">
            <b>Scan to connect directly</b>
            <small>Point your camera at the code to join {ssid} without typing.</small>
          </span>
          <span className="mq-wifi-qr__code"><QRCodeSVG value={wifiJoinUri(ssid, password)} size={86} level="M" fgColor="#123b36" bgColor="#ffffff" /></span>
        </div>}
      </div>

      {cayo && <p className="mq-wifi-status"><Check /> Starlink Wi-Fi is available resort-wide.</p>}
      <p className="mq-wifi-note">{ready ? "No login page and no reception visit needed. Copy the details or scan the code to join, then keep the password within your group." : "Ask reception for the current password."}</p>

      <div className="mq-wifi-actions">
        <Link to={path("contact")}><Phone /> Contact reception</Link>
        {business.googleMapsUrl && <a href={business.googleMapsUrl} target="_blank" rel="noreferrer"><MapPin /> {cayo ? "Resort map" : "Open map"}</a>}
      </div>
    </div>
  </div>;
}

function RewardsFlow({ business, data, path }: { business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string }) {
  const qrUrl = new URL(path("rewards"), window.location.origin).href;
  // Guests do not sign in, so a real member's pass must never be shown here: only the sample one is.
  const sample = isSampleWorkspace(data);
  return <RewardsHub business={business} loyalty={sample ? data.loyalty : []} promotions={data.promotions} path={path} qrUrl={qrUrl} sample={sample} />;
}

const ratingWords = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function FeedbackFlow({ business, path }: { business: Business; path: (section: string) => string }) {
  const { submitFeedback } = useWorkspace();
  const [tab, setTab] = useState<"guide" | "private">("guide");
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(""); try { await submitFeedback({ name, rating, message, isPrivate: true }); setSent(true); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to send feedback."); } finally { setBusy(false); } };
  return (
    <div className="mq-rv-flow">
      {isCayoCoco(business.slug) && <GuestRatingPanel />}
      <div className="mq-rv-tabs" role="tablist" aria-label="Reviews and feedback">
        <button type="button" role="tab" aria-selected={tab === "guide"} className={tab === "guide" ? "is-active" : ""} onClick={() => setTab("guide")}><Star /> Review guide</button>
        <button type="button" role="tab" aria-selected={tab === "private"} className={tab === "private" ? "is-active" : ""} onClick={() => setTab("private")}><MessageCircle /> Private feedback</button>
      </div>
      {tab === "guide" && <ReviewGuideCard business={business} feedbackPath={path("feedback")} showFeedbackLink={false} headingLevel="h2" />}
      {tab === "private" && (sent
        ? <div className="mq-confirmation mq-rv-confirmation"><span className="mq-confirmation__icon"><CheckCircle2 /></span><p className="mq-eyebrow">PRIVATE FEEDBACK SENT</p><h2>Thank you for sharing.</h2><p>Your note went privately to the {business.name} team. It will not appear as a public review.</p><Link className="mq-primary-button" to={path("home")}>Back to home <ArrowRight /></Link></div>
        : <form className="mq-guest-form mq-rv-form" onSubmit={submit}>
          <div className="mq-form-intro"><MessageCircle /><div><h2>Tell us privately</h2><p>Only the {business.name} team will see this. It is not published anywhere.</p></div></div>
          <label>Your rating<span className="mq-rv-rating-input"><span className="mq-star-input">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} className={value <= rating ? "is-active" : ""} onClick={() => setRating(value)} aria-label={`${value} stars`}><Star /></button>)}</span><em>{ratingWords[rating]}</em></span></label>
          <label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name or initials" /></label>
          <label>Your feedback<textarea required value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell us what worked well or what we could improve…" /></label>
          <p className="mq-form-note"><ShieldCheck /> Private by default. For a public Google review, open the Review guide tab.</p>
          {error && <p className="mq-form-error">{error}</p>}
          <button className="mq-primary-button" disabled={busy}>{busy ? "Sending…" : "Send private feedback"}<ArrowRight /></button>
        </form>)}
    </div>
  );
}

function ContactFlow({ business }: { business: Business }) {
  const maps = business.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`;
  const cayo = isCayoCoco(business.slug);
  const whatsappNumber = business.phone.replace(/[^0-9]/g, "");
  return (
    <div className="mq-contact-flow">
      <div className="mq-contact-card">
        <BusinessMark image={business.logoUrl || business.heroImageUrl} name={business.name} />
        <h2>{business.name}</h2>
        <p>{business.tagline}</p>
        {business.phone && <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer"><MessageCircle /><span><small>WhatsApp</small><b>{business.phone}</b></span><ArrowUpRight /></a>}
        <a href={`tel:${business.phone}`}><Phone /><span><small>Call us</small><b>{business.phone || "Contact details unavailable"}</b></span><ArrowUpRight /></a>
        <a href={`mailto:${business.email}`}><Mail /><span><small>Email us</small><b>{business.email || "Email unavailable"}</b></span><ArrowUpRight /></a>
        <a href={maps} target="_blank" rel="noreferrer"><MapPin /><span><small>Find us</small><b>{business.address}</b></span><ArrowUpRight /></a>
      </div>
      <a className="mq-map-button" href={maps} target="_blank" rel="noreferrer"><MapPin /> Get directions <ArrowUpRight /></a>
      {cayo && (
        <>
          <section className="mq-guest-info">
            <p className="mq-eyebrow">GETTING HERE</p>
            <h2>How to find us</h2>
            <p>Located between El Nido and Coron, we are on Barangonan Island in Linapacan, with our own beachfront and home reef — an 80-minute boat ride from San Fernando Port or about 2.5 hours from El Nido town.</p>
            <ul>
              <li><b>Pickup</b><span>{cayoCocoTransport.pickup}</span></li>
              <li><b>Journey</b><span>{cayoCocoTransport.journey}</span></li>
              <li><b>Departure</b><span>{cayoCocoTransport.departure}</span></li>
              <li><b>Good to know</b><span>{cayoCocoTransport.note}</span></li>
            </ul>
            <p className="mq-guest-info__note">{cayoCocoTransport.included}</p>
            <a href="https://cayococoisland.com/" target="_blank" rel="noreferrer" className="mq-secondary-button">Visit the official website <ArrowUpRight /></a>
          </section>
          <GuestRatingPanel compact />
        </>
      )}
      <div className="mq-contact-social">
        {business.facebookUrl && <a href={business.facebookUrl} target="_blank" rel="noreferrer"><Facebook /> Facebook</a>}
        {business.instagramUrl && <a href={business.instagramUrl} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>}
        {business.tripadvisorUrl && <a href={business.tripadvisorUrl} target="_blank" rel="noreferrer"><Globe2 /> Tripadvisor</a>}
        {cayo && <a href="https://cayococoisland.com/" target="_blank" rel="noreferrer"><Globe2 /> cayococoisland.com</a>}
      </div>
    </div>
  );
}
