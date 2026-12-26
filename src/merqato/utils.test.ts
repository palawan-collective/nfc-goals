import { createDemoData } from "./demo";
import { isValidSlug, permanentGuestUrl, slugify, uuid, withDemo } from "./utils";

describe("MerQato permanent destinations", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
    sessionStorage.clear();
  });

  it("normalizes slugs and rejects unsafe or incomplete values", () => {
    expect(slugify("  The Island Escape!  ")).toBe("the-island-escape");
    expect(isValidSlug("island-escape")).toBe(true);
    expect(isValidSlug("ab")).toBe(false);
    expect(isValidSlug("-unsafe-")).toBe(false);
    expect(isValidSlug("UPPERCASE")).toBe(false);
  });

  it("uses the same permanent host for QR and NFC with distinct scan sources", () => {
    const business = createDemoData().business!;
    const tag = createDemoData().tags[0];
    const qr = new URL(permanentGuestUrl(business, tag, "qr"));
    const nfc = new URL(permanentGuestUrl(business, tag, "nfc"));
    expect(qr.origin).toBe("https://x.merqato.digital");
    expect(qr.pathname).toBe(`/g/${business.slug}`);
    expect(nfc.pathname).toBe(qr.pathname);
    expect(qr.searchParams.get("tag")).toBe("reception");
    expect(qr.searchParams.get("source")).toBe("qr");
    expect(nfc.searchParams.get("source")).toBe("nfc");
  });

  it("keeps demo and selected-tenant parameters when navigating dashboards", () => {
    window.history.replaceState({}, "", "/dashboard?business=tenant-two");
    expect(withDemo("/dashboard/menu", true)).toBe("/dashboard/menu?demo=1&business=tenant-two");
    expect(withDemo("/g/island-escape", true)).toBe("/g/island-escape?demo=1");
    expect(withDemo("/dashboard/menu", false)).toBe("/dashboard/menu?business=tenant-two");
  });

  it("generates unique standards-compliant UUIDs without a fixed fallback", () => {
    const values = new Set(Array.from({ length: 20 }, () => uuid()));
    expect(values.size).toBe(20);
    for (const value of values) expect(value).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
