import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createDemoData } from "./demo";
import { buildActivitySeries, getChannelMix, getOrderStatusMix, getReportMetrics, getRevenueMix } from "./dashboardData";
import { WorkspaceProvider } from "./WorkspaceContext";
import { DashboardOverview } from "./components/DashboardOverview";
import { BookingsManager, InquiriesManager, MenuManager, OrdersManager } from "./components/DashboardManagers";
import { FeedbackManager, PromotionsManager, ReportsManager, StaffManager, TagsManager } from "./components/DashboardManagersMore";
import DashboardPage from "./pages/DashboardPage";
import { DataTable } from "./components/DashboardVisuals";
import { downloadFile } from "./utils";

vi.mock("./utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./utils")>();
  return { ...actual, downloadFile: vi.fn() };
});

describe("dashboard reporting data", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T12:00:00.000Z"));
  });

  afterEach(() => vi.useRealTimers());

  it("builds live activity from workspace events grouped by UTC date", () => {
    const data = createDemoData();
    data.scans = [
      { ...data.scans[0], id: "today-qr", source: "qr", createdAt: "2026-12-18T00:15:00.000Z" },
      { ...data.scans[1], id: "today-nfc", source: "nfc", createdAt: "2026-12-17T23:30:00-05:00" },
      { ...data.scans[0], id: "yesterday", source: "qr", createdAt: "2026-12-17T23:30:00.000Z" },
    ];
    data.orders = [{ ...data.orders[0], createdAt: "2026-12-18T08:00:00.000Z" }];
    data.bookings = [{ ...data.bookings[0], createdAt: "2026-12-17T10:00:00.000Z" }];
    data.feedback = [{ ...data.feedback[0], createdAt: "2026-12-18T09:00:00.000Z" }];
    data.metrics = { scans: 9999, orders: 9999, bookings: 9999, reviews: 9999 };

    const series = buildActivitySeries(data, 2, false);

    expect(series).toHaveLength(2);
    expect(series[0]).toMatchObject({ scans: 1, orders: 0, bookings: 1, feedback: 0 });
    expect(series[1]).toMatchObject({ scans: 2, orders: 1, bookings: 0, feedback: 1 });
  });

  it("groups revenue by menu category and puts unknown items under Other", () => {
    const data = createDemoData();
    const mix = getRevenueMix(data);

    // Demo orders: From the Grill = 1850 + 780*2, Island Favourites = 280*2 + 420.
    expect(mix[0]).toMatchObject({ label: "From the Grill", value: 3410 });
    expect(mix[1]).toMatchObject({ label: "Island Favourites", value: 980 });
    expect(mix.reduce((sum, item) => sum + item.value, 0)).toBe(data.orders.reduce((sum, order) => sum + order.total, 0));
  });

  it("keeps demo activity explicitly sample-based and within the requested range", () => {
    const data = createDemoData();
    const series = buildActivitySeries(data, 7, true);

    expect(series).toHaveLength(7);
    expect(series.every((point) => point.scans >= 0 && point.orders >= 0 && point.bookings >= 0 && point.feedback >= 0)).toBe(true);
    expect(series.reduce((sum, point) => sum + point.scans, 0)).toBeGreaterThan(0);
    expect(series.reduce((sum, point) => sum + point.scans, 0)).not.toBe(data.scans.length);
  });

  it("calculates order value, paid value, pending reviews and conversion", () => {
    const data = createDemoData();
    data.orders = data.orders.slice(0, 2);
    data.orders[0].paymentStatus = "paid";
    data.orders[1].paymentStatus = "pending_verification";
    data.metrics = { scans: 100, orders: 10, bookings: 4, reviews: 6 };

    expect(getReportMetrics(data)).toEqual({
      scans: 100,
      orders: 10,
      bookings: 4,
      feedback: 6,
      orderValue: 3970,
      paidValue: 2410,
      pendingPayments: 1,
      scanToOrder: 10,
    });
  });

  it("derives live channel and order-status mixes from workspace records", () => {
    const data = createDemoData();
    data.scans = [
      { ...data.scans[0], source: "qr" },
      { ...data.scans[1], source: "nfc" },
      { ...data.scans[0], id: "another-qr", source: "qr" },
    ];
    data.orders[0].orderStatus = "cancelled";

    expect(getChannelMix(data, false)).toEqual([
      { label: "QR scans", value: 2, color: "#6c5ce7" },
      { label: "NFC taps", value: 1, color: "#20b8a6" },
    ]);
    expect(getOrderStatusMix(data).find((item) => item.label === "Cancelled")?.value).toBe(1);
    expect(getOrderStatusMix(data).find((item) => item.label === "Confirmed")?.value).toBe(0);
    expect(getOrderStatusMix(data).find((item) => item.label === "Preparing")?.value).toBe(1);
    expect(getChannelMix(data, true).reduce((sum, item) => sum + item.value, 0)).toBe(data.metrics.scans);
  });
});

