import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Banknote, BedDouble, CalendarDays, Check, CheckCircle2,
  ChevronRight, Compass, CreditCard, Flower2,
  Facebook, Globe2, Instagram, KeyRound, Landmark, Lock, Mail, MapPin, MessageCircle, Minus, Phone, Plus,
  Search, ShieldCheck, Sparkles, Star, Utensils, Wifi, X,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import * as live from "../live";
import { BusinessMark, PalmMark } from "../components/Brand";
import { GuestRatingPanel, ReviewGuideCard, hasReviewScores, reviewScoreLine } from "../components/Reviews";
import { RewardsHub } from "../components/Rewards";
import WifiPanel from "../components/WifiPanel";
import { isCashName, isPaymentMethodVisible, isValidPaymentQrUrl, paymentChoices, paymentMethodKey } from "../payments";
import { guestCardImages, isCayoCoco, resolveBusinessSlug } from "../cayoCoco";
import { bookingServices, guestInfo } from "../guestInfo";
import { isSampleWorkspace } from "../dashboardData";
import GuestAssistant from "../components/GuestAssistant";
import type { Business, GuestPortal, MenuItem, Order, PaymentMethod, RoomType } from "../types";
import { formatPeso, guestTheme, hasWifi, isGuestHost, withDemo } from "../utils";

export default function GuestPage() {
  const slug = resolveBusinessSlug(useParams().slug);
  const { data, state, error } = useWorkspace();
  if (state === "loading") return <div className="mq-guest-loading"><PalmMark /><span>Opening your digital destination…</span></div>;
  if (state === "error") return <div className="mq-guest-loading"><ShieldCheck /><h1>We couldn’t open this page</h1><p>{error}</p><Link to="/">Return to MerQato</Link></div>;
  if (state === "not-found" || !data.business || data.business.slug !== slug) {
    return <div className="mq-guest-loading"><Compass /><h1>This destination isn’t available</h1><p>Check the link or ask the business to publish their digital hub.</p><Link to="/">Return to MerQato</Link></div>;
  }
  return <GuestExperience />;
}

