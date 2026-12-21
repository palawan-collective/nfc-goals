import { Link } from "react-router-dom";
import { ArrowUpRight, MessageCircle, Search, Star } from "lucide-react";
import { cayoCocoBookingRating, isCayoCoco } from "../cayoCoco";
import type { Business } from "../types";
import { PalmMark } from "./Brand";

/** Real Booking.com search entry for the resort. No unverified listing or review deep link is invented. */
export const CAYO_COCO_BOOKING_SEARCH = "https://www.booking.com/searchresults.html?ss=Cayo+Coco+Island+Glamping";

type ReviewChannel = {
  name: string;
  href: string;
  cta: string;
  scoreStyle: "stars" | "booking";
};

type GuideStep = {
  art: "search" | "listing" | "score" | "stars" | "post";
  title: string;
  copy: string;
};

export function bookingVerdict(score: number) {
  if (score >= 9) return "Exceptional";
  if (score >= 8) return "Very good";
  if (score >= 7) return "Good";
  if (score >= 6) return "Pleasant";
  return "Guest score";
}

function reviewChannel(business: Business): ReviewChannel | null {
  if (business.googleReviewUrl) {
    return { name: "Google", href: business.googleReviewUrl, cta: "Open Google reviews", scoreStyle: "stars" };
  }
  if (isCayoCoco(business.slug)) {
    return { name: "Booking.com", href: CAYO_COCO_BOOKING_SEARCH, cta: "Open Booking.com", scoreStyle: "booking" };
  }
  return null;
}

function buildSteps(channel: ReviewChannel | null): GuideStep[] {
  const site = channel?.name;
  const stars = channel?.scoreStyle === "stars";
  return [
    {
      art: "search",
      title: site ? `Open ${site}` : "Open our review page",
      copy: site ? `On your phone, open ${site} and search for us.` : "Scan the review QR at reception to open our page.",
    },
    {
      art: "listing",
      title: "Find our listing",
      copy: "Select our business and open the Reviews tab.",
    },
    {
      art: stars ? "stars" : "score",
      title: "Rate your stay",
      copy: stars ? "Tap the stars that match your experience." : "Tap the score that matches your experience, from 1 to 10.",
    },
    {
      art: "post",
      title: "Write and post",
      copy: "Share a few words about your stay and tap Post.",
    },
  ];
}

/** Real Booking.com score summary for Cayo Coco. No sample quotes or invented testimonials. */
export function GuestRatingPanel({ compact = false }: { compact?: boolean }) {
  const rating = cayoCocoBookingRating;
  const numeric = Number(rating.score);
  return (
    <article className={`mq-rv-rating${compact ? " mq-rv-rating--compact" : ""}`} aria-label="Booking.com guest rating">
      <header className="mq-rv-rating__head">
        <span className="mq-rv-rating__eyebrow">GUEST RATING</span>
        <span className="mq-rv-rating__source">{rating.source} · {rating.count} reviews</span>
      </header>
      <div className="mq-rv-rating__main">
        <div className="mq-rv-rating__score"><strong>{rating.score}</strong><small>/10</small></div>
        <div className="mq-rv-rating__verdict">
          <b>{bookingVerdict(numeric)}</b>
          <p>Based on {rating.count} verified stays on {rating.source}.</p>
        </div>
      </div>
      <div className="mq-rv-rating__rows" role="list" aria-label="Category scores">
        {rating.categories.map((item) => (
          <div className="mq-rv-rating__row" role="listitem" key={item.label}>
            <span className="mq-rv-rating__label">{item.label}</span>
            <span className="mq-rv-rating__bar" aria-hidden="true"><i style={{ width: `${Math.min(100, Number(item.score) * 10)}%` }} /></span>
            <b className="mq-rv-rating__value">{item.score}</b>
          </div>
        ))}
      </div>
      {!compact && <p className="mq-rv-rating__foot">Scores are shown as published on our Booking.com listing. Public reviews are collected and verified by Booking.com.</p>}
    </article>
  );
}

function StepArt({ art, business, channel }: { art: GuideStep["art"]; business: Business; channel: ReviewChannel | null }) {
  const rating = cayoCocoBookingRating;
  if (art === "search") {
    return (
      <div className="mq-rv-art mq-rv-art--search" aria-hidden="true">
        <span className="mq-rv-art__chrome"><i /><i /><i /><em>{channel?.name ?? "Review page"}</em></span>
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
          {isCayoCoco(business.slug)
            ? <em>{rating.score}</em>
            : <em className="mq-rv-art__star"><Star /></em>}
        </div>
      </div>
    );
  }
  if (art === "score") {
    return (
      <div className="mq-rv-art mq-rv-art--score" aria-hidden="true">
        <div className="mq-rv-art__scale">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => <i key={value} className={value <= 8 ? "is-on" : ""}>{value}</i>)}
        </div>
        <span className="mq-rv-art__caption"><b>8</b> Good · tap to select</span>
      </div>
    );
  }
  if (art === "stars") {
    return (
      <div className="mq-rv-art mq-rv-art--stars" aria-hidden="true">
        <div className="mq-rv-art__stars">{[1, 2, 3, 4, 5].map((value) => <Star key={value} className={value <= 4 ? "is-on" : ""} />)}</div>
        <span className="mq-rv-art__caption">Tap to rate</span>
      </div>
    );
  }
  return (
    <div className="mq-rv-art mq-rv-art--post" aria-hidden="true">
      <span className="mq-rv-art__note"><i /><i /><i /></span>
      <span className="mq-rv-art__post">Post review</span>
    </div>
  );
}

/**
 * Branded public-review instruction card. Uses the business's own logo, colours and
 * honest channel wording (Google when a review URL is configured, Booking.com for Cayo Coco).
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
  const steps = buildSteps(channel);
  const Heading = headingLevel;
  return (
    <article className="mq-rv-guide">
      <header className="mq-rv-guide__head">
        {business.logoUrl
          ? <img className="mq-rv-guide__logo" src={business.logoUrl} alt="" />
          : <span className="mq-rv-guide__logo mq-rv-guide__logo--fallback"><PalmMark /></span>}
        <div className="mq-rv-guide__title">
          <small>GUEST REVIEW GUIDE</small>
          <Heading>Share your stay</Heading>
        </div>
        <span className="mq-rv-guide__badge">4 steps</span>
      </header>
      <p className="mq-rv-guide__lead">A public review takes about a minute — and helps future guests find {business.name}.</p>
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
        {channel && <a className="mq-rv-guide__cta" href={channel.href} target="_blank" rel="noreferrer">{channel.cta} <ArrowUpRight /></a>}
        {showFeedbackLink && feedbackPath && <Link className="mq-rv-guide__link" to={feedbackPath}><MessageCircle /> Send private feedback instead</Link>}
      </footer>
    </article>
  );
}
