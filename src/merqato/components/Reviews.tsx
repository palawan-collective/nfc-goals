import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowUpRight, MessageCircle, Search, Smartphone, Star } from "lucide-react";
import type { Business } from "../types";
import { guestInfo } from "../guestInfo";
import { googleMapsSearchUrl, isDirectGoogleReviewUrl, isGoogleLink, normalizeGoogleReviewUrl } from "../googleReviews";
import { PalmMark } from "./Brand";

export { googleMapsSearchUrl } from "../googleReviews";

export function bookingVerdict(score: number) {
  if (score >= 9) return "Exceptional";
  if (score >= 8) return "Very good";
  if (score >= 7) return "Good";
  if (score >= 6) return "Pleasant";
  return "Guest score";
}

/** Multicolour Google "G" mark used in the review guide and rating panel. */
export function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}

type ReviewMode = "direct" | "listing" | "search";

type ReviewChannel = {
  name: string;
  href: string;
  cta: string;
  mode: ReviewMode;
};

type GuideStep = {
  art: "search" | "listing" | "cta" | "account" | "stars" | "post";
  title: string;
  copy: string;
};

function reviewChannel(business: Business): ReviewChannel {
  const saved = normalizeGoogleReviewUrl(business.googleReviewUrl || "");
  if (saved && isDirectGoogleReviewUrl(saved)) {
    return { name: "Google", href: saved, cta: "Write a Google review", mode: "direct" };
  }
  if (saved && isGoogleLink(saved)) {
    return { name: "Google", href: saved, cta: "Open our Google listing", mode: "listing" };
  }
  const maps = business.googleMapsUrl && isGoogleLink(business.googleMapsUrl)
    ? normalizeGoogleReviewUrl(business.googleMapsUrl)
    : googleMapsSearchUrl(business);
  return { name: "Google Maps", href: maps, cta: "Open us on Google Maps", mode: "search" };
}

function buildSteps(business: Business, channel: ReviewChannel): GuideStep[] {
  if (channel.mode === "direct") {
    return [
      {
        art: "cta",
        title: "Tap the review button",
        copy: `One tap opens Google's review form for ${business.name} — no searching.`,
      },
      {
        art: "account",
        title: "Choose your Google account",
        copy: "Pick the account on your phone. Already signed in? You go straight to the form.",
      },
      {
        art: "stars",
        title: "Tap your rating",
        copy: "Choose 1 to 5 stars for your visit.",
      },
      {
        art: "post",
        title: "Write and post",
        copy: "Share a few words, then tap Post. Your review appears on Google right away.",
      },
    ];
  }
  if (channel.mode === "listing") {
    return [
      {
        art: "listing",
        title: "Open our Google listing",
        copy: `Tap the button below to open ${business.name} on Google.`,
      },
      {
        art: "cta",
        title: "Tap Write a review",
        copy: "The button sits under the star rating on our listing.",
      },
      {
        art: "stars",
        title: "Tap your rating",
        copy: "Choose 1 to 5 stars for your visit.",
      },
      {
        art: "post",
        title: "Write and post",
        copy: "Share a few words, then tap Post.",
      },
    ];
  }
  return [
    {
      art: "search",
      title: "Open Google Maps",
      copy: `On your phone, open Google Maps and search for ${business.name}.`,
    },
    {
      art: "listing",
      title: "Open the Reviews tab",
      copy: "Select our listing, then tap Reviews — or Write a review.",
    },
    {
      art: "stars",
      title: "Tap your rating",
      copy: "Choose the stars that match your experience.",
    },
    {
      art: "post",
      title: "Write and post",
      copy: "Share a few words about your visit, then tap Post.",
    },
  ];
}

function Stars({ value, outOf = 5 }: { value: number; outOf?: number }) {
  const pct = Math.max(0, Math.min(100, (value / outOf) * 100));
  return (
    <span className="mq-rv-stars" role="img" aria-label={`${value} out of ${outOf} stars`}>
      <span className="mq-rv-stars__base">{[0, 1, 2, 3, 4].map((index) => <Star key={index} />)}</span>
      <span className="mq-rv-stars__fill" style={{ width: `${pct}%` }} aria-hidden="true">{[0, 1, 2, 3, 4].map((index) => <Star key={index} />)}</span>
    </span>
  );
}

export function hasReviewScores(business: Business) {
  const { googleScore, bookingScore } = guestInfo(business);
  return Boolean(googleScore || bookingScore);
}

