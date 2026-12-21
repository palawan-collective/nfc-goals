import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BarChart3, CalendarCheck, Check, ChevronRight,
  CircleDollarSign, Clock3, Compass, CreditCard, Facebook, Globe2, Instagram,
  LayoutDashboard, Menu, MessageCircleMore, MonitorSmartphone, Nfc, QrCode, RotateCw, ShieldCheck,
  ShoppingBag, Sparkles, Star, Store, Wifi, Zap,
  type LucideIcon,
} from "lucide-react";
import DeviceShowcase from "../components/Showcase";
import { RewardsFeatureVisual } from "../components/FeatureVisuals";
import { MerqatoLogo, PalmMark } from "../components/Brand";
import { withDemo } from "../utils";

type PlatformFeatureVisual = "rewards";

type PlatformFeature = {
  icon: LucideIcon;
  title: string;
  copy: string;
  to: string;
  visual?: PlatformFeatureVisual;
  image?: string;
  imageAlt?: string;
};

const featureVisuals: Record<PlatformFeatureVisual, () => ReactElement> = {
  rewards: RewardsFeatureVisual,
};

const features: PlatformFeature[] = [
  { icon: Menu, title: "Menus, products & services", copy: "A beautiful catalogue with prices, photos and live availability.", image: "/images/merqato/features/menus.jpg", imageAlt: "All-day menu screen with dishes, prices and a scan-to-menu QR code for Table 04", to: "/g/cayo-coco-island-glamping/menu?demo=1" },
  { icon: ShoppingBag, title: "Orders & bookings", copy: "Let guests order or request a reservation without creating an account.", image: "/images/merqato/features/orders-bookings.jpg", imageAlt: "Order being prepared with its progress and a confirmed lagoon tour booking request", to: "/g/cayo-coco-island-glamping/book?demo=1" },
  { icon: CreditCard, title: "Flexible payments", copy: "GCash, Maya, QR Ph, Moretta Pay for foreign guests, bank-to-bank transfers, PayPal and payment links.", image: "/images/merqato/features/payments.jpg", imageAlt: "Cayo Coco payments screen showing Moretta Pay for foreign guests, GCash, Maya and QR Ph options", to: "/g/cayo-coco-island-glamping/payments?demo=1" },
  { icon: Wifi, title: "Guest Wi-Fi", copy: "Share network details securely from one branded destination — one-tap connect and instant QR.", image: "/images/merqato/features/guest-wifi.jpg", imageAlt: "Cayo Coco guest Wi-Fi screen with network name, password, one-tap connect button and join QR code", to: "/g/cayo-coco-island-glamping/wifi?demo=1" },
  { icon: Sparkles, title: "Promotions & rewards", copy: "Turn one-time guests into regulars with a digital loyalty pass, stamp rewards and polished offers — all in one place.", visual: "rewards", to: "/g/cayo-coco-island-glamping/rewards?demo=1" },
  { icon: Star, title: "Google reviews & feedback", copy: "Guide guests to your Google Business Profile in four taps — and keep private feedback in one place.", image: "/images/merqato/features/reviews-feedback.jpg", imageAlt: "Cayo Coco review screen with five gold stars, quick-pick highlights and a submit-to-Google button", to: "/g/cayo-coco-island-glamping/feedback?demo=1" },
];

const templates = [
  { id: "resort", name: "Resorts & Hotels", copy: "Dining, rooms, spa, tours and guest services.", image: "/images/merqato/guest-services.jpg", icon: Compass },
  { id: "restaurant", name: "Restaurants & Cafés", copy: "Menus, ordering, reservations and payments.", image: "/images/merqato/menu-lobster.jpg", icon: Menu },
  { id: "tours", name: "Tours & Activities", copy: "Packages and booking requests.", image: "/images/merqato/tours-lagoon.jpg", icon: Globe2 },
  { id: "services", name: "Services & Retail", copy: "Catalogues, appointments, offers and loyalty.", image: "/images/merqato/spa-service.jpg", icon: Store },
];