describe("modern reporting interfaces", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.mocked(downloadFile).mockClear();
    window.history.replaceState({}, "", "/dashboard/reports?demo=1");
  });

  function renderWithWorkspace(ui: React.ReactNode) {
    return render(<MemoryRouter initialEntries={["/dashboard/reports?demo=1"]}><WorkspaceProvider>{ui}</WorkspaceProvider></MemoryRouter>);
  }

  it("labels overview sample visuals and renders live-data table containers", () => {
    renderWithWorkspace(<DashboardOverview />);

    expect(screen.getByRole("heading", { name: "Your business, at a glance." })).toBeInTheDocument();
    expect(screen.getByText("Sample workspace")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Scans and orders activity over the selected period" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Scans breakdown" })).toBeInTheDocument();
    expect(screen.getByText("Recent activity")).toBeInTheDocument();
    expect(screen.getByText("Order pipeline")).toBeInTheDocument();
  });

  it("switches report ranges and exports the actual workspace events as CSV", () => {
    renderWithWorkspace(<ReportsManager />);

    expect(screen.getByText("Exploring with sample data")).toBeInTheDocument();
    expect(screen.getByText("ORD-1247")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Activity chart range"), { target: { value: "7" } });
    expect(screen.getByText("Scans and orders for the last 7 days.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(downloadFile).toHaveBeenCalledOnce();
    const [content, filename, type] = vi.mocked(downloadFile).mock.calls[0];
    expect(filename).toMatch(/^merqato-report-.*\.csv$/);
    expect(type).toBe("text/csv");
    expect(content).toContain('"order"');
    expect(content).toContain("ORD-1247");
    expect(content).toContain('"scan"');
  });

  it("renders consistent KPI summaries across the management sections", () => {
    const sections = [
      { ui: <MenuManager />, text: "Catalogue items" },
      { ui: <OrdersManager />, text: "Total orders" },
      { ui: <BookingsManager />, text: "Guest places" },
      { ui: <InquiriesManager />, text: "Average rating" },
      { ui: <PromotionsManager />, text: "Scheduled" },
      { ui: <FeedbackManager />, text: "Needs attention" },
      { ui: <TagsManager />, text: "Recorded scans" },
      { ui: <StaffManager />, text: "Staff accounts" },
    ];

    for (const section of sections) {
      const view = renderWithWorkspace(section.ui);
      expect(screen.getByText(section.text)).toBeInTheDocument();
      view.unmount();
    }
  });

  it("replaces the static dashboard period label with a working Reports shortcut", () => {
    renderWithWorkspace(<DashboardPage />);

    expect(screen.getByRole("link", { name: "View reports" })).toHaveAttribute("href", "/dashboard/reports?demo=1");
    expect(screen.queryByText("Last 30 Days")).not.toBeInTheDocument();
  });

  it("provides a useful empty state for data tables", () => {
    render(<DataTable<string> columns={[{ key: "name", header: "Name", render: (row) => row }]} rows={[]} getRowKey={(row) => row} empty={<div className="mq-modern-empty">No workspace events yet</div>} />);

    expect(screen.getByText("No workspace events yet")).toBeInTheDocument();
  });
});
