import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BarChart3, CalendarCheck, Check, ChevronRight,
  CircleDollarSign, Clock3, Compass, CreditCard, Facebook, Globe2, Instagram,
  LayoutDashboard, Menu, MessageCircleMore, MonitorSmartphone, QrCode, ShieldCheck,
  ShoppingBag, Sparkles, Star, Store, Wifi, Zap,
} from "lucide-react";
import DeviceShowcase from "../components/Showcase";
import { CollectiveLogo, PalmMark } from "../components/Brand";
import { withDemo } from "../utils";

const features = [
  { icon: Menu, title: "Menus, products & services", copy: "A beautiful catalogue with prices, photos and live availability.", to: "/g/island-escape/menu?demo=1", image: "/images/merqato/menu-lobster.jpg", alt: "Digital menu preview with dish photos, prices and a QR code to scan" },
  { icon: ShoppingBag, title: "Orders & bookings", copy: "Let guests order or request a reservation without creating an account.", to: "/g/island-escape/book?demo=1", image: "/images/merqato/guest-services.jpg", alt: "Order ticket and booking request previews" },
  { icon: CreditCard, title: "Flexible payments", copy: "GCash, Maya, QR Ph, payment links and bank instructions.", to: "/g/island-escape/payments?demo=1", image: "/images/merqato/resort-hero.jpg", alt: "Checkout preview with GCash, Maya, QR Ph and card or link options" },
  { icon: Wifi, title: "Guest Wi-Fi", copy: "Share network details securely from one branded destination.", to: "/g/island-escape/wifi?demo=1", image: "/images/merqato/spa-service.jpg", alt: "Guest Wi-Fi access card with network name, password and QR code" },
  { icon: Sparkles, title: "Promotions & rewards", copy: "Keep guests informed and give them a reason to return.", to: "/g/island-escape/rewards?demo=1", image: "/images/merqato/tours-lagoon.jpg", alt: "Promotion ticket and loyalty stamp card preview" },
  { icon: Star, title: "Reviews & feedback", copy: "Invite public Google reviews and private customer feedback.", to: "/g/island-escape/feedback?demo=1", image: "/images/merqato/menu-lobster.jpg", alt: "Guest feedback form with star rating and public review option" },
];

const flipSteps = [
  {
    number: "01", label: "Build", icon: LayoutDashboard, title: "Create your digital home",
    copy: "Choose a template, add your branding and make it yours.",
    chips: ["Template", "Branding", "Content"],
    backTitle: "A home that feels like your business.",
    points: ["Pick a template built for your kind of business", "Add your logo, brand colours and contact details", "Edit menus, services and guest info — no code"],
  },
  {
    number: "02", label: "Connect", icon: QrCode, title: "Connect QR & NFC",
    copy: "One permanent link for tables, rooms, reception and more.",
    chips: ["QR codes", "NFC tags", "One link"],
    backTitle: "One link. Every guest touchpoint.",
    points: ["Generate QR codes for tables, rooms and reception", "Pair NFC tags for a simple tap-to-open experience", "Change your content anytime — nothing to reprint"],
  },
  {
    number: "03", label: "Grow", icon: BarChart3, title: "Publish and grow",
    copy: "Update content instantly and see every guest interaction.",
    chips: ["Live updates", "Dashboard", "Reports"],
    backTitle: "Stay current and see what works.",
    points: ["Publish updates instantly across every touchpoint", "Track scans, orders and bookings in one dashboard", "Use guest feedback and offers to bring people back"],
  },
];

const templates = [
  { id: "resort", name: "Resorts & Hotels", copy: "Dining, rooms, spa, tours and guest services.", image: "/images/merqato/guest-services.jpg", icon: Compass },
  { id: "restaurant", name: "Restaurants & Cafés", copy: "Menus, ordering, reservations and payments.", image: "/images/merqato/menu-lobster.jpg", icon: Menu },
  { id: "tours", name: "Tours & Activities", copy: "Packages and booking requests.", image: "/images/merqato/tours-lagoon.jpg", icon: Globe2 },
  { id: "services", name: "Services & Retail", copy: "Catalogues, appointments, offers and loyalty.", image: "/images/merqato/spa-service.jpg", icon: Store },
];

