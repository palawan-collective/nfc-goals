import { QRCodeSVG } from "qrcode.react";
import { Leaf, Sparkles, Star } from "lucide-react";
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