/** "Rated 4.3 out of 5 from 70 Google reviews and 7.8/10 from 42 Booking.com stays", with what the business has entered. */
export function reviewScoreLine(business: Business) {
  const { googleScore, googleCount, bookingScore, bookingCount } = guestInfo(business);
  const google = googleScore && `${googleScore} out of 5 ${googleCount ? `from ${googleCount} Google reviews` : "on Google"}`;
  const booking = bookingScore && `${bookingScore}/10 ${bookingCount ? `from ${bookingCount} Booking.com stays` : "on Booking.com"}`;
  return `Rated ${[google, booking].filter(Boolean).join(" and ")}`;
}

/** The scores a business entered in My Digital Hub. A score it left empty is not shown. */
export function GuestRatingPanel({ business, compact = false }: { business: Business; compact?: boolean }) {
  const { googleScore, googleCount, bookingScore, bookingCount, bookingCategories } = guestInfo(business);
  if (!googleScore && !bookingScore) return null;
  return (
    <article className={`mq-rv-rating${compact ? " mq-rv-rating--compact" : ""}`} aria-label="Guest ratings">
      {googleScore && <section className="mq-rv-rating__google" aria-label="Google rating">
        <header className="mq-rv-rating__head">
          <span className="mq-rv-rating__eyebrow"><GoogleGlyph /> GOOGLE RATING</span>
          {googleCount && <span className="mq-rv-rating__source">Google · {googleCount} reviews</span>}
        </header>
        <div className="mq-rv-rating__main">
          <div className="mq-rv-rating__score mq-rv-rating__score--google"><strong>{googleScore}</strong><small>/5</small></div>
          <div className="mq-rv-rating__verdict">
            <Stars value={Number(googleScore)} />
            <p><b>{googleScore} out of 5</b>{googleCount && ` from ${googleCount} Google reviews`}</p>
          </div>
          {business.googleMapsUrl && <a className="mq-rv-rating__out" href={business.googleMapsUrl} target="_blank" rel="noreferrer">View <ArrowUpRight /></a>}
        </div>
      </section>}
      {bookingScore && <section className="mq-rv-rating__booking" aria-label="Booking.com score">
        <header className="mq-rv-rating__booking-head">
          <span className="mq-rv-rating__booking-title"><small>BOOKING.COM SCORE</small>{bookingCount && <span>{bookingCount} verified stays</span>}</span>
          <span className="mq-rv-rating__booking-score"><b>{bookingScore}</b><small>/10</small></span>
          <span className="mq-rv-rating__booking-verdict"><b>{bookingVerdict(Number(bookingScore))}</b><small>Guest score</small></span>
        </header>
        <div className="mq-rv-rating__rows" role="list" aria-label="Booking.com category scores">
          {bookingCategories.map((item) => (
            <div className="mq-rv-rating__row" role="listitem" key={item.label}>
              <span className="mq-rv-rating__label">{item.label}</span>
              <span className="mq-rv-rating__bar" aria-hidden="true"><i style={{ width: `${Math.min(100, Number(item.score) * 10)}%` }} /></span>
              <b className="mq-rv-rating__value">{item.score}</b>
            </div>
          ))}
        </div>
      </section>}
      {!compact && <p className="mq-rv-rating__foot">Scores are shown as published on our listings. Public reviews are collected and verified by each platform.</p>}
    </article>
  );
}

function StepArt({ art, business, channel }: { art: GuideStep["art"]; business: Business; channel: ReviewChannel }) {
  if (art === "search") {
    return (
      <div className="mq-rv-art mq-rv-art--search" aria-hidden="true">
        <span className="mq-rv-art__chrome"><i /><i /><i /><em>{channel.name}</em></span>
        <span className="mq-rv-art__field"><Search /><span>{business.name}</span></span>
      </div>
    );
  }
  if (art === "listing") {
    return (
      <div className="mq-rv-art mq-rv-art--listing" aria-hidden="true">
        <div className="mq-rv-art__tabs"><span>Overview</span><span className="is-active">Reviews</span><span>Photos</span></div>
        <div className="mq-rv-art__listing">
          {business.logoUrl ? <img src={business.logoUrl} alt="" /> : <span className="mq-rv-art__fallback"><PalmMark /></span>}
          <span className="mq-rv-art__name"><b>{business.name}</b><small>{business.location}</small></span>
          <em className="mq-rv-art__star"><Star /></em>
        </div>
      </div>
    );
  }
  if (art === "cta") {
    return (
      <div className="mq-rv-art mq-rv-art--cta" aria-hidden="true">
        <div className="mq-rv-art__stars mq-rv-art__stars--ghost">{[1, 2, 3, 4, 5].map((value) => <Star key={value} />)}</div>
        <span className="mq-rv-art__btn"><GoogleGlyph /> Write a review</span>
      </div>
    );
  }
  if (art === "account") {
    return (
      <div className="mq-rv-art mq-rv-art--account" aria-hidden="true">
        <div className="mq-rv-art__acct"><span className="mq-rv-art__g"><GoogleGlyph /></span><span><b>Choose an account</b><small>to continue to Google</small></span></div>
        <span className="mq-rv-art__acct-row"><i />You · signed in on this phone</span>
      </div>
    );
  }
  if (art === "stars") {
    return (
      <div className="mq-rv-art mq-rv-art--stars" aria-hidden="true">
        <div className="mq-rv-art__stars">{[1, 2, 3, 4, 5].map((value) => <Star key={value} className="is-on" />)}</div>
        <span className="mq-rv-art__caption">Tap the stars to rate</span>
      </div>
    );
  }
  return (
    <div className="mq-rv-art mq-rv-art--post" aria-hidden="true">
      <span className="mq-rv-art__note"><i /><i /><i /></span>
      <span className="mq-rv-art__post">Post</span>
    </div>
  );
}

