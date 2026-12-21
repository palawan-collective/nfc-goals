import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BarChart3, CalendarCheck, Check, ChevronRight,
  CircleDollarSign, Clock3, Compass, CreditCard, Facebook, Globe2, Instagram,
  LayoutDashboard, Menu, MessageCircleMore, MonitorSmartphone, QrCode, ShieldCheck,
  ShoppingBag, Sparkles, Star, Store, Wifi, Zap,
} from "lucide-react";
import DeviceShowcase from "../components/Showcase";
import { MerqatoLogo, PalmMark } from "../components/Brand";
import { withDemo } from "../utils";

const features = [
  { icon: Menu, title: "Menus, products & services", copy: "A beautiful catalogue with prices, photos and live availability.", to: "/g/island-escape/menu?demo=1" },
  { icon: ShoppingBag, title: "Orders & bookings", copy: "Let guests order or request a reservation without creating an account.", to: "/g/island-escape/book?demo=1" },
  { icon: CreditCard, title: "Flexible payments", copy: "GCash, Maya, QR Ph, payment links and bank instructions.", to: "/g/island-escape/payments?demo=1" },
  { icon: Wifi, title: "Guest Wi-Fi", copy: "Share network details securely from one branded destination.", to: "/g/island-escape/wifi?demo=1" },
  { icon: Sparkles, title: "Promotions & rewards", copy: "Keep guests informed and give them a reason to return.", to: "/g/island-escape/rewards?demo=1" },
  { icon: Star, title: "Reviews & feedback", copy: "Invite public Google reviews and private customer feedback.", to: "/g/island-escape/feedback?demo=1" },
];

const templates = [
  { id: "resort", name: "Resorts & Hotels", copy: "Dining, rooms, spa, tours and guest services.", image: "/images/merqato/guest-services.jpg", icon: Compass },
  { id: "restaurant", name: "Restaurants & Cafés", copy: "Menus, ordering, reservations and payments.", image: "/images/merqato/menu-lobster.jpg", icon: Menu },
  { id: "tours", name: "Tours & Activities", copy: "Packages and booking requests.", image: "/images/merqato/tours-lagoon.jpg", icon: Globe2 },
  { id: "services", name: "Services & Retail", copy: "Catalogues, appointments, offers and loyalty.", image: "/images/merqato/spa-service.jpg", icon: Store },
];

export default function MerqatoHome() {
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
          <div className="mq-hero__brand"><PalmMark /><span>MerQato<br /><b>One</b></span><i /></div>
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
        <div className="mq-feature-grid">{features.map(({ icon: Icon, title, copy, to }) => <Link to={to} key={title} className="mq-feature-card"><span className="mq-feature-card__icon"><Icon /></span><h3>{title}</h3><p>{copy}</p><span className="mq-text-link">Explore <ArrowUpRight /></span></Link>)}</div>
        <div className="mq-platform__note"><span><QrCode /></span><p><b>One code. One permanent address.</b> QR codes and NFC tags point to the same guest destination, so your content can change without reprinting anything.</p><Link to="/onboarding">See how it works <ArrowRight /></Link></div>
      </section>

      <section className="mq-section mq-solutions" id="solutions">
        <div className="mq-section__heading"><div><p className="mq-eyebrow">MADE FOR YOUR KIND OF BUSINESS</p><h2>One platform.<br /><em>Endless possibilities.</em></h2></div><p>Start with a thoughtful template, then enable only the features your business needs.</p></div>
        <div className="mq-template-grid">{templates.map(({ id, name, copy, image, icon: Icon }) => <Link to={`/onboarding?template=${id}`} className="mq-template-card" key={name}><img src={image} alt="" /><div className="mq-template-card__shade" /><span className="mq-template-card__icon"><Icon /></span><div><h3>{name}</h3><p>{copy}</p></div><ArrowUpRight /></Link>)}</div>
      </section>

      <section className="mq-section mq-how" id="how-it-works">
        <div className="mq-how__intro"><p className="mq-eyebrow">FROM SETUP TO SCAN</p><h2>Less setup.<br /><em>More business.</em></h2><p>MerQato handles the technology so you can focus on giving your customers a great experience.</p><Link className="mq-button mq-button--dark" to="/onboarding">Create your business <ArrowRight /></Link></div>
        <div className="mq-steps">
          <article><span>01</span><div><LayoutDashboard /><h3>Create your digital home</h3><p>Choose a template, add your branding and make it yours.</p></div></article>
          <article><span>02</span><div><QrCode /><h3>Connect QR & NFC</h3><p>One permanent link for tables, rooms, reception and more.</p></div></article>
          <article><span>03</span><div><BarChart3 /><h3>Publish and grow</h3><p>Update content instantly and see every guest interaction.</p></div></article>
        </div>
      </section>

      <section className="mq-story" id="stories">
        <div className="mq-story__image" style={{ backgroundImage: `url(/images/merqato/resort-hero.jpg)` }}><span><PalmMark /> BUILT FOR PALAWAN</span></div>
        <div className="mq-story__copy"><p className="mq-eyebrow">LOCAL ROOTS. GLOBAL POSSIBILITY.</p><h2>Your business deserves<br /><em>a better first impression.</em></h2><p>Whether you are welcoming guests to a resort or serving your next regular customer, MerQato One makes every interaction feel effortless.</p><ul><li><Check /> No app installation or customer account needed to browse</li><li><Check /> Strict separation for every business and staff member</li><li><Check /> Hosting choices stay flexible as you grow</li></ul><Link to={withDemo("/dashboard?demo=1", true)}>Explore the owner dashboard <ArrowRight /></Link></div>
      </section>

      <section className="mq-cta"><PalmMark /><p className="mq-eyebrow">READY WHEN YOU ARE</p><h2>Bring your business<br /><em>together.</em></h2><p>One simple destination for your customers. One clear view for your team.</p><div><Link className="mq-button mq-button--coral" to="/onboarding">Get started with MerQato One <ArrowRight /></Link><Link className="mq-button mq-button--ghost" to={withDemo("/g/island-escape?demo=1", true)}>View the guest experience</Link></div></section>

      <footer className="mq-footer">
        <div className="mq-footer__top"><div><MerqatoLogo light /><p>Your business. In your control.</p><span>Made with care in Palawan, Philippines.</span></div><div><b>Platform</b><a href="#platform">Features</a><a href="#solutions">Business templates</a><Link to="/onboarding">Onboarding</Link><Link to="/dashboard">Owner dashboard</Link></div><div><b>Explore</b><Link to={withDemo("/g/island-escape?demo=1", true)}>Guest experience</Link><Link to={withDemo("/dashboard?demo=1", true)}>Dashboard demo</Link><a href="#solutions">Business templates</a><Link to="/master-admin">Master administration</Link></div><div><b>Connect</b><a href="https://www.facebook.com/" target="_blank" rel="noreferrer"><Facebook /> Facebook</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><Instagram /> Instagram</a><a href="mailto:hello@merqato.digital"><MessageCircleMore /> Contact us</a></div></div>
        <div className="mq-footer__bottom"><span>© 2026 MerQato One. All rights reserved.</span><div><Link to="/dashboard">Owner sign in</Link><Link to="/master-admin">Master admin</Link><a href="#platform">Privacy & security</a></div></div>
      </footer>
    </div>
  );
}
