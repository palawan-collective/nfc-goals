import { cx } from "../utils";

export function PalmMark({ className, color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M31.5 42.5c.2-10.8.1-19.7-2.4-27.8" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M29.2 17.2C23.4 9.7 15.7 9.2 10.4 12.1c6.1.5 10.8 3.1 14.1 7.4M30.1 15.7c2.7-7.4 8.7-10.5 15.3-9.2-5.4 2.1-8.8 5.1-11.1 9.8M29.5 18.4c-7.8-.7-13.1 2.4-15.8 8.1 5.5-2.4 10-2.5 14.2-.7M31.1 18.1c6.7-2.7 12.8-.9 17.1 3.8-5.7-1.5-10.4-.8-14.4 1.4" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 43.5c5.2-3.1 10.4-3.1 15.5 0s10.3 3.1 15.5 0 10.4-3.1 15.5 0M10 51c5.2-3.1 10.4-3.1 15.5 0s10.3 3.1 15.5 0 10.4-3.1 15.5 0" stroke={color} strokeWidth="3" strokeLinecap="round" />
      <path d="M25 42.5h13l-2.1 5H27l-2-5Z" fill={color} />
    </svg>
  );
}

/** Palawan Collective brand logo used across the marketing site and platform. */
export function MerqatoLogo({ light = false, compact = false, className }: { light?: boolean; compact?: boolean; className?: string }) {
  const src = compact
    ? light
      ? "/images/brand/palawan-collective-mark-light.png"
      : "/images/brand/palawan-collective-mark-dark.png"
    : light
      ? "/images/brand/palawan-collective-light.png"
      : "/images/brand/palawan-collective-dark.png";
  return (
    <span className={cx("mq-logo", light && "mq-logo--light", compact && "mq-logo--compact", className)}>
      <img className="mq-logo__img" src={src} alt="Palawan Collective" />
    </span>
  );
}

export function BusinessMark({ image, name, className }: { image?: string; name: string; className?: string }) {
  return image ? <img className={cx("mq-business-mark", className)} src={image} alt="" /> : <span className={cx("mq-business-mark mq-business-mark--fallback", className)}><PalmMark /></span>;
}