const steps = [
  {
    num: "01",
    tag: "Build",
    theme: "teal",
    icon: LayoutDashboard,
    title: "Create your digital home",
    copy: "Choose a template, add your branding and make it yours.",
    chips: ["Template", "Branding", "Content"],
    backTitle: "A home that feels like your business.",
    points: [
      "Pick a template built for your kind of business",
      "Add your logo, brand colours and contact details",
      "Edit menus, services and guest info — no code",
    ],
    mock: "home",
  },
  {
    num: "02",
    tag: "Connect",
    theme: "coral",
    icon: QrCode,
    title: "Connect QR & NFC",
    copy: "One permanent link for tables, rooms, reception and more.",
    chips: ["QR codes", "NFC tags", "One link"],
    backTitle: "One link. Every guest touchpoint.",
    points: [
      "Generate QR codes for tables, rooms and reception",
      "Pair NFC tags for a simple tap-to-open experience",
      "Change your content anytime — nothing to reprint",
    ],
    mock: "connect",
  },
  {
    num: "03",
    tag: "Grow",
    theme: "gold",
    icon: BarChart3,
    title: "Publish and grow",
    copy: "Update content instantly and see every guest interaction.",
    chips: ["Live updates", "Dashboard", "Reports"],
    backTitle: "Stay current and see what works.",
    points: [
      "Publish updates instantly across every touchpoint",
      "Track scans, orders and bookings in one dashboard",
      "Use guest feedback and offers to bring people back",
    ],
    mock: "grow",
  },
] as const;

function StepMock({ kind }: { kind: (typeof steps)[number]["mock"] }) {
  if (kind === "home") {
    return (
      <div className="mq-flip-card__mock mq-step-mock mq-step-mock--home" aria-hidden="true">
        <div className="mq-step-mock__bar"><span /><span /><span /><i>your-business</i><em>Live</em></div>
        <div className="mq-step-mock__home-body">
          <div className="mq-step-mock__thumbs">
            {templates.map((template) => <span key={template.id} style={{ backgroundImage: `url(${template.image})` }} />)}
          </div>
          <div className="mq-step-mock__brand">
            <div className="mq-step-mock__swatches"><i style={{ background: "#e87556" }} /><i style={{ background: "#7bd4a9" }} /><i style={{ background: "#e9c66d" }} /></div>
            <small>Brand kit</small>
            <b>Ready</b>
          </div>
        </div>
      </div>
    );
  }
  if (kind === "connect") {
    return (
      <div className="mq-flip-card__mock mq-step-mock mq-step-mock--connect" aria-hidden="true">
        <div className="mq-step-mock__qr"><QrCode /><span className="mq-step-mock__scan" /></div>
        <div className="mq-step-mock__link">
          <span className="mq-step-mock__link-top"><i /> One permanent link</span>
          <b>your-business</b>
          <small>Tap or scan to open</small>
        </div>
        <div className="mq-step-mock__nfc"><span><Nfc /></span><i /><i /></div>
      </div>
    );
  }
  return (
    <div className="mq-flip-card__mock mq-step-mock mq-step-mock--grow" aria-hidden="true">
      <div className="mq-step-mock__chart">
        <div className="mq-step-mock__chart-head"><span>Guest activity</span><em>Live</em></div>
        <div className="mq-step-mock__bars">
          {[36, 54, 44, 68, 58, 88].map((height, barIndex) => <span key={barIndex} style={{ height: `${height}%`, "--d": barIndex } as CSSProperties} />)}
        </div>
      </div>
      <div className="mq-step-mock__feed">
        <span><ShoppingBag /> New order</span>
        <span><CalendarCheck /> Booking request</span>
      </div>
    </div>
  );
}

