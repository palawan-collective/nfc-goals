import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, CalendarDays, Check, Copy, CreditCard, Leaf, Lock, QrCode, ShoppingBag, Smartphone, Sparkles, Star, Utensils, Wifi } from "lucide-react";
import { PalmMark } from "./Brand";

/**
 * Live, self-contained preview for the "Reviews & feedback" platform feature card.
 * Generic MerQato sample identity only — never a real client's logo, name or photos.
 */
export function ReviewFeatureVisual() {
  return (
    <div className="mq-fv mq-fv--reviews" aria-hidden="true">
      <div className="mq-fv__grid" />

      <div className="mq-fv-card mq-fv-guide">
        <div className="mq-fv-guide__head">
          <span className="mq-fv-guide__mark"><PalmMark /></span>
          <span className="mq-fv-guide__who">
            <small>YOUR BUSINESS</small>
            <b>Review guide</b>
          </span>
          <span className="mq-fv-guide__tag">4 steps</span>
        </div>
        <ol className="mq-fv-guide__steps">
          <li>
            <i>1</i>
            <span><b>Open the review page</b><small>Scan the table QR or tap the link</small></span>
          </li>
          <li>
            <i>2</i>
            <span><b>Find your Google listing</b><small>Open the Reviews tab</small></span>
          </li>
          <li>
            <i>3</i>
            <span><b>Tap your stars</b><small>Rate the visit from 1 to 5</small></span>
          </li>
          <li>
            <i>4</i>
            <span><b>Write and post</b><small>A few honest words is plenty</small></span>
          </li>
        </ol>
        <span className="mq-fv-guide__cta">Open Google review page</span>
      </div>

      <div className="mq-fv-card mq-fv-private">
        <small className="mq-fv-private__eyebrow">PRIVATE FEEDBACK</small>
        <b className="mq-fv-private__title">How was your visit?</b>
        <span className="mq-fv-private__stars">
          {[1, 2, 3, 4, 5].map((value) => <Star key={value} className="is-on" />)}
        </span>
        <span className="mq-fv-private__line" />
        <span className="mq-fv-private__line mq-fv-private__line--short" />
        <span className="mq-fv-private__cta">Send privately</span>
      </div>

      <span className="mq-fv__pill"><Star /> Google + private</span>
    </div>
  );
}

/**
 * Live preview for the "Promotions & rewards" platform feature card: a generic VIP loyalty
 * pass (stamps, QR, membership number) with floating offer tickets. Neutral sample identity only.
 */
export function RewardsFeatureVisual() {
  return (
    <div className="mq-fv mq-fv--rewards" aria-hidden="true">
      <div className="mq-fv__grid mq-fv__grid--rewards" />

      <div className="mq-fv-card mq-fv-vip">
        <svg className="mq-fv-vip__frond" viewBox="0 0 200 200">
          <path d="M188 12C134 24 86 54 52 96 38 114 27 137 23 164c23-4 46-15 64-29 42-34 77-74 101-123Z" fill="currentColor" />
          <path d="M180 20C138 66 100 108 66 152M124 52c-2 14 0 28 6 42M96 78c-2 12 1 24 8 36M150 40c-2 15 1 30 8 44" fill="none" stroke="#071f1c" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <div className="mq-fv-vip__top">
          <span className="mq-fv-vip__brand">
            <i><PalmMark /></i>
            <span><small>YOUR BRAND</small><b>Digital loyalty pass</b></span>
          </span>
          <span className="mq-fv-vip__tag">VIP</span>
        </div>
        <div className="mq-fv-vip__title"><strong>VIP</strong><em>Loyalty Card</em></div>
        <div className="mq-fv-vip__num"><b>033 654 3214 9532</b><span>VALID UNTIL 01/28</span></div>
        <div className="mq-fv-vip__body">
          <div className="mq-fv-vip__stamps">
            {Array.from({ length: 10 }, (_, index) => {
              const value = index + 1;
              const earned = value <= 4;
              const milestone = value === 5 || value === 10;
              return (
                <span key={value} className={`mq-fv-vip__stamp${earned ? " is-earned" : ""}${milestone ? " is-milestone" : ""}`}>
                  {earned ? <Leaf /> : milestone ? <Sparkles /> : value}
                </span>
              );
            })}
          </div>
          <div className="mq-fv-vip__qr">
            <QRCodeSVG value="https://go.merqato.digital/your-business" size={40} level="M" fgColor="#0c2b27" bgColor="#ffffff" />
            <small>SCAN &amp; STAMP</small>
          </div>
        </div>
        <div className="mq-fv-vip__foot"><span><b>4 / 10</b> stamps collected</span><span>Reward at 10</span></div>
      </div>

      <div className="mq-fv-card mq-fv-offer mq-fv-offer--a">
        <small>OFFER 01</small>
        <b>Island escape</b>
        <span><i /> Full-board stay</span>
      </div>
      <div className="mq-fv-card mq-fv-offer mq-fv-offer--b">
        <small>OFFER 02</small>
        <b>Beach dinner</b>
        <span><i /> Private table</span>
      </div>

      <span className="mq-fv__pill"><Sparkles /> Stamps + offers</span>
    </div>
  );
}

