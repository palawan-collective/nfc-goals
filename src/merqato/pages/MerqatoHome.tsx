import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BarChart3, CalendarCheck, Check, Compass, Facebook,
  Globe2, Instagram, LayoutDashboard, Menu, MessageCircleMore, MonitorSmartphone,
  Nfc, QrCode, RotateCw, ShieldCheck, ShoppingBag, Star, Store, Zap,
} from "lucide-react";
import DeviceShowcase from "../components/Showcase";
import PlatformFeatures from "../components/PlatformFeatures";
import Pricing from "../components/Pricing";
import { MerqatoLogo, PalmMark } from "../components/Brand";
import { withDemo } from "../utils";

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
            <a href="#platform">Platform</a><a href="#solutions">Solutions</a><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a>
          </nav>
          <div className="mq-marketing-nav__actions"><Link to="/dashboard">Open dashboard</Link><Link className="mq-button mq-button--light" to="/basics">Free QR codes <ArrowUpRight /></Link></div>
          <button className="mq-mobile-menu" type="button" aria-label="Open navigation" onClick={() => document.getElementById("mq-mobile-links")?.toggleAttribute("hidden")}><Menu /></button>
        </header>
        <div id="mq-mobile-links" className="mq-mobile-links" hidden><a href="#platform">Platform</a><a href="#solutions">Solutions</a><a href="#pricing">Pricing</a><Link to="/dashboard">Open dashboard</Link><Link to="/basics">Free QR codes</Link></div>
        <div className="mq-hero__inner">
          <div className="mq-hero__brand"><MerqatoLogo light /></div>
          <div className="mq-hero__copy"><h1>Your Business. In Your Control.</h1><p>Manage your digital presence, track activity and grow your business.</p><div className="mq-hero__ctas"><Link to="/basics">Start free with QR codes <ArrowRight /></Link><a href="#pricing">See pricing <ArrowUpRight /></a></div></div>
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

      <PlatformFeatures />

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

      <Pricing />

      <section className="mq-story" id="stories">
        <div className="mq-story__image" style={{ backgroundImage: `url(/images/merqato/resort-hero.jpg)` }}><span><PalmMark /> BUILT FOR PALAWAN</span></div>
        <div className="mq-story__copy"><p className="mq-eyebrow">LOCAL ROOTS. GLOBAL POSSIBILITY.</p><h2>Your business deserves<br /><em>a better first impression.</em></h2><p>Whether you are welcoming guests to a resort or serving your next regular customer, MerQato One makes every interaction feel effortless.</p><ul><li><Check /> No app installation or customer account needed to browse</li><li><Check /> Strict separation for every business and staff member</li><li><Check /> Hosting choices stay flexible as you grow</li></ul><Link to={withDemo("/dashboard?demo=1", true)}>Explore the owner dashboard <ArrowRight /></Link></div>
      </section>

      <section className="mq-cta"><img className="mq-cta__mark" src="/images/brand/palawan-collective-mark-dark.png" alt="" /><p className="mq-eyebrow">READY WHEN YOU ARE</p><h2>Bring your business<br /><em>together.</em></h2><p>One simple destination for your customers. One clear view for your team.</p><div><Link className="mq-button mq-button--coral" to="/basics">Create your free QR codes <ArrowRight /></Link><Link className="mq-button mq-button--ghost" to="/onboarding">Full operating system setup</Link><Link className="mq-button mq-button--ghost" to={withDemo("/g/cayo-coco-island-glamping?demo=1", true)}>View guest demo</Link></div></section>

      <footer className="mq-footer">
        <div className="mq-footer__top"><div><MerqatoLogo light /><p>MerQato One. Your business, in your control.</p><span>A Palawan Collective platform · Made with care in Palawan, Philippines.</span></div><div><b>Platform</b><a href="#platform">Features</a><a href="#solutions">Business templates</a><a href="#pricing">Pricing</a><Link to="/basics">Free QR codes</Link><Link to="/onboarding">Full setup</Link><Link to="/dashboard">Owner dashboard</Link></div><div><b>Explore</b><Link to={withDemo("/g/cayo-coco-island-glamping?demo=1", true)}>Guest experience</Link><Link to={withDemo("/dashboard?demo=1", true)}>Dashboard demo</Link><a href="#solutions">Business templates</a><Link to="/master-admin">Master administration</Link></div><div><b>Connect</b><a href="https://www.facebook.com/" target="_blank" rel="noreferrer"><Facebook /> Facebook</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><Instagram /> Instagram</a><a href="mailto:hello@merqato.digital"><MessageCircleMore /> Contact us</a></div></div>
        <div className="mq-footer__bottom"><span>© 2026 Palawan Collective · MerQato One. All rights reserved.</span><div><Link to="/dashboard">Owner dashboard</Link><Link to="/master-admin">Master admin</Link><a href="#platform">Privacy & security</a></div></div>
      </footer>
    </div>
  );
}
