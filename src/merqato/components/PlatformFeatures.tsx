import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, ChevronLeft, ChevronRight, Nfc, QrCode, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

type FeatureId = "menus" | "orders" | "payments" | "wifi" | "loyalty" | "reviews";

type PlatformFeature = {
  id: FeatureId;
  title: string;
  copy: string;
  image: string;
  imageAlt: string;
  mediaBackground?: string;
};

// Each card uses its supplied artwork directly. The popup uses that same
// image—never a crop, fallback, or alternate asset—and can be zoomed.
const features: PlatformFeature[] = [
  {
    id: "menus",
    title: "Menus, products & services",
    copy: "A beautiful interactive digital menu with live stock, photos, and instant table ordering.",
    image: "/images/merqato/features/watermarked_img_5320062354105380457.jpg",
    imageAlt: "Menus, products and services with instant scan-to-order, live availability and real-time updates",
  },
  {
    id: "orders",
    title: "Orders & bookings",
    copy: "Let guests order, customize, and book instantly without apps or accounts.",
    image: "/images/merqato/features/orders-bookings-supplied.jpeg",
    imageAlt: "Orders and bookings with instant scan-to-order, service and tour booking, and live status tracking",
  },
  {
    id: "payments",
    title: "Flexible payments",
    copy: "Accept GCash, Maya, QR Ph, cards, and bank transfers on the spot.",
    image: "/images/merqato/features/payments-supplied.jpeg",
    imageAlt: "Flexible payments with contactless checkout, local and international options, and secure direct settlements",
  },
  {
    id: "wifi",
    title: "Guest Wi-Fi",
    copy: "Turn free Wi-Fi into a marketing engine. Capture guest emails, socials, and feedback.",
    image: "/images/merqato/features/watermarked_img_163704878090695304.jpg",
    imageAlt: "Guest Wi-Fi portal with one-tap connection, lead capture and seamless marketing",
    mediaBackground: "#F7F3E9",
  },
  {
    id: "loyalty",
    title: "VIP Loyalty Card",
    copy: "Drive 40% more repeat visits with digital stamp cards that live in their phone.",
    image: "/images/merqato/features/watermarked_img_15024369847298903665.jpg",
    imageAlt: "VIP loyalty card with digital stamps, NFC tap-to-stamp and tiered rewards",
    mediaBackground: "#F7F3E9",
  },
  {
    id: "reviews",
    title: "Review us on Google",
    copy: "Collect authentic 5-star reviews right at the moment of delight.",
    image: "/images/merqato/features/watermarked_img_4489660345266873284.jpg",
    imageAlt: "Google Reviews Booster with instant five-star prompts, quick tags and direct submission",
    mediaBackground: "#F7F3E9",
  },
];