/**
 * Live preview for the "Menus, products & services" platform feature card: a live-style
 * menu card with category chips, dish rows, prices and a table QR. Generic sample identity only.
 */
export function MenuFeatureVisual() {
  const dishes = [
    { name: "Grilled catch of the day", meta: "Coconut rice · greens", price: "₱480", tone: "coral" },
    { name: "House special platter", meta: "For two to share", price: "₱720", tone: "teal" },
    { name: "Fresh calamansi cooler", meta: "Cold pressed", price: "₱120", tone: "amber" },
  ];
  return (
    <div className="mq-fv mq-fv--menu" aria-hidden="true">
      <div className="mq-fv__grid mq-fv__grid--menu" />

      <div className="mq-fv-card mq-fv-menu">
        <div className="mq-fv-menu__head">
          <span className="mq-fv-menu__mark"><PalmMark /></span>
          <span className="mq-fv-menu__who"><small>YOUR KITCHEN</small><b>All-day menu</b></span>
          <em><i /> Open</em>
        </div>
        <div className="mq-fv-menu__chips"><span className="is-on">Popular</span><span>Mains</span><span>Drinks</span><span>Sweets</span></div>
        <div className="mq-fv-menu__list">
          {dishes.map((dish) => (
            <div className="mq-fv-menu__item" key={dish.name}>
              <span className={`mq-fv-menu__dish is-${dish.tone}`}><i /></span>
              <span className="mq-fv-menu__copy"><b>{dish.name}</b><small>{dish.meta}</small></span>
              <span className="mq-fv-menu__price">{dish.price}</span>
            </div>
          ))}
        </div>
        <div className="mq-fv-menu__foot"><span><i /> Prices update live</span><span>12 items</span></div>
      </div>

      <div className="mq-fv-card mq-fv-menuqr">
        <QRCodeSVG value="https://go.merqato.digital/your-business/menu" size={40} level="M" fgColor="#0c2b27" bgColor="#ffffff" />
        <small>SCAN FOR MENU</small>
        <b>Table 04</b>
      </div>

      <div className="mq-fv-card mq-fv-note mq-fv-note--menu">
        <span className="mq-fv-note__icon is-coral"><Utensils /></span>
        <span><b>Sold-out items</b><small>Hide in one tap</small></span>
      </div>

      <span className="mq-fv__pill"><Utensils /> Scan-to-menu</span>
    </div>
  );
}

/**
 * Live preview for the "Orders & bookings" platform feature card: an order ticket,
 * a booking request card and a new-request toast. Generic sample identity only.
 */
export function OrdersFeatureVisual() {
  return (
    <div className="mq-fv mq-fv--orders" aria-hidden="true">
      <div className="mq-fv__grid mq-fv__grid--orders" />

      <div className="mq-fv-card mq-fv-ticket">
        <div className="mq-fv-ticket__head">
          <span><small>ORDER</small><b>#1042</b></span>
          <em>Preparing</em>
        </div>
        <div className="mq-fv-ticket__row"><span><i>2</i> Grilled catch of the day</span><b>₱960</b></div>
        <div className="mq-fv-ticket__row"><span><i>1</i> Calamansi cooler</span><b>₱120</b></div>
        <div className="mq-fv-ticket__total"><span>Total</span><b>₱1,080</b></div>
        <div className="mq-fv-ticket__steps">
          <span className="is-done"><i /><small>Received</small></span>
          <span className="is-now"><i /><small>Preparing</small></span>
          <span><i /><small>Ready</small></span>
        </div>
      </div>

      <div className="mq-fv-card mq-fv-book">
        <small>BOOKING REQUEST</small>
        <b>Lagoon tour for two</b>
        <span className="mq-fv-book__meta"><CalendarDays /> Sat, 14 Dec · 09:00</span>
        <span className="mq-fv-book__status"><Check /> Confirmed</span>
      </div>

      <div className="mq-fv-card mq-fv-toast">
        <span className="mq-fv-toast__dot" />
        <span><b>New request · Table for 2</b><small>Just now · no account needed</small></span>
      </div>

      <span className="mq-fv__pill"><ShoppingBag /> Orders + requests</span>
    </div>
  );
}

