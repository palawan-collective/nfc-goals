import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createDemoData } from "./demo";
import { CAYO_COCO_BOOKING_SEARCH, GuestRatingPanel, ReviewGuideCard } from "./components/Reviews";
import { ReviewFeatureVisual } from "./components/FeatureVisuals";

describe("guest reviews and feedback experience", () => {
  it("shows the real Booking.com score and category scores without sample quotes", () => {
    render(<GuestRatingPanel />);

    expect(screen.getByText("7.8")).toBeInTheDocument();
    expect(screen.getByText("Good")).toBeInTheDocument();
    expect(screen.getByText("Booking.com · 42 reviews")).toBeInTheDocument();
    for (const category of ["Staff", "Location", "Comfort", "Cleanliness", "Facilities", "Value", "Wi-Fi"]) {
      expect(screen.getByText(category)).toBeInTheDocument();
    }
    expect(screen.queryByText(/Recent Booking.com reviewers/)).not.toBeInTheDocument();
  });

  it("renders the branded four-step review guide with the business logo and an honest Booking.com link", () => {
    const business = createDemoData().business!;
    const { container } = render(<MemoryRouter><ReviewGuideCard business={business} feedbackPath="/g/cayo-coco-island-glamping/feedback?demo=1" /></MemoryRouter>);

    expect(container.querySelector(`img.mq-rv-guide__logo[src="${business.logoUrl}"]`)).toBeTruthy();
    expect(screen.getByText("Share your stay")).toBeInTheDocument();
    for (const step of ["Step 1", "Step 2", "Step 3", "Step 4"]) expect(screen.getByText(step)).toBeInTheDocument();
    const cta = screen.getByRole("link", { name: /Open Booking\.com/ });
    expect(cta).toHaveAttribute("href", CAYO_COCO_BOOKING_SEARCH);
    expect(cta).toHaveAttribute("rel", "noreferrer");
    expect(screen.getByRole("link", { name: /Send private feedback instead/ })).toHaveAttribute("href", "/g/cayo-coco-island-glamping/feedback?demo=1");
  });

  it("keeps the platform feature preview generic with no real client identity", () => {
    const { container } = render(<ReviewFeatureVisual />);
    const text = container.textContent ?? "";
    expect(text).toContain("YOUR BUSINESS");
    expect(text).toContain("Review guide");
    expect(text).not.toMatch(/Cayo Coco/i);
    expect(container.querySelector("img")).toBeNull();
  });
});