function FeaturePreviewModal({
  feature,
  currentIndex,
  total,
  onClose,
  onPrevious,
  onNext,
}: {
  feature: PlatformFeature | null;
  currentIndex: number;
  total: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setZoom(1);
  }, [feature?.id]);

  const zoomIn = () => setZoom((value) => Math.min(3, value + 0.5));
  const zoomOut = () => setZoom((value) => Math.max(1, value - 0.5));
  const toggleImageZoom = () => setZoom((value) => value > 1 ? 1 : 2);

  return (
    <DialogPrimitive.Root open={feature !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay data-testid="feature-preview-backdrop" onClick={onClose} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <DialogPrimitive.Content className="mq-feature-preview-modal fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#FAF7F2] p-4 shadow-2xl focus:outline-none sm:p-6">
          {feature && (
            <>
              <div className="mq-feature-preview-modal__header">
                <div>
                  <p className="mq-feature-preview-modal__eyebrow">FEATURE PREVIEW · ZOOM TO EXPLORE</p>
                  <DialogPrimitive.Title className="mq-feature-preview-modal__title">{feature.title}</DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">{feature.copy}</DialogPrimitive.Description>
                </div>
                <DialogPrimitive.Close className="mq-feature-preview-modal__close" aria-label="Close"><X /><span className="sr-only">Close</span></DialogPrimitive.Close>
              </div>

              <p className="mq-feature-zoom-hint"><ZoomIn aria-hidden="true" /><span>{zoom > 1 ? "Tap the image to zoom out" : "Tap the image to zoom in"}</span></p>
              <div className="mq-feature-zoom-stage aspect-[4/3] max-h-[70vh] w-full" data-testid="feature-zoom-stage">
                <div className="mq-feature-zoom-canvas aspect-[4/3]" style={{ width: `${zoom * 100}%` }} data-testid="feature-zoom-canvas">
                  <button
                    type="button"
                    className="mq-feature-zoom-image-button"
                    onClick={toggleImageZoom}
                    aria-label={zoom > 1 ? "Zoom out image" : "Zoom in image"}
                    aria-pressed={zoom > 1}
                    title={zoom > 1 ? "Tap to zoom out" : "Tap to zoom in"}
                  >
                    <img key={feature.id} src={feature.image} alt={feature.imageAlt} className="mq-feature-zoom-image h-full w-full object-contain object-center" />
                  </button>
                </div>
              </div>

              <div className="mq-feature-preview-modal__footer">
                <span className="mq-feature-preview-modal__count">{currentIndex + 1} / {total}</span>
                <div className="mq-feature-preview-modal__controls">
                  <button type="button" onClick={onPrevious} aria-label="Previous feature"><ChevronLeft />Prev</button>
                  <button type="button" onClick={onNext} aria-label="Next feature">Next<ChevronRight /></button>
                </div>
                <div className="mq-feature-zoom-controls" aria-label="Image zoom controls">
                  <button type="button" onClick={zoomOut} disabled={zoom <= 1} aria-label="Zoom out" title="Zoom out"><ZoomOut /><span>Zoom out</span></button>
                  <span className="mq-feature-zoom-value" aria-live="polite">{Math.round(zoom * 100)}%</span>
                  <button type="button" className={zoom === 1 ? "mq-feature-zoom-cue" : undefined} onClick={zoomIn} disabled={zoom >= 3} aria-label="Zoom in" title="Zoom in"><ZoomIn /><span>Zoom in</span></button>
                  <button type="button" onClick={() => setZoom(1)} disabled={zoom === 1} aria-label="Reset zoom" title="Reset zoom"><RotateCcw /><span>Reset</span></button>
                </div>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export default function PlatformFeatures() {
  const [activeFeatureId, setActiveFeatureId] = useState<FeatureId | null>(null);
  const activeFeature = features.find((feature) => feature.id === activeFeatureId) ?? null;
  const activeIndex = activeFeature ? features.findIndex((feature) => feature.id === activeFeature.id) : -1;

  const navigate = (direction: -1 | 1) => {
    if (!activeFeature || activeIndex < 0) return;
    const nextIndex = (activeIndex + direction + features.length) % features.length;
    setActiveFeatureId(features[nextIndex].id);
  };

  return (
    <>
      <section className="mq-platform-reference" id="platform" aria-labelledby="platform-title">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mq-reference-header flex flex-col lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mq-reference-eyebrow">ONE DESTINATION. EVERYTHING CONNECTED.</p>
              <h2 id="platform-title" className="mq-reference-title">Your business, beautifully<br /><em>within reach.</em></h2>
            </div>
            <div className="mq-reference-header__aside">
              <span className="mq-reference-demo-badge"><i />Live Demo Available</span>
              <p>From the first scan to the next visit, MerQato One brings your customer experience and daily operations together.</p>
            </div>
          </div>

          <div className="mq-reference-grid grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-6">
            {features.map((feature) => (
              <article key={feature.id} className="mq-reference-card flex h-full flex-col" onClick={() => setActiveFeatureId(feature.id)}>
                <div className="mq-reference-card__media aspect-[4/3] w-full" style={{ backgroundColor: feature.mediaBackground ?? "#F7F3E9" }}>
                  <button
                    type="button"
                    className="mq-reference-card__trigger"
                    aria-label={`Open ${feature.title} zoomable preview`}
                    onClick={(event) => { event.stopPropagation(); setActiveFeatureId(feature.id); }}
                  >
                    <img
                      src={feature.image}
                      alt={feature.imageAlt}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] h-full w-full object-contain object-center"
                    />
                  </button>
                </div>
                <div className="mq-reference-card__body">
                  <h3>{feature.title}</h3>
                  <p>{feature.copy}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mq-reference-banner flex flex-col items-start sm:flex-row sm:items-center justify-between gap-4">
            <div className="mq-reference-banner__copy">
              <span className="mq-reference-banner__icon"><QrCode /><Nfc /></span>
              <div>
                <h3>One code. One permanent address.</h3>
                <p>Update your menus, rewards, and links instantly without ever reprinting a QR code or NFC tag.</p>
              </div>
            </div>
            <Link to="/onboarding" className="mq-reference-banner__button">See how it works <ArrowRight /></Link>
          </div>
        </div>
      </section>
      <FeaturePreviewModal
        feature={activeFeature}
        currentIndex={activeIndex}
        total={features.length}
        onClose={() => setActiveFeatureId(null)}
        onPrevious={() => navigate(-1)}
        onNext={() => navigate(1)}
      />
    </>
  );
}