function FlipCard({ step, index }: { step: (typeof steps)[number]; index: number }) {
  const [flipped, setFlipped] = useState(false);
  const Icon = step.icon;
  const toggle = (fromKeyboard = false) => {
    // Hover-capable pointers already preview the back on hover; only touch taps
    // and keyboard activation pin the flipped state.
    if (!fromKeyboard && typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    setFlipped((value) => !value);
  };
  return (
    <article
      className={`mq-flip-card mq-flip-card--${step.theme}${flipped ? " is-flipped" : ""}`}
      style={{ "--s": index } as CSSProperties}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={`Step ${step.num}: ${step.title}. ${flipped ? "Showing preview. Activate to flip back." : "Activate to preview."}`}
      onClick={() => toggle(false)}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(true); } }}
    >
      <div className="mq-flip-card__inner">
        <div className="mq-flip-card__face mq-flip-card__front">
          <span className="mq-flip-card__watermark" aria-hidden="true">{step.num}</span>
          <div className="mq-flip-card__top">
            <span className="mq-flip-card__num">{step.num}</span>
            <span className="mq-flip-card__tag">{step.tag}</span>
          </div>
          <div className="mq-flip-card__main">
            <span className="mq-flip-card__icon"><Icon /></span>
            <h3>{step.title}</h3>
            <p>{step.copy}</p>
            <div className="mq-flip-card__chips">{step.chips.map((chip) => <span key={chip}>{chip}</span>)}</div>
          </div>
          <div className="mq-flip-card__hint">
            <span>Flip to preview</span>
            <span className="mq-flip-card__flip"><RotateCw /></span>
          </div>
        </div>
        <div className="mq-flip-card__face mq-flip-card__back">
          <div className="mq-flip-card__top">
            <span className="mq-flip-card__num">{step.num}</span>
            <span className="mq-flip-card__tag">Included</span>
          </div>
          <StepMock kind={step.mock} />
          <div className="mq-flip-card__back-copy">
            <h3>{step.backTitle}</h3>
            <ul>{step.points.map((point) => <li key={point}><Check /><span>{point}</span></li>)}</ul>
          </div>
          <div className="mq-flip-card__hint mq-flip-card__hint--back">
            <span>Flip back</span>
            <span className="mq-flip-card__flip"><RotateCw /></span>
          </div>
        </div>
      </div>
    </article>
  );
}

function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setInView(true);
        observer.disconnect();
      }
    }, { threshold, rootMargin: "0px 0px -6% 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, inView };
}

