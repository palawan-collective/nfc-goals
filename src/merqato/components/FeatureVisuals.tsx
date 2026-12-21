import { Star } from "lucide-react";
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
            <span><b>Find your business</b><small>Public listing and Reviews tab</small></span>
          </li>
          <li>
            <i>3</i>
            <span><b>Tap a rating</b><small>Stars for Google, score for Booking</small></span>
          </li>
          <li>
            <i>4</i>
            <span><b>Write and post</b><small>A few honest words is plenty</small></span>
          </li>
        </ol>
        <span className="mq-fv-guide__cta">Open review page</span>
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

      <span className="mq-fv__pill"><Star /> Public + private</span>
    </div>
  );
}