function GuestExperience() {
  const slug = resolveBusinessSlug(useParams().slug) || "";
  const location = useLocation();
  const navigate = useNavigate();
  const { data, mode, recordScan, refresh } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const params = new URLSearchParams(location.search);
  const tagKey = params.get("tag") || undefined;
  const passParam = params.get("pass") || "";
  const [portal, setPortal] = useState<GuestPortal | null>(data.guest ?? null);

  const loadPortal = useCallback(async () => {
    if (demo) return;
    try { setPortal(await live.getGuestPortal(slug)); }
    catch { /* Keep the last known pass if the network drops for a moment. */ }
  }, [slug, demo]);

  // A printed room QR link carries ?pass=CODE and signs this browser into that guest's portal.
  useEffect(() => {
    if (demo || !passParam || portal?.pass) return;
    let cancelled = false;
    void (async () => {
      try {
        await live.enterGuestPass(slug, passParam);
        const next = await live.getGuestPortal(slug);
        if (cancelled) return;
        setPortal(next);
        const clean = new URLSearchParams(location.search);
        clean.delete("pass");
        navigate(location.pathname + (clean.toString() ? `?${clean.toString()}` : "") + location.hash, { replace: true });
      } catch (cause) {
        if (!cancelled) toast.error(cause instanceof Error ? cause.message : "That room pass could not be opened.");
      }
    })();
    return () => { cancelled = true; };
  }, [demo, passParam, portal?.pass, slug, location.pathname, location.search, location.hash, navigate]);
  // Printed codes and NFC tags say what they are. Someone who opened a shared link did not scan anything.
  const source = params.get("source") === "nfc" ? "nfc" as const : params.get("source") === "qr" || tagKey ? "qr" as const : undefined;
  const scanKey = useRef("");
  useEffect(() => {
    if (!source) return;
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

  return (
    <div className="mq-guest-page" style={guestTheme(business)}>
      {!business.published && <p className="mq-guest-draft">Draft preview: only your team can open this page. <Link to={withDemo(`/dashboard/settings?business=${business.id}`, demo)}>Publish it</Link> to let guests in.</p>}
      {!demo && <GuestPassBar slug={business.slug} portal={portal} setPortal={setPortal} loadPortal={loadPortal} />}
      {section === "home" ? <GuestHome business={business} data={data} path={path} portal={portal} loadPortal={loadPortal} onOpenPass={() => document.getElementById("mq-guest-pass-entry")?.scrollIntoView({ behavior: "smooth" })} /> : <GuestSection section={section} business={business} data={data} path={path} demo={demo} portal={portal} loadPortal={loadPortal} />}
      <GuestAssistant slug={business.slug} businessName={business.name} page={section} enabled={!demo && Boolean(data.guestAssistantEnabled)} />
      <footer className="mq-guest-powered"><ShieldCheck /><span><b>{business.name}</b> · {business.location}</span></footer>
    </div>
  );
}

/** Room-based guest account entry and their own tab, shown at the top of every guest page. */
function GuestPassBar({ slug, portal, setPortal, loadPortal }: {
  slug: string;
  portal: GuestPortal | null;
  setPortal: (value: GuestPortal | null) => void;
  loadPortal: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const enter = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      await live.enterGuestPass(slug, code);
      setCode("");
      await loadPortal();
      setOpen(false);
      toast.success("Welcome to your room portal");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That pass code was not recognised.");
    } finally { setBusy(false); }
  };

  const leave = async () => {
    setBusy(true);
    try {
      await live.leaveGuestPass(slug);
      setPortal(null);
      setOpen(false);
      toast("You have left this room portal");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to leave the portal.");
    } finally { setBusy(false); }
  };

  if (!portal?.pass) {
    return <div className="mq-guest-pass-bar" id="mq-guest-pass-entry">
      <button type="button" className="mq-guest-pass-bar__toggle" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <KeyRound /><span>Room guest? Open your pass &amp; tab</span><ChevronRight />
      </button>
      {open && <form className="mq-guest-pass-form" onSubmit={(event) => void enter(event)}>
        <label>Your room pass code
          <input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="e.g. COCO-7F2K" autoComplete="off" spellCheck={false} />
        </label>
        <button className="mq-primary-button" disabled={busy}>{busy ? "Opening…" : "Open my portal"}</button>
        {error && <p className="mq-form-error">{error}</p>}
        <p className="mq-form-note"><ShieldCheck /> Your code is on your room card. Orders and payments stay private to your stay.</p>
      </form>}
    </div>;
  }

  const pass = portal.pass;
  return <div className="mq-guest-pass-bar is-signed-in">
    <div className="mq-guest-pass-bar__identity">
      <span><KeyRound /></span>
      <div><b>{pass.guestName} · {pass.roomLabel}</b><small>Pass {pass.passCode}</small></div>
    </div>
    <div className="mq-guest-pass-bar__status">
      {portal.settled
        ? <strong className="mq-guest-pass-settled"><CheckCircle2 /> Settled — nothing more to pay</strong>
        : <strong className="mq-guest-pass-owed">Tab {formatPeso(portal.outstanding)}</strong>}
      <button type="button" className="mq-text-button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>{open ? "Hide my tab" : "My tab"}</button>
      <button type="button" className="mq-text-button" disabled={busy} onClick={() => void leave()}>Leave</button>
    </div>
    {open && <div className="mq-guest-pass-tab">
      <h3>Your tab</h3>
      {portal.settled && pass.settlementReference && <p className="mq-form-note"><CheckCircle2 /> Settled with reference <b>{pass.settlementReference}</b>. You do not need to pay again.</p>}
      {portal.orders.length ? <ul>{portal.orders.map((order) => <li key={order.id}>
        <div><b>{order.reference}</b><small>{new Date(order.createdAt).toLocaleString()} · {order.paymentMethod}</small></div>
        <span>{order.items.map((line) => `${line.quantity}× ${line.name}`).join(", ")}</span>
        <div><b>{formatPeso(order.total)}</b><small className={order.paymentStatus === "paid" ? "is-paid" : ""}>{order.paymentStatus === "paid" ? "Paid" : order.paymentStatus === "pending_verification" ? "Verifying" : "Awaiting payment"}</small></div>
      </li>)}</ul> : <p className="mq-guest-placeholder">No charges on your room yet.</p>}
      {!portal.settled && <p className="mq-form-note"><ShieldCheck /> Settle with reception once, using one payment reference. Your tab will update here.</p>}
    </div>}
  </div>;
}

/** What each switch in My Digital Hub controls. A page opens while one of its switches is on; the contact page always does. */
const PAGE_SWITCHES: Record<string, string[]> = {
  menu: ["menu"], book: ["bookings", "tours", "spa"], payments: ["payments"], wifi: ["wifi"], rewards: ["promotions", "rewards"], feedback: ["feedback"],
};
const isPageOn = (business: Business, page: string) => !PAGE_SWITCHES[page]
  || (PAGE_SWITCHES[page].some((feature) => business.features.includes(feature)) && (page !== "wifi" || hasWifi(business)));

function GuestStay({ business, rooms, path }: { business: Business; rooms: RoomType[]; path: (section: string) => string }) {
  const { stayTitle, stayNotes, experiencesTitle, experiences } = guestInfo(business);
  const [selected, setSelected] = useState<RoomType | null>(null);
  const shown = rooms.filter((room) => room.description || room.imageUrl); // One with only units and rates is for the team's reports.
  return (
    <>
      {shown.length > 0 && <section className="mq-guest-rooms">
        <p className="mq-eyebrow">STAY WITH US</p>
        <h2>{stayTitle || "Our rooms"}</h2>
        <div className="mq-guest-rooms__list">
          {shown.map((room) => (
            <button type="button" key={room.id} className="mq-guest-room" onClick={() => setSelected(room)} aria-label={`View ${room.name}`}>
              {room.imageUrl && <img src={room.imageUrl} alt={room.name} loading="lazy" />}
              <div>
                {room.highlight && <small>{room.highlight}</small>}
                <h3>{room.name}</h3>
                <p>{room.description}</p>
                {room.details && <b>{room.details}</b>}
                <span className="mq-guest-room__more">View room <ChevronRight /></span>
              </div>
            </button>
          ))}
        </div>
        {stayNotes && <div className="mq-guest-rooms__notes">{stayNotes.split("\n").map((note, index) => <p key={index}>{note}</p>)}</div>}
      </section>}
      {selected && <div className="mq-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section className="mq-modal mq-guest-room-modal" role="dialog" aria-modal="true" aria-label={selected.name}>
          <header><div><small>{selected.highlight || "STAY WITH US"}</small><h2>{selected.name}</h2></div><button onClick={() => setSelected(null)} aria-label="Close room details"><X /></button></header>
          {selected.imageUrl && <img src={selected.imageUrl} alt={selected.name} />}
          <div className="mq-guest-room-modal__body">
            <p>{selected.description}</p>
            {selected.details && <p className="mq-guest-room-modal__details">{selected.details}</p>}
            {stayNotes && <div className="mq-guest-rooms__notes">{stayNotes.split("\n").map((note, index) => <p key={index}>{note}</p>)}</div>}
          </div>
          <Link className="mq-primary-button" to={`${path("book")}?service=${encodeURIComponent(selected.name)}`}>Request this room <ArrowRight /></Link>
        </section>
      </div>}
      {experiences.length > 0 && <section className="mq-guest-experiences">
        <p className="mq-eyebrow">WHILE YOU ARE HERE</p>
        <h2>{experiencesTitle || "Things to do"}</h2>
        <div className="mq-guest-experiences__grid">
          {experiences.map((item, index) => (
            <article key={index} className="mq-guest-experience">
              {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" />}
              <div><h3>{item.title}</h3><p>{item.description}</p></div>
            </article>
          ))}
        </div>
      </section>}
    </>
  );
}

function GuestReviews({ business, path }: { business: Business; path: (section: string) => string }) {
  return (
    <section className="mq-guest-reviews" aria-label="Reviews and feedback">
      <p className="mq-eyebrow">REVIEWS &amp; FEEDBACK</p>
      <h2>What guests are saying</h2>
      <p className="mq-guest-reviews__lead">{reviewScoreLine(business)} — plus one-tap instructions to leave your own Google review.</p>
      <GuestRatingPanel business={business} compact />
      <ReviewGuideCard business={business} feedbackPath={path("feedback")} headingLevel="h3" />
    </section>
  );
}

function GuestBrandMark({ business, className }: { business: Business; className: string }) {
  return business.logoUrl ? <img className={className} src={business.logoUrl} alt="" /> : <PalmMark className={className} />;
}

function GuestHome({ business, data, path, portal, loadPortal, onOpenPass }: { business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string; portal: GuestPortal | null; loadPortal: () => Promise<void>; onOpenPass: () => void }) {
  const images = guestCardImages(business.slug);
  const on = (feature: string) => business.features.includes(feature);
  const offer = on("promotions") ? data.promotions.find((promotion) => promotion.active) : undefined;
  const cards = [
    { label: "Menu & Order", image: images.menu, icon: Utensils, to: "menu", show: on("menu") },
    { label: "Guest Services", image: images.services, icon: BedDouble, to: "book", show: on("bookings") },
    { label: "Tours & Activities", image: images.tours, icon: Compass, to: "book", show: on("tours") },
    { label: "Book a Service", image: images.spa, icon: Flower2, to: "book", show: on("spa") },
  ].filter((card) => card.show);
  const more = [
    { label: "Payments", icon: CreditCard, to: "payments", show: isPageOn(business, "payments") && business.paymentMethods.some(isPaymentMethodVisible) },
    { label: "Rewards & Offers", icon: Sparkles, to: "rewards", show: isPageOn(business, "rewards") },
    { label: "Guest Wi-Fi", icon: Wifi, to: "wifi", show: isPageOn(business, "wifi") },
    { label: "Contact Reception", icon: Phone, to: "contact", show: true },
    { label: "Google Reviews", icon: Star, to: "feedback", show: isPageOn(business, "feedback") },
    { label: "Find Us", icon: MapPin, to: "contact", show: true },
  ].filter((item) => item.show);
  return (
    <>
      <section className="mq-guest-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(3, 20, 35, .38), rgba(3, 20, 35, .08)), linear-gradient(0deg, rgba(3,20,35,.42), transparent 65%), url(${business.heroImageUrl})` }}>
        <div className="mq-guest-hero__top"><Link to={path("home")} className="mq-guest-brand"><GuestBrandMark business={business} className="mq-guest-brand__logo" /><span><strong>{business.name}</strong><small>{business.category.toUpperCase()}</small></span></Link></div>
        <div className="mq-guest-hero__copy"><p>Welcome to</p><h1>{business.name}</h1><span />
          <p className="mq-guest-hero__tagline">{business.tagline}</p></div>
      </section>
      <div className="mq-guest-content">
        <div className="mq-guest-feature-grid">{cards.map(({ label, image, icon: Icon, to }) => <Link to={path(to)} className="mq-guest-feature" key={label} style={{ backgroundImage: `linear-gradient(0deg, rgba(3,18,24,.78), rgba(3,18,24,.04) 72%), url(${image})` }}><span className="mq-guest-feature__icon"><Icon /></span><b>{label}</b><ChevronRight /></Link>)}</div>
        {business.description && <section className="mq-guest-about"><p className="mq-eyebrow">ABOUT US</p><p>{business.description}</p></section>}
        <GuestStay business={business} rooms={data.rooms || []} path={path} />
        {!portal?.pass && <button type="button" className="mq-guest-pass-callout" onClick={onOpenPass}><KeyRound /><span><b>Staying with us?</b> Open your room pass to see your own tab and settle once.</span><ChevronRight /></button>}
        {isPageOn(business, "feedback") && hasReviewScores(business) && <GuestReviews business={business} path={path} />}
        <section className="mq-guest-more"><h2>Everything else you need</h2><div>{more.map(({ label, icon: Icon, to }) => <Link key={label} to={path(to!)}><Icon /><span>{label}</span><ChevronRight /></Link>)}</div></section>
        {offer && <Link to={path("rewards")} className="mq-guest-promotion" style={{ backgroundImage: `linear-gradient(90deg, rgba(5,25,30,.82), rgba(5,25,30,.18)), url(${offer.imageUrl})` }}><div><small>SPECIAL OFFER</small><strong>{offer.title}</strong><span>{offer.description}</span><b>View offer <ArrowRight /></b></div></Link>}
        <div className="mq-guest-social"><GuestBrandMark business={business} className="mq-guest-social__logo" /><span>Stay connected with us</span><div>{business.facebookUrl && <a href={business.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook /></a>}{business.instagramUrl && <a href={business.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram /></a>}{business.tripadvisorUrl && <a href={business.tripadvisorUrl} target="_blank" rel="noreferrer" aria-label="Tripadvisor"><Globe2 /></a>}</div></div>
      </div>
    </>
  );
}

function GuestSection({ section, business, data, path, demo, portal, loadPortal }: { section: string; business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string; demo: boolean; portal: GuestPortal | null; loadPortal: () => Promise<void> }) {
  const titles: Record<string, string> = { menu: "Menu & Order", book: "Book a Service", payments: "Payments", wifi: "Guest Wi-Fi", rewards: "Rewards & Offers", feedback: "Reviews & Feedback", contact: "Contact & Location" };
  return (
    <div className="mq-guest-subpage">
      <header className="mq-guest-subheader"><Link to={path("home")} aria-label="Back to home"><ArrowLeft /></Link><div><small>{business.name}</small><h1>{titles[section] || "Digital Hub"}</h1></div><Link to={path("home")} className="mq-guest-subheader__home"><MapPin /></Link></header>
      {isPageOn(business, section) ? <>
        {section === "menu" && <MenuFlow business={business} data={data} path={path} portal={portal} loadPortal={loadPortal} />}
        {section === "book" && <BookingFlow business={business} path={path} portal={portal} loadPortal={loadPortal} />}
        {section === "payments" && <PaymentsFlow business={business} demo={demo} path={path} />}
        {section === "wifi" && <WifiPanel business={business} />}
        {section === "rewards" && <RewardsFlow business={business} data={data} path={path} />}
        {section === "feedback" && <FeedbackFlow business={business} path={path} />}
        {section === "contact" && <ContactFlow business={business} />}
      </> : <div className="mq-guest-empty"><Compass /><h2>Not available right now</h2><p>Ask the {business.name} team for help.</p><Link to={path("home")}>Return home <ArrowRight /></Link></div>}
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

function MenuFlow({ business, data, path, portal, loadPortal }: { business: Business; data: ReturnType<typeof useWorkspace>["data"]; path: (section: string) => string; portal: GuestPortal | null; loadPortal: () => Promise<void> }) {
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
      <div className="mq-menu-list">{items.map((item) => <article className={`mq-menu-item ${!item.available ? "is-unavailable" : ""}`} key={item.id}>{item.imageUrl && <img src={item.imageUrl} alt="" />}<div><div className="mq-menu-item__title"><h2>{item.name}</h2>{item.special && <span><Sparkles /> Special</span>}</div><p>{item.description}</p><strong>{menuPriceLabel(item)}</strong>{!item.available && <small>Currently unavailable</small>}</div><button disabled={!item.available || item.price <= 0} onClick={() => add(item)} aria-label={`Add ${item.name} to order`}><Plus /></button></article>)}</div>
      {!items.length && <div className="mq-guest-empty"><Search /><h2>No dishes found</h2><p>Try another search or category.</p></div>}
      {count > 0 && <button className="mq-cart-bar" onClick={() => setCartOpen(true)}><span><ShoppingBagIcon count={count} /> View order</span><b>{formatPeso(total)} <ChevronRight /></b></button>}
      {cartOpen && <div className="mq-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}><section className="mq-modal mq-cart-modal" role="dialog" aria-modal="true" aria-label="Your order"><header><div><small>Your order</small><h2>{count} {count === 1 ? "item" : "items"}</h2></div><button onClick={() => setCartOpen(false)} aria-label="Close order"><X /></button></header><div className="mq-cart-lines">{cartItems.map(({ item, quantity }) => <div key={item.id}>{item.imageUrl && <img src={item.imageUrl} alt="" />}<span><b>{item.name}</b><small>{formatPeso(item.price)} each</small></span><div><button onClick={() => setCart((current) => ({ ...current, [item.id]: Math.max(0, quantity - 1) }))}><Minus /></button><b>{quantity}</b><button onClick={() => setCart((current) => ({ ...current, [item.id]: quantity + 1 }))}><Plus /></button></div></div>)}</div><OrderForm business={business} total={total} portal={portal} items={cartItems.map(({ item, quantity }) => ({ menuItemId: item.id, name: item.name, price: item.price, quantity }))} onSubmit={async (input) => { const order = await createOrder(input); setConfirmation(order); setCartOpen(false); void loadPortal(); }} /></section></div>}
    </div>
  );
}

function ShoppingBagIcon({ count }: { count: number }) {
  return <span className="mq-cart-count">{count}</span>;
}

function OrderForm({ business, total, portal, items, onSubmit }: { business: Business; total: number; portal: GuestPortal | null; items: Array<{ menuItemId: string; name: string; price: number; quantity: number }>; onSubmit: (input: { customerName: string; customerPhone: string; items: Array<{ menuItemId: string; name: string; price: number; quantity: number }>; total: number; paymentMethod: string }) => Promise<void> }) {
  const [name, setName] = useState(portal?.pass?.guestName || "");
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
  return <form className="mq-order-form" onSubmit={submit}><div className="mq-order-total"><span>Total</span><strong>{formatPeso(total)}</strong></div><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name for the order" /></label><label>Mobile number<input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+63…" /></label><label>Payment option<select value={payment} onChange={(event) => setPayment(event.target.value)}>{methods.map((method) => <option key={method}>{method}</option>)}</select></label><p className="mq-form-note"><ShieldCheck /> {portal?.pass ? "This charge goes on your room tab. Payment is confirmed only after reception verifies it." : "Payment is confirmed only after the business or payment provider verifies it."}</p>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Sending order…" : "Place order request"}<ArrowRight /></button></form>;
}

function OrderConfirmation({ order, business, path, onAgain }: { order: Order; business: Business; path: (section: string) => string; onAgain: () => void }) {
  const method = business.paymentMethods.find((item) => item.name === order.paymentMethod);
  return <div className="mq-confirmation"><span className="mq-confirmation__icon"><CheckCircle2 /></span><p className="mq-eyebrow">ORDER REQUEST RECEIVED</p><h2>Thank you, {order.customerName.split(" ")[0]}.</h2><p>Your order <b>{order.reference}</b> is with the business. It has not been marked as paid.</p><div className="mq-confirmation__total"><span>Total</span><strong>{formatPeso(order.total)}</strong></div><div className="mq-confirmation__payment"><CreditCard /><div><b>{order.paymentMethod}</b><p>{method?.instructions || "Please pay at the counter and keep your order reference."}</p>{method && <PaymentDetails method={method} />}<small>Status: {order.paymentStatus === "pending" ? "Awaiting payment / verification" : "Awaiting verification"}</small></div></div><button className="mq-primary-button" onClick={onAgain}>Start another order <ArrowRight /></button><Link to={path("home")}>Back to home</Link></div>;
}

function BookingFlow({ business, path, portal, loadPortal }: { business: Business; path: (section: string) => string; portal: GuestPortal | null; loadPortal: () => Promise<void> }) {
  const { createBooking } = useWorkspace();
  const serviceOptions = bookingServices(business);
  const { bookingNote } = guestInfo(business);
  const requestedService = new URLSearchParams(useLocation().search).get("service") || "";
  const [service, setService] = useState(serviceOptions.includes(requestedService) ? requestedService : (requestedService || serviceOptions[0]));
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [time, setTime] = useState("10:00");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState(portal?.pass?.guestName || "");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try { const booking = await createBooking({ service, guestName: name, phone, requestedDate: date, requestedTime: time, guests, notes }); setReference(booking.id.slice(-8).toUpperCase()); void loadPortal(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to send the request."); }
    finally { setBusy(false); }
  };
  if (reference) return <div className="mq-confirmation"><span className="mq-confirmation__icon"><CalendarDays /></span><p className="mq-eyebrow">REQUEST RECEIVED</p><h2>We’ll take it from here.</h2><p>Your {service.toLowerCase()} request <b>#{reference}</b> is pending. The business will confirm availability with you.</p><div className="mq-booking-summary"><CalendarDays /><div><b>{date} at {time}</b><span>{guests} {guests === 1 ? "guest" : "guests"} · {service}</span></div></div><Link className="mq-primary-button" to={path("home")}>Back to home <ArrowRight /></Link></div>;
  return <form className="mq-guest-form" onSubmit={submit}><div className="mq-form-intro"><CalendarDays /><div><h2>Request your visit</h2><p>Tell us what you need. This is a request, not a confirmed booking.</p></div></div><label>Service<select value={service} onChange={(event) => setService(event.target.value)}>{serviceOptions.map((item) => <option key={item}>{item}</option>)}</select></label>{bookingNote && <p className="mq-form-note"><Compass /> {bookingNote}</p>}<div className="mq-form-row"><label>Date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Time<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div><label>Number of guests<input required type="number" min={1} max={44} value={guests} onChange={(event) => setGuests(Number(event.target.value))} /></label><div className="mq-form-row"><label>Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" /></label><label>Mobile number<input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+63…" /></label></div><label>Anything we should know?<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Preferences, occasion, accessibility needs…" /></label>{error && <p className="mq-form-error">{error}</p>}<button className="mq-primary-button" disabled={busy}>{busy ? "Sending request…" : "Send booking request"}<ArrowRight /></button></form>;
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
      <GuestRatingPanel business={business} />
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
  const { arrivalIntro, arrival, included, websiteUrl } = guestInfo(business);
  const website = /^https?:\/\//i.test(websiteUrl) ? websiteUrl : "";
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
      {(arrivalIntro || arrival.length > 0 || included) && (
        <section className="mq-guest-info">
          <p className="mq-eyebrow">GETTING HERE</p>
          <h2>How to find us</h2>
          {arrivalIntro && <p>{arrivalIntro}</p>}
          {arrival.length > 0 && <ul>{arrival.map((step, index) => <li key={index}><b>{step.title}</b><span>{step.description}</span></li>)}</ul>}
          {included && <p className="mq-guest-info__note">{included}</p>}
          {website && <a href={website} target="_blank" rel="noreferrer" className="mq-secondary-button">Visit the official website <ArrowUpRight /></a>}
        </section>
      )}
      <GuestRatingPanel business={business} compact />
      <div className="mq-contact-social">
        {business.facebookUrl && <a href={business.facebookUrl} target="_blank" rel="noreferrer"><Facebook /> Facebook</a>}
        {business.instagramUrl && <a href={business.instagramUrl} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>}
        {business.tripadvisorUrl && <a href={business.tripadvisorUrl} target="_blank" rel="noreferrer"><Globe2 /> Tripadvisor</a>}
        {website && <a href={website} target="_blank" rel="noreferrer"><Globe2 /> {website.replace(/^https?:\/\/|\/$/g, "")}</a>}
      </div>
    </div>
  );
}