export default function MerqatoHome() {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  return (
    <div className="mq-marketing">
      <section className="mq-hero">
        <div className="mq-hero__shade" />
        <header className="mq-marketing-nav">
          <Link to="/" className="mq-marketing-nav__brand" aria-label="Palawan Collective — home"><CollectiveLogo /></Link>
          <nav aria-label="MerQato navigation">
            <a href="#platform">Platform</a><a href="#solutions">Solutions</a><a href="#how-it-works">How it works</a><a href="#stories">Stories</a>
          </nav>
          <div className="mq-marketing-nav__actions"><Link to="/dashboard">Sign in</Link><Link className="mq-button mq-button--light" to="/onboarding">Get started <ArrowUpRight /></Link></div>
          <button className="mq-mobile-menu" type="button" aria-label="Open navigation" onClick={() => document.getElementById("mq-mobile-links")?.toggleAttribute("hidden")}><Menu /></button>
        </header>
        <div id="mq-mobile-links" className="mq-mobile-links" hidden><a href="#platform">Platform</a><a href="#solutions">Solutions</a><Link to="/dashboard">Sign in</Link><Link to="/onboarding">Get started</Link></div>
        <div className="mq-hero__inner">
          <div className="mq-hero__brand"><CollectiveLogo className="mq-hero__collective-logo" /></div>
          <div className="mq-hero__copy"><h1>Your Business. In Your Control.</h1><p>Manage your digital presence, track activity and grow your business.</p><div className="mq-hero__ctas"><a href="#platform">Explore the platform <ArrowRight /></a><Link to={withDemo("/g/island-escape?demo=1", true)}>View guest demo <ArrowUpRight /></Link></div></div>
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

      <section className="mq-section mq-platform" id="platform">
        <div className="mq-section__heading"><div><p className="mq-eyebrow">ONE DESTINATION. EVERYTHING CONNECTED.</p><h2>Your business, beautifully<br /><em>within reach.</em></h2></div><p>From the first scan to the next visit, MerQato One brings your customer experience and daily operations together.</p></div>
        <div className="mq-feature-grid">{features.map(({ icon: Icon, title, copy, to, image, alt }) => <Link to={to} key={title} className="mq-feature-card mq-feature-card--photo"><img className="mq-feature-card__image" src={image} alt={alt} loading="lazy" /><span className="mq-feature-card__icon"><Icon /></span><h3>{title}</h3><p>{copy}</p><span className="mq-text-link">Explore <ArrowUpRight /></span></Link>)}</div>
        <div className="mq-platform__note"><span><QrCode /></span><p><b>One code. One permanent address.</b> QR codes and NFC tags point to the same guest destination, so your content can change without reprinting anything.</p><Link to="/onboarding">See how it works <ArrowRight /></Link></div>
      </section>

      <section className="mq-section mq-solutions" id="solutions">
        <div className="mq-section__heading"><div><p className="mq-eyebrow">MADE FOR YOUR KIND OF BUSINESS</p><h2>One platform.<br /><em>Endless possibilities.</em></h2></div><p>Start with a thoughtful template, then enable only the features your business needs.</p></div>
        <div className="mq-template-grid">{templates.map(({ id, name, copy, image, icon: Icon }) => <Link to={`/onboarding?template=${id}`} className="mq-template-card" key={name}><img src={image} alt="" /><div className="mq-template-card__shade" /><span className="mq-template-card__icon"><Icon /></span><div><h3>{name}</h3><p>{copy}</p></div><ArrowUpRight /></Link>)}</div>
      </section>

      <section className="mq-section mq-how" id="how-it-works">
        <div className="mq-how__intro"><p className="mq-eyebrow">FROM SETUP TO SCAN</p><h2>Less setup.<br /><em>More business.</em></h2><p>MerQato handles the technology so you can focus on giving your customers a great experience.</p><Link className="mq-button mq-button--dark" to="/onboarding">Create your business <ArrowRight /></Link></div>
        <div className="mq-flip-grid">{flipSteps.map(({ number, label, icon: Icon, title, copy, chips, backTitle, points }) => {
          const isFlipped = Boolean(flipped[number]);
          return (
            <div key={number} className={`mq-flip-card${isFlipped ? " is-flipped" : ""}`}>
              <div className="mq-flip-card__inner">
                <article className="mq-flip-card__face mq-flip-card__front">
                  <div className="mq-flip-card__top"><span className="mq-flip-card__number">{number}</span><span className="mq-flip-card__label">{label}</span></div>
                  <Icon className="mq-flip-card__icon" />
                  <h3>{title}</h3><p>{copy}</p>
                  <ul className="mq-flip-card__chips">{chips.map((chip) => <li key={chip}>{chip}</li>)}</ul>
                  <button type="button" className="mq-flip-card__toggle" onClick={() => setFlipped((current) => ({ ...current, [number]: true }))} aria-label={`Flip ${title} card to preview`}>Flip to preview <ArrowRight /></button>
                </article>
                <article className="mq-flip-card__face mq-flip-card__back" aria-hidden={!isFlipped}>
                  <div className="mq-flip-card__top"><span className="mq-flip-card__number">{number}</span><span className="mq-flip-card__label">Included</span></div>
                  <h3>{backTitle}</h3>
                  <ul className="mq-flip-card__points">{points.map((point) => <li key={point}><Check /> {point}</li>)}</ul>
                  <button type="button" className="mq-flip-card__toggle" onClick={() => setFlipped((current) => ({ ...current, [number]: false }))} aria-label={`Flip ${title} card back`}>Flip back <ArrowRight /></button>
                </article>
              </div>
            </div>
          );
        })}</div>
      </section>

      <section className="mq-story" id="stories">
        <div className="mq-story__image" style={{ backgroundImage: `url(/images/merqato/resort-hero.jpg)` }}><span><PalmMark /> BUILT FOR PALAWAN</span></div>
        <div className="mq-story__copy"><p className="mq-eyebrow">LOCAL ROOTS. GLOBAL POSSIBILITY.</p><h2>Your business deserves<br /><em>a better first impression.</em></h2><p>Whether you are welcoming guests to a resort or serving your next regular customer, MerQato One makes every interaction feel effortless.</p><ul><li><Check /> No app installation or customer account needed to browse</li><li><Check /> Strict separation for every business and staff member</li><li><Check /> Hosting choices stay flexible as you grow</li></ul><Link to={withDemo("/dashboard?demo=1", true)}>Explore the owner dashboard <ArrowRight /></Link></div>
      </section>

      <section className="mq-cta"><PalmMark /><p className="mq-eyebrow">READY WHEN YOU ARE</p><h2>Bring your business<br /><em>together.</em></h2><p>One simple destination for your customers. One clear view for your team.</p><div><Link className="mq-button mq-button--coral" to="/onboarding">Get started with MerQato One <ArrowRight /></Link><Link className="mq-button mq-button--ghost" to={withDemo("/g/island-escape?demo=1", true)}>View the guest experience</Link></div></section>

      <footer className="mq-footer">
        <div className="mq-footer__top"><div><CollectiveLogo /><p>Your business. In your control.</p><span>Made with care in Palawan, Philippines.</span></div><div><b>Platform</b><a href="#platform">Features</a><a href="#solutions">Business templates</a><Link to="/onboarding">Onboarding</Link><Link to="/dashboard">Owner dashboard</Link></div><div><b>Explore</b><Link to={withDemo("/g/island-escape?demo=1", true)}>Guest experience</Link><Link to={withDemo("/dashboard?demo=1", true)}>Dashboard demo</Link><a href="#solutions">Business templates</a><Link to="/master-admin">Master administration</Link></div><div><b>Connect</b><a href="https://www.facebook.com/" target="_blank" rel="noreferrer"><Facebook /> Facebook</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><Instagram /> Instagram</a><a href="mailto:hello@merqato.digital"><MessageCircleMore /> Contact us</a></div></div>
        <div className="mq-footer__bottom"><span>© 2026 MerQato One. All rights reserved.</span><div><Link to="/dashboard">Owner sign in</Link><Link to="/master-admin">Master admin</Link><a href="#platform">Privacy & security</a></div></div>
      </footer>
    </div>
  );
}
