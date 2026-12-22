import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createDemoData } from "./demo";
import type { LoyaltyMember, Promotion } from "./types";
import {
  LOYALTY_STAMP_GOAL,
  RewardsHub,
  VipPass,
  featuredLoyaltyMember,
  loyaltyMemberNumber,
  loyaltyValidUntil,
} from "./components/Rewards";
import { RewardsFeatureVisual } from "./components/FeatureVisuals";

const demo = createDemoData();
const business = demo.business!;
const path = (section: string) => `/g/cayo-coco-island-glamping/${section}`;

function hub(overrides: Partial<{ loyalty: LoyaltyMember[]; promotions: Promotion[]; sample: boolean }> = {}) {
  return render(
    <MemoryRouter>
      <RewardsHub
        business={business}
        loyalty={overrides.loyalty ?? demo.loyalty}
        promotions={overrides.promotions ?? demo.promotions}
        path={path}
        qrUrl="http://127.0.0.1:5173/g/cayo-coco-island-glamping/rewards?demo=1"
        sample={overrides.sample ?? true}
      />
    </MemoryRouter>,
  );
}

describe("guest rewards and offers hub", () => {
  it("shows the digital VIP loyalty pass with sample member data, ten stamps, QR and a valid pass label", () => {
    const { container } = hub();

    expect(screen.getByText("VIP")).toBeInTheDocument();
    expect(screen.getByText("Loyalty Pass")).toBeInTheDocument();
    expect(screen.getByText("Ava Thompson")).toBeInTheDocument();
    expect(screen.getByText("6 / 10 stamps collected")).toBeInTheDocument();
    expect(screen.getByText("SAMPLE PASS")).toBeInTheDocument();
    expect(container.querySelectorAll(".mq-vip__stamp")).toHaveLength(LOYALTY_STAMP_GOAL);
    expect(container.querySelectorAll(".mq-vip__stamp.is-earned")).toHaveLength(6);
    expect(container.querySelector(".mq-vip__qr svg")).toBeTruthy();
    expect(container.querySelector(".mq-vip img")?.getAttribute("src")).toBe(business.logoUrl);
    expect(screen.getByText(/Sample pass for the preview/)).toBeInTheDocument();
    expect(screen.getByText(/confirmed at reception/)).toBeInTheDocument();
  });

  it("does not promise specific rewards or discounts on the pass", () => {
    const { container } = hub();
    const text = container.textContent ?? "";

    expect(text).not.toMatch(/free night|discount|%\s*off|₱|PHP/i);
    expect(screen.getByText("5 stamps")).toBeInTheDocument();
    expect(screen.getByText("Mid-card treat")).toBeInTheDocument();
    expect(screen.getByText("10 stamps")).toBeInTheDocument();
    expect(screen.getByText("Full-card reward")).toBeInTheDocument();
    expect(screen.getByText("Show this pass at reception to collect a stamp")).toBeInTheDocument();
  });

  it("lists only active published offers, sorted by display order", () => {
    const promotions: Promotion[] = [
      { ...demo.promotions[0], id: "p-late", title: "Second offer", displayOrder: 2 },
      { ...demo.promotions[0], id: "p-hidden", title: "Hidden offer", displayOrder: 0, active: false },
      { ...demo.promotions[0], id: "p-first", title: "First offer", displayOrder: 1 },
    ];
    hub({ promotions });

    const titles = Array.from(document.querySelectorAll(".mq-offer h3")).map((el) => el.textContent);
    expect(titles).toEqual(["First offer", "Second offer"]);
    expect(screen.getByText("2 offers")).toBeInTheDocument();
    expect(screen.queryByText("Hidden offer")).not.toBeInTheDocument();
  });

  it("shows an honest empty state when no offers are published", () => {
    hub({ promotions: [] });
    expect(screen.getByText("No offers published right now")).toBeInTheDocument();
    expect(screen.getByText("0 offers")).toBeInTheDocument();
  });

  it("drops the sample wording for a real saved workspace", () => {
    const { container } = hub({ sample: false });
    expect(container.querySelector(".mq-vip--sample")).toBeNull();
    expect(screen.queryByText("SAMPLE PASS")).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Sample pass/);
  });

  it("shows a blank card, never a member's details, when there is no pass to show", () => {
    const { container } = hub({ loyalty: [], sample: false });
    expect(screen.getByText("10 stamps fill the card")).toBeInTheDocument();
    expect(container.querySelectorAll(".mq-vip__stamp")).toHaveLength(LOYALTY_STAMP_GOAL);
    expect(container.querySelectorAll(".mq-vip__stamp.is-earned")).toHaveLength(0);
    expect(container.querySelector(".mq-vip__number, .mq-vip__member")).toBeNull();
  });

  it("derives a stable grouped membership number and one-year validity from the member record", () => {
    const detail: LoyaltyMember = {
      id: "lty-1",
      businessId: "biz-1",
      name: "Ines Cruz",
      phone: "+63 917 555 0143",
      stamps: 4,
      rewardCode: "COCO-4I01",
      active: true,
      createdAt: new Date(2026, 0, 15).toISOString(),
    };
    expect(loyaltyMemberNumber(detail)).toMatch(/^\d{3} \d{3} \d{4} \d{4}$/);
    expect(loyaltyMemberNumber(detail)).toBe(loyaltyMemberNumber({ ...detail }));
    expect(loyaltyMemberNumber(detail)).not.toBe(loyaltyMemberNumber({ ...detail, phone: "+63 918 555 0999" }));
    expect(loyaltyValidUntil(detail)).toBe("01/27");
    expect(loyaltyValidUntil({ ...detail, createdAt: new Date(2026, 10, 2).toISOString() })).toBe("11/27");
    expect(featuredLoyaltyMember(demo.loyalty)?.name).toBe("Ava Thompson");
    expect(featuredLoyaltyMember([
      { ...detail, id: "inactive", name: "Inactive", stamps: 9, active: false },
      { ...detail, id: "empty", name: "No stamps", stamps: 0 },
      { ...detail, id: "active", name: "Active Regular", stamps: 4 },
    ])?.name).toBe("Active Regular");
  });

  it("clamps stamps above the card goal and renders unearned milestones honestly", () => {
    const over: LoyaltyMember = { ...demo.loyalty[0], stamps: 15 };
    const { container, unmount } = render(
      <MemoryRouter>
        <VipPass business={business} member={over} qrUrl="https://example.test/pass" sample={false} />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll(".mq-vip__stamp.is-earned")).toHaveLength(10);
    expect(screen.getByText("10 / 10 stamps collected")).toBeInTheDocument();
    unmount();

    render(<MemoryRouter><RewardsHub business={business} loyalty={[{ ...demo.loyalty[0], stamps: 0 }]} promotions={[]} path={path} qrUrl="https://example.test/pass" sample={false} /></MemoryRouter>);
    expect(screen.getByText("0 / 10 stamps collected")).toBeInTheDocument();
  });

  it("keeps the platform feature preview generic with no real client identity or images", () => {
    const { container } = render(<RewardsFeatureVisual />);
    const text = container.textContent ?? "";
    expect(text).toContain("YOUR BRAND");
    expect(text).toContain("VIP");
    expect(text).toContain("Loyalty Card");
    expect(text).toContain("4 / 10 stamps collected");
    expect(container.querySelectorAll(".mq-fv-vip__stamp")).toHaveLength(10);
    expect(container.querySelector(".mq-fv-vip__qr svg")).toBeTruthy();
    expect(text).not.toMatch(/Cayo Coco/i);
    expect(container.querySelector("img")).toBeNull();
  });
});