export default function MerqatoHome() {
  const { ref: platformRef, inView: platformInView } = useInView<HTMLElement>(0.08);
  const { ref: featureGridRef, inView: featureGridInView } = useInView<HTMLDivElement>(0.12);
  const { ref: solutionsRef, inView: solutionsInView } = useInView<HTMLElement>(0.08);
  const { ref: howRef, inView: howInView } = useInView<HTMLElement>(0.08);
  const { ref: stepsRef, inView: stepsInView } = useInView<HTMLDivElement>(0.12);

  return (
    <div className="mq-marketing">
      <section className="mq-hero">
        <div className="mq-hero__shade" />
        <header className="mq-marketing-nav">
          <Link to="/" className="mq-marketing-nav__brand"><MerqatoLogo light /></Link>
          <nav aria-label="MerQato navigation">
            <a href="#platform">Platform</a><a href="#solutions">Solutions</a><a href="#how-it-works">How it works</a><a href="#stories">Stories</a>
          </nav>
          <div className="mq-marketing-nav__actions"><Link to="/dashboard">Sign in</Link><Link className="mq-button mq-button--light" to="/onboarding">Get started <ArrowUpRight /></Link></div>
          <button className="mq-mobile-menu" type="button" aria-label="Open navigation" onClick={() => document.getElementById("mq-mobile-links")?.toggleAttribute("hidden")}><Menu /></button>
        </header>
        <div id="mq-mobile-links" className="mq-mobile-links" hidden><a href="#platform">Platform</a><a href="#solutions">Solutions</a><Link to="/dashboard">Sign in</Link><Link to="/onboarding">Get started</Link></div>
        <div className="mq-hero__inner">
          <div className="mq-hero__brand"><MerqatoLogo light /></div>
          <div className="mq-hero__copy"><h1>Your Business. In Your Control.</h1><p>Manage your digital presence, track activity and grow your business.</p><div className="mq-hero__ctas"><a href="#platform">Explore the platform <ArrowRight /></a><Link to={withDemo("/g/cayo-coco-island-glamping?demo=1", true)}>View guest demo <ArrowUpRight /></Link></div></div>
          <div className="mq-hero__features">
            <div><QrCode /><span>QR & NFC<br /><b>Management</b></span></div>
            <div><BarChart3 /><span>Real-Time<br /><b>Analytics</b></span></div>
            <div><Zap /><span>Easy<br /><b>Management</b></span></div>
            <div><Star /><span>Happy<br /><b>Guests</b></span></div>
          </div>
        </div>
      </section>

      <DeviceShowcase />

      <section className="mq-promise-strip" aria-label="MerQato benefits">
        <div><Zap /><span><b>Update in</b>real-time</span></div>
        <div><ShieldCheck /><span><b>Secure &</b>private</span></div>
        <div><MonitorSmartphone /><span><b>Works on</b>any device</span></div>
        <div><PalmMark /><span><b>Built for</b>Palawan</span></div>
        <p>One scan. A complete experience.</p>
      </section>

      <section ref={platformRef} className={`mq-section mq-platform${platformInView ? " is-inview" : ""}`} id="platform">
        <div className="mq-section__heading"><div><p className="mq-eyebrow">ONE DESTINATION. EVERYTHING CONNECTED.</p><h2>Your business, beautifully<br /><em>within reach.</em></h2></div><p>From the first scan to the next visit, MerQato One brings your customer experience and daily operations together.</p></div>
        <div ref={featureGridRef} className={`mq-feature-grid${featureGridInView ? " is-inview" : ""}`}>{features.map(({ icon: Icon, title, copy, visual, image, imageAlt, to }, index) => {
          const Visual = visual ? featureVisuals[visual] : null;
          return <Link to={to} key={title} className="mq-feature-card" style={{ "--i": index } as CSSProperties} onPointerMove={(event) => { const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--mx", `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`); event.currentTarget.style.setProperty("--my", `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`); }}><div className={`mq-feature-card__media${Visual ? " mq-feature-card__media--visual" : ""}`}>{Visual ? <Visual /> : image ? <img src={image} alt={imageAlt ?? title} loading="lazy" decoding="async" /> : null}</div><div className="mq-feature-card__body"><div className="mq-feature-card__heading"><span className="mq-feature-card__icon"><Icon /></span><h3>{title}</h3></div><p>{copy}</p><span className="mq-text-link">Explore <ArrowUpRight /></span></div></Link>;
        })}</div>
        <div className="mq-platform__note"><span><QrCode /></span><p><b>One code. One permanent address.</b> QR codes and NFC tags point to the same guest destination, so your content can change without reprinting anything.</p><Link to="/onboarding">See how it works <ArrowRight /></Link></div>
      </section>

      <section ref={solutionsRef} className={`mq-section mq-solutions${solutionsInView ? " is-inview" : ""}`} id="solutions">
        <div className="mq-section__heading"><div><p className="mq-eyebrow">MADE FOR YOUR KIND OF BUSINESS</p><h2>One platform.<br /><em>Endless possibilities.</em></h2></div><p>Start with a thoughtful template, then enable only the features your business needs.</p></div>
        <div className="mq-template-grid">{templates.map(({ id, name, copy, image, icon: Icon }, index) => <Link to={`/onboarding?template=${id}`} className="mq-template-card" key={name} style={{ "--t": index } as CSSProperties}><img src={image} alt="" /><div className="mq-template-card__shade" /><span className="mq-template-card__icon"><Icon /></span><div><h3>{name}</h3><p>{copy}</p></div><ArrowUpRight /></Link>)}</div>
      </section>

      <section ref={howRef} className={`mq-section mq-how${howInView ? " is-inview" : ""}`} id="how-it-works">
        <div className="mq-section__heading mq-how__heading">
          <div><p className="mq-eyebrow">FROM SETUP TO SCAN</p><h2>Less setup.<br /><em>More business.</em></h2></div>
          <div className="mq-how__aside">
            <p>MerQato handles the technology so you can focus on giving your customers a great experience.</p>
            <Link className="mq-button mq-button--dark" to="/onboarding">Create your business <ArrowRight /></Link>
          </div>
        </div>
        <div ref={stepsRef} className={`mq-step-cards${stepsInView ? " is-inview" : ""}`}>
          {steps.map((step, index) => <FlipCard key={step.num} step={step} index={index} />)}
        </div>
      </section>

      <section className="mq-story" id="stories">
        <div className="mq-story__image" style={{ backgroundImage: `url(/images/merqato/resort-hero.jpg)` }}><span><PalmMark /> BUILT FOR PALAWAN</span></div>
        <div className="mq-story__copy"><p className="mq-eyebrow">LOCAL ROOTS. GLOBAL POSSIBILITY.</p><h2>Your business deserves<br /><em>a better first impression.</em></h2><p>Whether you are welcoming guests to a resort or serving your next regular customer, MerQato One makes every interaction feel effortless.</p><ul><li><Check /> No app installation or customer account needed to browse</li><li><Check /> Strict separation for every business and staff member</li><li><Check /> Hosting choices stay flexible as you grow</li></ul><Link to={withDemo("/dashboard?demo=1", true)}>Explore the owner dashboard <ArrowRight /></Link></div>
      </section>

      <section className="mq-cta"><img className="mq-cta__mark" src="/images/brand/palawan-collective-mark-dark.png" alt="" /><p className="mq-eyebrow">READY WHEN YOU ARE</p><h2>Bring your business<br /><em>together.</em></h2><p>One simple destination for your customers. One clear view for your team.</p><div><Link className="mq-button mq-button--coral" to="/onboarding">Get started with MerQato One <ArrowRight /></Link><Link className="mq-button mq-button--ghost" to={withDemo("/g/cayo-coco-island-glamping?demo=1", true)}>View the guest experience</Link></div></section>

      <footer className="mq-footer">
        <div className="mq-footer__top"><div><MerqatoLogo light /><p>MerQato One. Your business, in your control.</p><span>A Palawan Collective platform · Made with care in Palawan, Philippines.</span></div><div><b>Platform</b><a href="#platform">Features</a><a href="#solutions">Business templates</a><Link to="/onboarding">Onboarding</Link><Link to="/dashboard">Owner dashboard</Link></div><div><b>Explore</b><Link to={withDemo("/g/cayo-coco-island-glamping?demo=1", true)}>Guest experience</Link><Link to={withDemo("/dashboard?demo=1", true)}>Dashboard demo</Link><a href="#solutions">Business templates</a><Link to="/master-admin">Master administration</Link></div><div><b>Connect</b><a href="https://www.facebook.com/" target="_blank" rel="noreferrer"><Facebook /> Facebook</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><Instagram /> Instagram</a><a href="mailto:hello@merqato.digital"><MessageCircleMore /> Contact us</a></div></div>
        <div className="mq-footer__bottom"><span>© 2026 Palawan Collective · MerQato One. All rights reserved.</span><div><Link to="/dashboard">Owner sign in</Link><Link to="/master-admin">Master admin</Link><a href="#platform">Privacy & security</a></div></div>
      </footer>
    </div>
  );
}
