import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { businessDateKey } from "./businessTime";
import { createDemoData } from "./demo";
import DashboardPage from "./pages/DashboardPage";
import GuestPage from "./pages/GuestPage";
import OnboardingPage from "./pages/OnboardingPage";
import type { WorkspaceData } from "./types";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

vi.mock("./buildMode", () => ({ BUILD_OPEN_ACCESS: false }));

function liveWorkspace(published = true): WorkspaceData {
  const sample = createDemoData();
  return {
    ...sample,
    business: { ...sample.business!, id: "live-business", slug: "live-business", name: "Live Business", published },
    orders: [], bookings: [], feedback: [], scans: [], loyalty: [], staff: [], inventory: [], rooms: [],
  };
}

const signedOut = { data: { ...liveWorkspace(), business: null, menu: [], promotions: [], tags: [] }, authenticated: false, businesses: [] };

/** Answers each `/api` path with a value, or with what a function returns for that call, after a moment like a real server. */
function stubApi(routes: Record<string, unknown>) {
  const fetchMock = vi.fn(async (input: string, init: RequestInit = {}) => {
    const path = input.split("?")[0];
    const reply = routes[path];
    const body = typeof reply === "function" ? reply(init) : reply;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return { ok: path in routes, json: async () => body } as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return { calls: () => fetchMock.mock.calls.map(([input]) => input) };
}

function open(address: string, extra?: ReactNode) {
  return render(<MemoryRouter initialEntries={[address]}>
    <WorkspaceProvider>
      {extra}
      <Routes>
        <Route path="/dashboard/*" element={<DashboardPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/g/:slug/*" element={<GuestPage />} />
        <Route path="*" element={null} />
      </Routes>
    </WorkspaceProvider>
  </MemoryRouter>);
}

function WorkspaceState() {
  const { state, data } = useWorkspace();
  return <output>{state}:{data.business?.name || "none"}</output>;
}

function GoTo({ address }: { address: string }) {
  const navigate = useNavigate();
  return <button onClick={() => navigate(address)}>Go to {address}</button>;
}

const owner = { id: "ana", name: "Ana Reyes", email: "ana@business.com", master: false };

describe("MerQato live workspace", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("does not refetch when the first workspace response arrives", async () => {
    const data = liveWorkspace();
    const api = stubApi({ "/api/owner": { data, authenticated: true, businesses: [data.business] } });
    render(<MemoryRouter initialEntries={["/dashboard"]}><WorkspaceProvider><WorkspaceState /></WorkspaceProvider></MemoryRouter>);

    expect(await screen.findByText("ready:Live Business")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(api.calls()).toEqual(["/api/owner"]);
  });

  it("opens the real sign-in and sign-up for someone who has looked at the demo", async () => {
    const api = stubApi({ "/api/owner": signedOut, "/api/session": { session: null } });
    open("/dashboard?demo=1", <GoTo address="/onboarding" />);
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(api.calls()).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Exit demo" }));
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(api.calls()).toContain("/api/owner");

    fireEvent.click(screen.getByRole("button", { name: "See the Cayo Coco demo" }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go to /onboarding" }));
    expect(await screen.findByRole("button", { name: "Create my business" })).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeRequired();
  });

  it("shows the sign-in form after signing out", async () => {
    const data = liveWorkspace();
    stubApi({ "/api/owner": { data, authenticated: true, businesses: [data.business], user: owner }, "/api/auth/signout": { ok: true } });
    open("/dashboard");

    fireEvent.click(await screen.findByRole("button", { name: "Your account" }));
    expect(screen.getByText("ana@business.com")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Master admin" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.queryByText("Live Business")).not.toBeInTheDocument();
  }, 10000);

  it("asks for no login where the site has none", async () => {
    const data = { ...liveWorkspace(), staff: [{ id: "member", businessId: "live-business", name: "Cayo Coco", email: "stay@business.com", role: "owner" as const, permissions: ["*"] }] };
    const user = { id: "no-login", name: "Owner", email: "", noLogin: true };
    const created: unknown[] = [];
    const api = stubApi({
      "/api/owner": { data, authenticated: true, businesses: [data.business], user: { ...user, master: true } },
      "/api/session": { session: { user } },
      "/api/slug-available": { available: true },
      "/api/businesses": (init: RequestInit) => { created.push(JSON.parse(String(init.body)).business); return { business: created[0] }; },
    });
    open("/dashboard");

    fireEvent.click(await screen.findByRole("button", { name: "Your account" }));
    expect(screen.getByText("stay@business.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Master admin" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Add another business" }));
    fireEvent.change(await screen.findByLabelText("Business name"), { target: { value: "Beach Café" } });
    await waitFor(() => expect(screen.queryByLabelText("Password")).not.toBeInTheDocument());
    expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create my business" }));
    expect(await screen.findByText("Your digital home is ready.")).toBeInTheDocument();
    expect(created).toMatchObject([{ name: "Beach Café", slug: "beach-cafe", email: "" }]);
    expect(api.calls()).not.toContain("/api/auth/signup");
  }, 10000);

  it.each([
    ["the real account", "/dashboard", "/g/live-business"],
    ["the demo", "/dashboard?demo=1", "/g/cayo-coco-island-glamping?demo=1"],
  ])("shows the guest page on top of the dashboard, in %s", async (_name, address, guestPage) => {
    const data = liveWorkspace();
    stubApi({ "/api/owner": { data, authenticated: true, businesses: [data.business], user: owner } });
    open(address);

    const [button] = await screen.findAllByRole("link", { name: "View guest page" });
    expect(button).not.toHaveAttribute("target"); // Some windows may not open a new tab.
    fireEvent.click(button);
    expect(screen.getByRole("dialog", { name: "What your guests see" })).toBeInTheDocument();
    expect(screen.getByTitle(/^Guest page of/)).toHaveAttribute("src", guestPage);
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
  });

  it("follows a link from the guest page to the dashboard outside the phone", async () => {
    const data = liveWorkspace();
    stubApi({ "/api/owner": { data, authenticated: true, businesses: [data.business], user: owner } });
    open("/dashboard#guest-page");

    const phone = await screen.findByTitle<HTMLIFrameElement>(/^Guest page of/);
    const page = phone.contentDocument!;
    page.write("<a>Publish it</a>"); // Nothing is loaded into a frame here.
    const link = page.querySelector("a")!;
    link.href = `${window.location.origin}/dashboard/settings`;
    fireEvent.load(phone);
    fireEvent.click(link);
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the page up while a change is saved and read back", async () => {
    let saved = liveWorkspace().business!;
    const api = stubApi({
      "/api/owner": () => ({ data: { ...liveWorkspace(), business: saved }, authenticated: true, businesses: [saved] }),
      "/api/businesses/live-business": (init: RequestInit) => ({ business: saved = JSON.parse(String(init.body)).business }),
      "/api/businesses/live-business/payment-methods": { ok: true },
    });
    open("/dashboard/settings");
    const heading = await screen.findByRole("heading", { name: "Settings" });

    fireEvent.change(screen.getByLabelText("Tagline"), { target: { value: "A new tagline" } });
    fireEvent.click(screen.getByRole("button", { name: /Save all changes/ }));
    await waitFor(() => expect(api.calls().filter((path) => path === "/api/owner")).toHaveLength(2));
    await screen.findByRole("button", { name: /Save all changes/ });

    expect(heading).toBeInTheDocument(); // The same element: the page was never replaced by the loader.
    expect(screen.getByLabelText("Tagline")).toHaveValue("A new tagline");
  });

  it("lets a business's own team preview a draft without counting a scan", async () => {
    const draft = stubApi({ "/api/public/live-business": { data: liveWorkspace(false) }, "/api/scans": { ok: true } });
    const page = open("/g/live-business");
    expect(await screen.findByText(/Draft preview/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Publish it" })).toHaveAttribute("href", "/dashboard/settings?business=live-business");
    expect(draft.calls()).toEqual(["/api/public/live-business"]);
    page.unmount();

    const published = stubApi({ "/api/public/live-business": { data: liveWorkspace(true) }, "/api/scans": { ok: true } });
    open("/g/live-business?source=qr");
    await waitFor(() => expect(published.calls()).toContain("/api/scans"));
    expect(screen.queryByText(/Draft preview/)).not.toBeInTheDocument();
  });

  it("counts a visit as a scan only when it came from a QR code or NFC tag", async () => {
    const api = stubApi({ "/api/public/live-business": { data: liveWorkspace(true) }, "/api/scans": { ok: true } });
    open("/g/live-business");
    expect(await screen.findByText("Menu & Order")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(api.calls()).not.toContain("/api/scans");
  });

  it("hides what is switched off in My Digital Hub from the guest page", async () => {
    const data = liveWorkspace(true);
    data.business!.features = data.business!.features.filter((feature) => !["wifi", "menu"].includes(feature));
    stubApi({ "/api/public/live-business": { data } });
    const home = open("/g/live-business");
    expect(await screen.findByText("Guest Services")).toBeInTheDocument();
    expect(screen.getByText("Payments")).toBeInTheDocument();
    expect(screen.queryByText("Menu & Order")).not.toBeInTheDocument();
    expect(screen.queryByText("Guest Wi-Fi")).not.toBeInTheDocument();
    home.unmount();

    open("/g/live-business/wifi"); // Someone who kept the link.
    expect(await screen.findByRole("heading", { name: "Not available right now" })).toBeInTheDocument();
    expect(screen.queryByText(data.business!.wifiPassword!)).not.toBeInTheDocument();
  });

  it("shows a guest's order in an open dashboard without emptying the form being filled in", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const data = liveWorkspace();
    const order = { ...createDemoData().orders.find((item) => item.channel !== "front-desk")!, id: "new-order", customerName: "Ana Cruz", orderStatus: "pending" as const };
    let orders: WorkspaceData["orders"] = [];
    const api = stubApi({
      "/api/owner": () => ({ data: { ...data, orders }, authenticated: true, businesses: [data.business], user: owner }),
      "/api/activity": () => ({ orders: orders[0]?.createdAt ?? null, bookings: null, feedback: null }),
    });
    const reads = () => api.calls().filter((path) => path === "/api/owner").length;
    open("/dashboard/settings");
    fireEvent.change(await screen.findByLabelText("Tagline"), { target: { value: "Half-typed" } });

    await vi.advanceTimersByTimeAsync(30_000);
    expect(reads()).toBe(1); // Nothing new, so nothing is loaded again.

    orders = [order];
    await vi.advanceTimersByTimeAsync(10_500);
    expect(await screen.findByRole("button", { name: "From your guests, 1 new" })).toBeInTheDocument();
    expect(reads()).toBe(2);
    expect(screen.getByLabelText("Tagline")).toHaveValue("Half-typed");
    fireEvent.click(screen.getByRole("button", { name: "From your guests, 1 new" }));
    expect(screen.getByRole("link", { name: /Order from Ana Cruz/ })).toHaveAttribute("href", "/dashboard/orders");
  });

  it("lists what a business still has to fill in, until it is done", async () => {
    const data = liveWorkspace();
    data.rooms = [{ id: "room", businessId: "live-business", name: "Garden Room", units: 2, nightlyRate: 0, nightlyCost: 0 }];
    data.menu = data.menu.map((item) => ({ ...item, cost: 50 }));
    data.scans = createDemoData().scans.slice(0, 1);
    data.business!.paymentMethods[0] = { ...data.business!.paymentMethods[0], enabled: true, accountNumber: "0917 000 0000" };
    stubApi({ "/api/owner": () => ({ data, authenticated: true, businesses: [data.business], user: owner }) });
    const first = open("/dashboard");
    expect(await screen.findByText("1 of 6 left. Tap one to fill it in.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Set your room rates/ })).toHaveAttribute("href", "/dashboard/rooms");
    first.unmount();

    data.rooms[0].nightlyRate = 3000;
    open("/dashboard");
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.queryByText("Finish setting up")).not.toBeInTheDocument();
  });

  it("brings a sample from an earlier day up to date and keeps the visitor's edits", async () => {
    const today = Date.now();
    vi.useFakeTimers({ toFake: ["Date"], now: today - 21 * 24 * 60 * 60 * 1000 });
    const earlier = createDemoData();
    earlier.menu[0] = { ...earlier.menu[0], name: "My own pancakes" };
    localStorage.setItem("merqato-one-demo-v3", JSON.stringify(earlier));
    vi.setSystemTime(today);

    let current: WorkspaceData | undefined;
    function Probe() { current = useWorkspace().data; return null; }
    render(<MemoryRouter initialEntries={["/dashboard?demo=1"]}><WorkspaceProvider><Probe /></WorkspaceProvider></MemoryRouter>);

    const newest = createDemoData().orders[0].createdAt;
    expect(businessDateKey(earlier.orders[0].createdAt)).not.toBe(businessDateKey(newest));
    expect(businessDateKey(current!.orders[0].createdAt)).toBe(businessDateKey(newest));
    expect(current!.menu[0].name).toBe("My own pancakes");
  });
});
