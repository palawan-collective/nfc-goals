import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, QrCode, ShieldCheck, Users } from "lucide-react";

type Currency = "PHP" | "USD" | "EUR";
/** Transparent indicative conversion only. All prices are set and billed in Philippine pesos. */
const RATES: Record<Currency, { symbol: string; perPeso: number; rateNote: string }> = {
  PHP: { symbol: "₱", perPeso: 1, rateNote: "Prices in Philippine pesos (PHP)." },
  USD: { symbol: "$", perPeso: 1 / 58, rateNote: "Approximate USD equivalent at ₱58 = US$1. Billed in PHP." },
  EUR: { symbol: "€", perPeso: 1 / 63, rateNote: "Approximate EUR equivalent at ₱63 = €1. Billed in PHP." },
};

const money = (pesos: number, currency: Currency) => {
  const { symbol, perPeso } = RATES[currency];
  const value = currency === "PHP" ? pesos : Math.round(pesos * perPeso);
  return `${symbol}${value.toLocaleString("en-US")}`;
};

export default function Pricing() {
  const [currency, setCurrency] = useState<Currency>("PHP");
  return (
    <section className="mq-section mq-pricing" id="pricing">
      <div className="mq-section__heading">
        <div><p className="mq-eyebrow">CLEAR PRICING · NO SURPRISES</p><h2>Start free.<br /><em>Grow when you need to.</em></h2></div>
        <div className="mq-pricing__aside">
          <p>Only pay for the operating system when your property needs it. Every plan gives you your own owner account.</p>
          <div className="mq-pricing__currency" role="group" aria-label="Display currency">
            {(Object.keys(RATES) as Currency[]).map((code) => <button key={code} type="button" className={currency === code ? "is-active" : ""} onClick={() => setCurrency(code)} aria-pressed={currency === code}>{code}</button>)}
          </div>
          <small>{RATES[currency].rateNote}</small>
        </div>
      </div>
      <div className="mq-pricing-grid">
        <article className="mq-price-card">
          <div className="mq-price-card__head"><span className="mq-price-card__tag">FREE</span><h3>Just the basics</h3><p>QR codes only. Nothing extra.</p></div>
          <div className="mq-price-card__price"><strong>{money(0, currency)}</strong><span>forever</span></div>
          <ul>
            <li><Check /> Your own owner account</li>
            <li><Check /> Built-in QR code generator</li>
            <li><Check /> Wi-Fi join QR (scan to connect)</li>
            <li><Check /> Menu / digital hub QR + permanent link</li>
            <li><Check /> One-tap Google review QR</li>
            <li><Check /> Download print-ready SVG codes</li>
          </ul>
          <Link className="mq-button mq-button--dark" to="/basics">Create my free QR codes <ArrowRight /></Link>
          <small className="mq-price-card__fit"><QrCode /> One business · basic QR touchpoints</small>
        </article>

        <article className="mq-price-card is-featured">
          <div className="mq-price-card__head"><span className="mq-price-card__tag">SMALL PROPERTY</span><h3>Full operating system</h3><p>Everything behind your QR codes, ready to run.</p></div>
          <div className="mq-price-card__price"><strong>{money(5000, currency)}</strong><span>one-time setup</span><b>+ {money(1500, currency)} / month</b><em>maintenance &amp; storage</em></div>
          <ul>
            <li><Check /> Everything in Just the basics</li>
            <li><Check /> Full owner dashboard &amp; guest hub</li>
            <li><Check /> Menu &amp; catalog, orders, bookings, rooms &amp; rates</li>
            <li><Check /> Payments setup, Wi-Fi, offers, reviews &amp; loyalty</li>
            <li><Check /> QR / NFC displays and room-based guest passes</li>
            <li><Check /> Built-in AI agent &amp; guest assistant</li>
            <li><Check /> Reports, stock, staff access &amp; ongoing updates</li>
          </ul>
          <Link className="mq-button mq-button--coral" to="/onboarding">Start full setup <ArrowRight /></Link>
          <small className="mq-price-card__fit"><Users /> Designed for 1–8 units</small>
        </article>

        <article className="mq-price-card">
          <div className="mq-price-card__head"><span className="mq-price-card__tag">ENTERPRISE</span><h3>Multi-unit operation</h3><p>Set up with us, one on one.</p></div>
          <div className="mq-price-card__price"><strong>By meeting</strong><span>custom scope &amp; quote</span></div>
          <ul>
            <li><Check /> The complete operating system</li>
            <li><Check /> Built for 1–50 units</li>
            <li><Check /> One-on-one setup meeting with our team</li>
            <li><Check /> Structure, branding &amp; workflow configuration</li>
            <li><Check /> Guided migration and staff onboarding</li>
            <li><Check /> Dedicated ongoing support arrangement</li>
          </ul>
          <a className="mq-button mq-button--dark" href="mailto:agent@merqato.digital?subject=MerQato%20One%20Enterprise%20setup%20meeting">Arrange a setup meeting <ArrowRight /></a>
          <small className="mq-price-card__fit"><ShieldCheck /> Pricing agreed with you before work starts</small>
        </article>
      </div>
    </section>
  );
}