/**
 * Branded public-review instruction card. Google is the primary destination for every business.
 * When the owner saves a direct Google review link in Settings, the final button opens Google's
 * review form in one tap. Without one, the guide opens the saved Google link or a real Google Maps
 * search for the business, and says so.
 */
export function ReviewGuideCard({
  business,
  feedbackPath,
  showFeedbackLink = true,
  headingLevel = "h3",
}: {
  business: Business;
  feedbackPath?: string;
  showFeedbackLink?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const channel = reviewChannel(business);
  const steps = buildSteps(business, channel);
  const Heading = headingLevel;
  return (
    <article className="mq-rv-guide">
      <header className="mq-rv-guide__head">
        {business.logoUrl
          ? <img className="mq-rv-guide__logo" src={business.logoUrl} alt="" />
          : <span className="mq-rv-guide__logo mq-rv-guide__logo--fallback"><PalmMark /></span>}
        <div className="mq-rv-guide__title">
          <small>GOOGLE REVIEW GUIDE</small>
          <Heading>Share your experience</Heading>
        </div>
        <span className="mq-rv-guide__badge">{channel.mode === "direct" ? "1 tap" : "4 steps"}</span>
      </header>
      <p className="mq-rv-guide__lead">
        {channel.mode === "direct"
          ? `The button below opens Google's review form for ${business.name}. It takes about a minute and helps future guests find us.`
          : `A Google review takes about a minute — and helps future guests find ${business.name}.`}
      </p>
      <ol className="mq-rv-guide__steps">
        {steps.map((step, index) => (
          <li className="mq-rv-step" key={step.title}>
            <div className="mq-rv-step__art"><StepArt art={step.art} business={business} channel={channel} /></div>
            <span className="mq-rv-step__num">Step {index + 1}</span>
            <b className="mq-rv-step__title">{step.title}</b>
            <p className="mq-rv-step__copy">{step.copy}</p>
          </li>
        ))}
      </ol>
      <footer className="mq-rv-guide__foot">
        <a className={`mq-rv-guide__cta${channel.mode === "direct" ? " mq-rv-guide__cta--google" : ""}`} href={channel.href} target="_blank" rel="noreferrer">
          {channel.mode === "direct" ? <GoogleGlyph /> : null}
          {channel.cta}
          <ArrowUpRight />
        </a>
        {channel.mode === "direct" && <span className="mq-rv-guide__meta">Opens Google · 1–5 stars</span>}
        {showFeedbackLink && feedbackPath && <Link className="mq-rv-guide__link" to={feedbackPath}><MessageCircle /> Send private feedback instead</Link>}
      </footer>
      <div className="mq-rv-qr">
        <div className="mq-rv-qr__code" aria-hidden="true">
          <QRCodeSVG value={channel.href} size={92} level="M" fgColor="#163b3d" bgColor="#ffffff" />
        </div>
        <div className="mq-rv-qr__text">
          <b><Smartphone /> {channel.mode === "direct" ? "Scan to review from another device" : channel.mode === "listing" ? "Scan to open our Google listing" : "Scan to find us on Google Maps"}</b>
          <span>
            {channel.mode === "direct"
              ? "Point your phone camera at the code — it opens the same Google review form."
              : channel.mode === "listing"
                ? "Point your phone camera at the code to open our Google listing, then tap “Write a review”."
                : "Point your phone camera at the code to open Google Maps on your phone."}
          </span>
        </div>
      </div>
    </article>
  );
}
