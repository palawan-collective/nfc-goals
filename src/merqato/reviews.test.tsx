import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createDemoData } from "./demo";
import { cayoCocoGoogle } from "./cayoCoco";
import { googleMapsSearchUrl, isDirectGoogleReviewUrl, normalizeGoogleReviewUrl } from "./googleReviews";
import { GuestRatingPanel, ReviewGuideCard } from "./components/Reviews";
import { ReviewFeatureVisual } from "./components/FeatureVisuals";

describe("guest reviews and feedback experience", () => {
  it("shows the real Google rating first and the Booking.com breakdown without sample quotes", () => {
    render(<GuestRatingPanel />);

    expect(screen.getByText("4.3")).toBeInTheDocument();
    expect(screen.getByText("Google · 70 reviews")).toBeInTheDocument();
    expect(screen.getByText("7.8")).toBeInTheDocument();
    expect(screen.getByText("42 verified stays")).toBeInTheDocument();
    expect(screen.getByText("Good")).toBeInTheDocument();
    for (const category of ["Staff", "Location", "Comfort", "Cleanliness", "Facilities", "Value", "Wi-Fi"]) {
      expect(screen.getByText(category)).toBeInTheDocument();
    }
    expect(screen.queryByText(/Recent Booking.com reviewers/)).not.toBeInTheDocument();
  });

  it("renders the branded four-step Google review guide with the logo and a one-tap Google review button", () => {
    const business = createDemoData().business!;
    const { container } = render(<MemoryRouter><ReviewGuideCard business={business} feedbackPath="/g/cayo-coco-island-glamping/feedback?demo=1" /></MemoryRouter>);

    expect(container.querySelector(`img.mq-rv-guide__logo[src="${business.logoUrl}"]`)).toBeTruthy();
    expect(screen.getByText("GOOGLE REVIEW GUIDE")).toBeInTheDocument();
    expect(screen.getByText("Share your stay")).toBeInTheDocument();
    for (const step of ["Step 1", "Step 2", "Step 3", "Step 4"]) expect(screen.getByText(step)).toBeInTheDocument();
    expect(screen.getByText("Tap the review button")).toBeInTheDocument();
    const cta = screen.getByRole("link", { name: /Write a Google review/ });
    expect(cta).toHaveAttribute("href", cayoCocoGoogle.reviewUrl);
    expect(cta).toHaveAttribute("target", "_blank");
    expect(cta).toHaveAttribute("rel", "noreferrer");
    expect(container.querySelector(".mq-rv-guide a[href*='booking.com']")).toBeNull();
    expect(screen.getByRole("link", { name: /Send private feedback instead/ })).toHaveAttribute("href", "/g/cayo-coco-island-glamping/feedback?demo=1");
    const qr = container.querySelector(".mq-rv-qr");
    expect(qr?.querySelector("svg")).toBeTruthy();
    expect(screen.getByText("Scan to review from another device")).toBeInTheDocument();
  });

  it("adapts the scan prompt when no Google link is saved", () => {
    const business = { ...createDemoData().business!, googleReviewUrl: "", googleMapsUrl: "" };
    render(<MemoryRouter><ReviewGuideCard business={business} showFeedbackLink={false} /></MemoryRouter>);
    expect(screen.getByText("Scan to find us on Google Maps")).toBeInTheDocument();
  });

  it("keeps a saved non-review Google link as a listing guide", () => {
    const business = { ...createDemoData().business!, googleReviewUrl: "https://maps.app.goo.gl/example" };
    render(<MemoryRouter><ReviewGuideCard business={business} /></MemoryRouter>);

    const cta = screen.getByRole("link", { name: /Open our Google listing/ });
    expect(cta).toHaveAttribute("href", "https://maps.app.goo.gl/example");
    expect(screen.getByText("Tap Write a review")).toBeInTheDocument();
  });

  it("falls back to a real Google Maps search when no Google link is saved", () => {
    const business = { ...createDemoData().business!, googleReviewUrl: "", googleMapsUrl: "" };
    render(<MemoryRouter><ReviewGuideCard business={business} /></MemoryRouter>);

    const cta = screen.getByRole("link", { name: /Open us on Google Maps/ });
    expect(cta).toHaveAttribute("href", googleMapsSearchUrl(business));
    expect(screen.getByText("Open Google Maps")).toBeInTheDocument();
  });

  it("normalizes pasted Google links into a one-tap review link", () => {
    expect(normalizeGoogleReviewUrl("https://www.google.com/maps/place/?q=place_id:ChIJ-Zrrz34XtzMRJPi68T3jlIk")).toBe(cayoCocoGoogle.reviewUrl);
    expect(normalizeGoogleReviewUrl("https://www.google.com/maps/place/Cayo+Coco/@11.33,119.70,17z/data=!4m9!3m8!1s0x33b7177ecfeb9af9:0x8994e33df1baf824!16s%2Fg%2F11hz_5fwk3")).toContain("google.com/maps/place/");
    expect(normalizeGoogleReviewUrl("g.page/r/example/review")).toBe("https://g.page/r/example/review");
    expect(normalizeGoogleReviewUrl("")).toBe("");
    expect(normalizeGoogleReviewUrl("https://example.com/review")).toBe("https://example.com/review");
    expect(isDirectGoogleReviewUrl(cayoCocoGoogle.reviewUrl)).toBe(true);
    expect(isDirectGoogleReviewUrl("https://g.page/r/example/review")).toBe(true);
    expect(isDirectGoogleReviewUrl("https://maps.app.goo.gl/example")).toBe(false);
    expect(googleMapsSearchUrl({ name: "Cayo Coco Island Glamping", address: "Barangonan Island", location: "Linapacan" }))
      .toBe("https://www.google.com/maps/search/?api=1&query=Cayo%20Coco%20Island%20Glamping%20Barangonan%20Island");
  });

  it("keeps the platform feature preview generic and Google-first with no real client identity", () => {
    const { container } = render(<ReviewFeatureVisual />);
    const text = container.textContent ?? "";
    expect(text).toContain("YOUR BUSINESS");
    expect(text).toContain("Review guide");
    expect(text).toContain("Google");
    expect(text).not.toMatch(/Cayo Coco/i);
    expect(container.querySelector("img")).toBeNull();
  });
});
