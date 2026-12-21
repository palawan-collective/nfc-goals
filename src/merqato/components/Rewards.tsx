import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, Gift, Nfc, Smartphone, Sparkles, Stamp } from "lucide-react";
import type { Business, LoyaltyMember, Promotion } from "../types";

export const LOYALTY_STAMP_GOAL = 10;
const MILESTONES = new Set([5, 10]);

function digitsOnly(value: string) {
  return (value || "").replace(/\D/g, "");
}

/**
 * Stable membership number derived from the member record (phone, reward code and join date).
 * Grouped like a printed pass: 033 654 3214 9532.
 */
export function loyaltyMemberNumber(member?: LoyaltyMember): string {
  if (!member) return "000 000 0000 0000";
  const joined = member.createdAt ? String(new Date(member.createdAt).getTime()) : "0";
  const digits = `${digitsOnly(member.phone)}${digitsOnly(member.rewardCode)}${joined}`.padEnd(14, "0").slice(0, 14);
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10, 14)}`;
}

/** Pass expiry: 12 months after joining. Returns MM/YY. */
export function loyaltyValidUntil(member?: LoyaltyMember, now: Date = new Date()): string {
  const joined = member?.createdAt ? new Date(member.createdAt) : now;
  const valid = new Date(joined.getTime());
  valid.setFullYear(valid.getFullYear() + 1);
  return `${String(valid.getMonth() + 1).padStart(2, "0")}/${String(valid.getFullYear()).slice(-2)}`;
}

/** The member whose pass is shown in the shared guest hub: first active member with stamps. */
export function featuredLoyaltyMember(loyalty: LoyaltyMember[] = []): LoyaltyMember | undefined {
  return loyalty.find((member) => member.active && member.stamps > 0)
    ?? loyalty.find((member) => member.active)
    ?? loyalty[0];
}

function StampLeaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21c-5.2-2.8-7.9-7.4-6.6-13.6C10 6.6 14.2 4.2 19 4c.4 5-1.2 9.6-4.6 12.6-1 .9-1.6 2.3-2.4 4.4Z" fill="currentColor" />
      <path d="M12 20.5c.5-4.2 2-8 4.7-11.4M10.2 15.5c1.7-.2 3.3-.8 4.8-1.9M12.6 11.2c-.1-1.5.2-3 .8-4.5" fill="none" stroke="#0c2b27" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function PassFrond({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <path d="M188 12C134 24 86 54 52 96 38 114 27 137 23 164c23-4 46-15 64-29 42-34 77-74 101-123Z" fill="currentColor" />
      <path d="M180 20C138 66 100 108 66 152M124 52c-2 14 0 28 6 42M96 78c-2 12 1 24 8 36M150 40c-2 15 1 30 8 44M100 104c14 2 28 0 42-7M68 130c13 2 26 0 38-6" fill="none" stroke="#071f1c" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function VipPass({
  business,
  member,
  qrUrl,
  sample,
}: {
  business: Business;
  member?: LoyaltyMember;
  qrUrl: string;
  sample: boolean;
}) {
  const stamps = Math.max(0, Math.min(LOYALTY_STAMP_GOAL, member?.stamps ?? 0));
  const passNumber = loyaltyMemberNumber(member);
  const validUntil = loyaltyValidUntil(member);
  const memberName = member?.name || "Island Guest";
  return (
    <div className="mq-vip-wrap">
      <section className={`mq-vip${sample ? " mq-vip--sample" : ""}`} aria-label="Digital loyalty pass">
        <PassFrond className="mq-vip__frond mq-vip__frond--tr" />
        <PassFrond className="mq-vip__frond mq-vip__frond--bl" />
        <header className="mq-vip__top">
          <span className="mq-vip__brand">
            {business.logoUrl
              ? <img src={business.logoUrl} alt="" />
              : <span className="mq-vip__brand-fallback"><Sparkles /></span>}
            <span className="mq-vip__brand-copy">
              <b>{business.name}</b>
              <small>ISLAND GLAMPING</small>
            </span>
          </span>
          <span className="mq-vip__pass"><small>DIGITAL PASS</small><Nfc /></span>
        </header>

        <div className="mq-vip__title">
          <strong>VIP</strong>
          <em>Loyalty Pass</em>
        </div>

        <div className="mq-vip__number-row">
          <b className="mq-vip__number">{passNumber}</b>
          <span className="mq-vip__nfc" aria-hidden="true"><Nfc /></span>
          <span className="mq-vip__valid"><small>VALID UNTIL</small><b>{validUntil}</b></span>
        </div>
        <div className="mq-vip__member">
          <span><small>MEMBER</small><b>{memberName}</b></span>
          {sample && <em>SAMPLE PASS</em>}
        </div>

        <div className="mq-vip__body">
          <div className="mq-vip__stamps">
            <div
              className="mq-vip__stamp-grid"
              role="img"
              aria-label={`${stamps} of ${LOYALTY_STAMP_GOAL} stamps collected`}
            >
              {Array.from({ length: LOYALTY_STAMP_GOAL }, (_, index) => {
                const value = index + 1;
                const earned = value <= stamps;
                const milestone = MILESTONES.has(value);
                return (
                  <span
                    key={value}
                    className={`mq-vip__stamp${earned ? " is-earned" : ""}${milestone ? " is-milestone" : ""}`}
                    data-stamp={value}
                  >
                    {earned ? <StampLeaf /> : milestone ? <Gift /> : <i>{value}</i>}
                  </span>
                );
              })}
            </div>
            <div className="mq-vip__stamp-meta">
              <b>{stamps} / {LOYALTY_STAMP_GOAL} stamps collected</b>
              <small>Show this pass at reception to collect a stamp</small>
            </div>
          </div>
          <div className="mq-vip__side">
            <div className="mq-vip__qr">
              <QRCodeSVG value={qrUrl} size={82} level="M" fgColor="#0c2b27" bgColor="#ffffff" />
            </div>
            <div className="mq-vip__side-copy">
              <b>Scan to open this pass</b>
              <small>Opens this page on your phone.</small>
            </div>
          </div>
        </div>

        <footer className="mq-vip__foot">
          <div className="mq-vip__reward">
            <span className="mq-vip__reward-icon"><Gift /></span>
            <span><b>5 stamps</b><small>Mid-card treat</small></span>
          </div>
          <div className="mq-vip__reward">
            <span className="mq-vip__reward-icon"><Sparkles /></span>
            <span><b>10 stamps</b><small>Full-card reward</small></span>
          </div>
        </footer>
      </section>
      <p className="mq-vip__note">
        {sample
          ? "Sample pass for the preview — member and stamps are demo data. Real stamps and current rewards are confirmed at reception."
          : "Stamps and current rewards are confirmed at reception."}
      </p>
    </div>
  );
}

function OffersList({ promotions, path }: { promotions: Promotion[]; path: (section: string) => string }) {
  if (!promotions.length) {
    return (
      <div className="mq-offer-empty">
        <Sparkles />
        <b>No offers published right now</b>
        <span>Ask reception about seasonal experiences and packages during your stay.</span>
      </div>
    );
  }
  return (
    <div className="mq-offer-list">
      {promotions.map((promotion, index) => (
        <article className="mq-offer" key={promotion.id} style={{ "--i": index } as CSSProperties}>
          <div className="mq-offer__media">
            <img src={promotion.imageUrl} alt="" loading="lazy" />
            <span className="mq-offer__num">{String(index + 1).padStart(2, "0")}</span>
            <span className="mq-offer__tag">CURRENT OFFER</span>
          </div>
          <div className="mq-offer__body">
            <h3>{promotion.title}</h3>
            <p>{promotion.description}</p>
            <Link to={path("contact")} className="mq-offer__cta">Arrange with reception <ArrowRight /></Link>
          </div>
        </article>
      ))}
    </div>
  );
}

/**
 * Guest "Rewards & Offers" hub: a premium digital VIP loyalty pass (stamps, QR, membership number)
 * followed by the business's published offers. Loyalty members and stamps are sample data in the
 * build-stage workspace and are labelled as such; offers come from the business's promotions list.
 */
export function RewardsHub({
  business,
  loyalty,
  promotions,
  path,
  qrUrl,
  sample,
}: {
  business: Business;
  loyalty: LoyaltyMember[];
  promotions: Promotion[];
  path: (section: string) => string;
  qrUrl: string;
  sample: boolean;
}) {
  const member = featuredLoyaltyMember(loyalty);
  const activeOffers = promotions.filter((promotion) => promotion.active).sort((a, b) => a.displayOrder - b.displayOrder);
  return (
    <div className="mq-rewards-flow mq-rewards">
      <header className="mq-rewards__intro">
        <p className="mq-eyebrow">DIGITAL MEMBERSHIP</p>
        <h2>Your island pass</h2>
        <p>Show this pass at reception to collect stamps, and browse every current offer from {business.name} in one place.</p>
      </header>

      <VipPass business={business} member={member} qrUrl={qrUrl} sample={sample} />

      <section className="mq-rewards-steps" aria-label="How stamps work">
        <div><span><Smartphone /></span><b>Open your pass</b><small>Tap Rewards &amp; Offers anytime from your guest hub.</small></div>
        <div><span><Stamp /></span><b>Collect a stamp</b><small>The resort team adds a stamp to your card at reception.</small></div>
        <div><span><Gift /></span><b>Ask about rewards</b><small>Reception confirms what your completed card unlocks.</small></div>
      </section>

      <section className="mq-rewards-offers" aria-label="Offers and experiences">
        <div className="mq-rewards-offers__head">
          <div>
            <p className="mq-eyebrow">PUBLISHED OFFERS</p>
            <h2>Offers &amp; experiences</h2>
          </div>
          <span>{activeOffers.length} {activeOffers.length === 1 ? "offer" : "offers"}</span>
        </div>
        <OffersList promotions={activeOffers} path={path} />
      </section>

      <div className="mq-rewards-cta">
        <Link to={path("contact")} className="mq-secondary-button">Ask reception <ArrowRight /></Link>
      </div>
    </div>
  );
}