/**
 * Live preview for the "Flexible payments" platform feature card: a checkout sheet with
 * local payment methods, a QR-to-pay card and a payment-received receipt. Generic sample amounts.
 */
export function PaymentsFeatureVisual() {
  const methods = [
    { label: "GCash", tone: "blue", badge: "G", on: true },
    { label: "Maya", tone: "green", badge: "M", on: false },
    { label: "QR Ph", tone: "ink", badge: <QrCode />, on: false },
    { label: "Card / link", tone: "sand", badge: <CreditCard />, on: false },
  ];
  return (
    <div className="mq-fv mq-fv--payments" aria-hidden="true">
      <div className="mq-fv__grid mq-fv__grid--payments" />

      <div className="mq-fv-card mq-fv-pay">
        <div className="mq-fv-pay__head">
          <span><small>CHECKOUT</small><b>Pay your bill</b></span>
          <em><Lock /> Secure</em>
        </div>
        <div className="mq-fv-pay__amount"><strong>₱1,250</strong><small>Total due</small></div>
        <div className="mq-fv-pay__methods">
          {methods.map((method) => (
            <span key={method.label} className={`mq-fv-pay__method is-${method.tone}${method.on ? " is-on" : ""}`}>
              <i>{method.badge}</i>
              <small>{method.label}</small>
              {method.on && <em><Check /></em>}
            </span>
          ))}
        </div>
        <div className="mq-fv-pay__cta">Pay ₱1,250 <Lock /></div>
      </div>

      <div className="mq-fv-card mq-fv-payqr">
        <QRCodeSVG value="https://go.merqato.digital/your-business/payments" size={46} level="M" fgColor="#0c2b27" bgColor="#ffffff" />
        <small>SCAN TO PAY</small>
        <b>QR Ph · InstaPay</b>
      </div>

      <div className="mq-fv-card mq-fv-paid">
        <span><Check /></span>
        <span><b>Payment received</b><small>₱1,250 · GCash</small></span>
      </div>

      <span className="mq-fv__pill"><CreditCard /> Pay any way</span>
    </div>
  );
}

/**
 * Live preview for the "Guest Wi-Fi" platform feature card: a branded Wi-Fi access card
 * with network, hidden password, copy actions and a scan-to-join QR. Generic sample values only.
 */
export function WifiFeatureVisual() {
  return (
    <div className="mq-fv mq-fv--wifi" aria-hidden="true">
      <div className="mq-fv__grid mq-fv__grid--wifi" />

      <div className="mq-fv-card mq-fv-wifi">
        <div className="mq-fv-wifi__hero">
          <span className="mq-fv-wifi__ripple" />
          <span className="mq-fv-wifi__icon"><Wifi /></span>
          <small>STAY CONNECTED</small>
          <b>Guest Wi-Fi</b>
        </div>
        <div className="mq-fv-wifi__field">
          <span><small>NETWORK NAME</small><b>Island Guest</b></span>
          <em><Copy /> Copy</em>
        </div>
        <div className="mq-fv-wifi__field">
          <span><small>PASSWORD</small><b className="mq-fv-wifi__dots">••••••••</b></span>
          <em><Copy /> Copy</em>
        </div>
        <div className="mq-fv-wifi__cta">
          <span><b>Copy &amp; connect</b><small>One tap copies both details</small></span>
          <ArrowRight />
        </div>
        <div className="mq-fv-wifi__qr">
          <span><b>Scan to connect directly</b><small>Point your camera at the code</small></span>
          <i><QRCodeSVG value="WIFI:T:WPA;S:Island Guest;P:sample-guest-pass;;" size={48} level="M" fgColor="#123b36" bgColor="#ffffff" /></i>
        </div>
      </div>

      <div className="mq-fv-card mq-fv-note mq-fv-note--wifi">
        <span className="mq-fv-note__icon is-teal"><Smartphone /></span>
        <span><b>No app needed</b><small>Works on any phone</small></span>
      </div>

      <span className="mq-fv__pill"><Wifi /> Wi-Fi by QR</span>
    </div>
  );
}
