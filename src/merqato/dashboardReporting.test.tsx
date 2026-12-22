import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createDemoData } from "./demo";
import {
  buildActivitySeries, buildEventsCsv, buildExcelWorkbook, buildRevenueSeries, buildWorkbookSheets, compareSummary,
  getCategoryPerformance, getChannelMix, getGuestInsights, getInventoryInsights, getOrderStatusMix,
  getPeriodSummary, getProductInsights, getRoomInsights, isSampleWorkspace, resolveWindow, type RevenuePoint,
} from "./dashboardData";
import { addDays, businessDayKey, businessKeyLabel } from "./businessTime";
import { useWorkspace, WorkspaceProvider } from "./WorkspaceContext";
import type { Order } from "./types";
import { DashboardOverview } from "./components/DashboardOverview";
import { BookingsManager, MenuManager, OrdersManager } from "./components/DashboardManagers";
import { FeedbackManager, PromotionsManager, ReportsManager, StaffManager, TagsManager } from "./components/DashboardManagersMore";
import DashboardPage from "./pages/DashboardPage";
import { ActivityChart, DataTable, RevenueChart } from "./components/DashboardVisuals";
import { downloadFile, formatPeso } from "./utils";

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

  it("builds live activity from workspace events grouped by Palawan business date", () => {
    const data = createDemoData();
    data.scans = [
      { ...data.scans[0], id: "today-qr", source: "qr", createdAt: "2026-12-18T00:15:00.000Z" },
      { ...data.scans[1], id: "today-nfc", source: "nfc", createdAt: "2026-12-17T23:30:00-05:00" },
      { ...data.scans[0], id: "yesterday", source: "qr", createdAt: "2026-12-16T15:30:00.000Z" },
      { ...data.scans[0], id: "late-utc", source: "qr", createdAt: "2026-12-17T23:30:00.000Z" },
    ];
    data.orders = [{ ...data.orders[0], createdAt: "2026-12-18T08:00:00.000Z" }];
    data.bookings = [{ ...data.bookings[0], createdAt: "2026-12-17T10:00:00.000Z" }];
    data.feedback = [{ ...data.feedback[0], createdAt: "2026-12-18T09:00:00.000Z" }];
    data.metrics = { scans: 9999, orders: 9999, bookings: 9999, reviews: 9999 };

    const series = buildActivitySeries(data, 2);

    expect(series).toHaveLength(2);
    // Business dates use UTC+8: the late-UTC scan falls on 18 December in Palawan,
    // while the booking timestamp is still 17 December locally.
    expect(series[0]).toMatchObject({ scans: 0, orders: 0, bookings: 1, feedback: 0 });
    expect(series[1]).toMatchObject({ scans: 3, orders: 1, bookings: 0, feedback: 1 });
  });

  it("keeps activity within the requested range", () => {
    const data = createDemoData();
    const series = buildActivitySeries(data, 7);

    expect(series).toHaveLength(7);
    expect(series.every((point) => point.scans >= 0 && point.orders >= 0 && point.bookings >= 0 && point.feedback >= 0)).toBe(true);
    expect(series.reduce((sum, point) => sum + point.scans, 0)).toBeGreaterThan(0);
    expect(series.reduce((sum, point) => sum + point.scans, 0)).not.toBe(data.scans.length);
  });

  it("derives live channel and order-status mixes from workspace records", () => {
    const data = createDemoData();
    data.scans = [
      { ...data.scans[0], source: "qr" },
      { ...data.scans[1], source: "nfc" },
      { ...data.scans[0], id: "another-qr", source: "qr" },
    ];
    data.orders = [
      { ...data.orders[0], id: "mix-cancelled", orderStatus: "cancelled" },
      { ...data.orders[1], id: "mix-preparing", orderStatus: "preparing" },
      { ...data.orders[2], id: "mix-completed", orderStatus: "completed" },
    ];

    expect(getChannelMix(data)).toEqual([
      { label: "QR scans", value: 2, color: "#2f7d73" },
      { label: "NFC taps", value: 1, color: "#d9a441" },
    ]);
    expect(getOrderStatusMix(data).find((item) => item.label === "Cancelled")?.value).toBe(1);
    expect(getOrderStatusMix(data).find((item) => item.label === "Confirmed")?.value).toBe(0);
    expect(getOrderStatusMix(data).find((item) => item.label === "Preparing")?.value).toBe(1);
    expect(getOrderStatusMix(data).find((item) => item.label === "Completed")?.value).toBe(1);
  });
});

/** One day per amount, up to 18 December. Each day's sales cost `cost`, or nobody entered what they cost. */
function salesOf(revenues: number[], cost: number | undefined = undefined): RevenuePoint[] {
  return revenues.map((revenue, index) => {
    const key = businessDayKey(addDays(new Date("2026-12-18T04:00:00.000Z"), index - revenues.length + 1));
    const profit = cost === undefined ? 0 : revenue - cost;
    return { key, label: businessKeyLabel(key), revenue, cost: cost ?? 0, uncosted: cost === undefined ? revenue : 0, profit, margin: revenue ? (profit / revenue) * 100 : 0, orders: 1, roomNights: 0 };
  });
}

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

  it("shows sales, activity and orders on the overview", () => {
    renderWithWorkspace(<DashboardOverview />);

    expect(screen.getByRole("heading", { name: "Your business, at a glance." })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Sales by day" })).toHaveAttribute("aria-valuemax", "30");
    expect(screen.getByRole("img", { name: "Scans and orders activity over the selected period" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Scans breakdown" })).toBeInTheDocument();
    expect(screen.getByText("Recent activity")).toBeInTheDocument();
    expect(screen.getByText("Order pipeline")).toBeInTheDocument();
  });

  it("renders the overview KPI cards with dedicated visuals that reconcile with the sample ledger totals", () => {
    const data = createDemoData();
    const now = new Date();
    const summary = getPeriodSummary(data, resolveWindow(30, now));
    const series = buildRevenueSeries(data, 30, now);
    const busiest = Math.max(0, ...series.map((point) => point.orders));
    renderWithWorkspace(<DashboardOverview />);

    const cards = document.querySelectorAll(".mq-modern-metric");
    expect(cards).toHaveLength(4);
    expect(cards[0]).toHaveClass("mq-modern-metric--featured");
    cards.forEach((card) => expect(card).toHaveTextContent("Last 30 days"));
    expect(screen.getByRole("img", { name: "Daily revenue trend over the last 30 days" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: `Gross margin ${summary.margin.toFixed(1)}%` })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: new RegExp(`${formatPeso(Math.round(summary.collected))} collected and ${formatPeso(Math.round(summary.outstanding))} outstanding`) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: `Daily orders over the last 30 days; busiest day ${busiest} orders` })).toBeInTheDocument();
    expect(cards[0].textContent).toContain(formatPeso(Math.round(summary.revenue)));
    expect(cards[1].textContent).toContain(formatPeso(Math.round(summary.profit)));
    expect(cards[1].textContent).toContain(`${summary.margin.toFixed(1)}%`);
    expect(cards[2].textContent).toContain(formatPeso(Math.round(summary.collected)));
    expect(cards[2].textContent).toContain(formatPeso(Math.round(summary.outstanding)));
    expect(cards[3].textContent).toContain(String(summary.orderCount));
    expect(cards[3].textContent).toContain(`${summary.uniqueGuests} guests`);
    expect(summary.revenue).toBeCloseTo(series.reduce((sum, point) => sum + point.revenue, 0), 5);
    expect(summary.profit).toBeCloseTo(series.reduce((sum, point) => sum + point.profit, 0), 5);
    expect(summary.orderCount - summary.cancelledOrders).toBe(series.reduce((sum, point) => sum + point.orders, 0));
  });

  it("switches report ranges and exports the actual workspace events as CSV", () => {
    renderWithWorkspace(<ReportsManager />);

    expect(screen.getByRole("slider", { name: "Sales by day" })).toHaveAttribute("aria-valuemax", "30");
    expect(screen.getByText("ORD-2031")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Activity chart range"), { target: { value: "7" } });
    expect(screen.getByText("Scans and orders for the last 7 days.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(downloadFile).toHaveBeenCalledOnce();
    const [content, filename, type] = vi.mocked(downloadFile).mock.calls[0];
    expect(filename).toMatch(/^merqato-report-.*\.csv$/);
    expect(type).toBe("text/csv");
    expect(content).toContain('"order"');
    expect(content).toContain("ORD-2031");
    expect(content).toContain('"scan"');
  });

  it("renders consistent KPI summaries across the management sections", () => {
    const sections = [
      { ui: <MenuManager />, text: "Catalogue items" },
      { ui: <OrdersManager />, text: "Total orders" },
      { ui: <BookingsManager />, text: "Guest places" },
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

  it("gives every chart a scale in whole, round steps", () => {
    const axis = (container: HTMLElement) => Array.from(container.querySelectorAll(".mq-plot__scale span")).map((label) => label.textContent);
    const quiet = render(<ActivityChart series={[{ label: "Dec 18", scans: 5, orders: 1, bookings: 0, feedback: 0 }]} />);
    expect(axis(quiet.container)).toEqual(["0", "2", "4", "6"]);

    const sales = render(<RevenueChart series={salesOf([2400])} />);
    expect(axis(sales.container)).toEqual(["₱0", "₱1k", "₱2k", "₱3k"]);

    const empty = render(<RevenueChart series={salesOf([0])} />);
    expect(empty.getByText("No sales in this period")).toBeInTheDocument();
  });

  it("shows the amounts of the whole period, then of the day that is tapped", () => {
    const { container } = render(<RevenueChart series={salesOf([1000, 2400], 400)} />);
    const amounts = () => container.querySelector(".mq-sales__amounts")!.textContent;
    expect(amounts()).toContain("Last 2 days");
    expect(amounts()).toContain("₱3,400");
    expect(amounts()).toContain("₱2,600");

    const bars = screen.getByRole("slider", { name: "Sales by day" });
    fireEvent.keyDown(bars, { key: "ArrowLeft" });
    expect(amounts()).toContain("Dec 18");
    expect(amounts()).toContain("₱2,400");
    expect(amounts()).toContain("₱2,000");
    fireEvent.keyDown(bars, { key: "Escape" });
    expect(amounts()).toContain("Last 2 days");
  });

  it("adds longer periods up by week", () => {
    render(<RevenueChart series={salesOf(Array.from({ length: 90 }, () => 100))} />);
    expect(screen.getByRole("slider", { name: "Sales by week" })).toHaveAttribute("aria-valuemax", "13");
  });

  it("shows no gross profit for sales nobody entered a cost for", () => {
    const { container } = render(<RevenueChart series={salesOf([600], undefined)} />);
    const text = container.textContent;
    expect(text).toContain("Gross profit—");
    expect(text).toContain("Sales with no cost entered₱600");
  });
});

describe("dashboard analytics selectors and exports", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T12:00:00.000Z"));
  });

  afterEach(() => vi.useRealTimers());

  it("derives consistent summary, category, product, room, guest and stock insights from one dataset", () => {
    const data = createDemoData();
    const now = new Date();
    const window = resolveWindow(30, now);
    const summary = getPeriodSummary(data, window);
    const comparison = compareSummary(data, window);

    expect(summary.revenue).toBeGreaterThan(0);
    expect(summary.uncosted).toBe(0);
    expect(summary.profit).toBeCloseTo(summary.revenue - summary.cost, 5);
    expect(comparison.current).toEqual(summary);
    expect(comparison.previous.revenue).toBeGreaterThan(0);
    expect(comparison.delta.marginPoints).not.toBeNull();

    const categories = getCategoryPerformance(data, window);
    expect(categories.length).toBeGreaterThan(0);
    expect(categories.reduce((sum, category) => sum + category.revenue, 0)).toBeCloseTo(summary.revenue, 5);
    expect(categories.reduce((sum, category) => sum + category.share, 0)).toBeCloseTo(100, 5);
    for (const category of categories) expect(category.profit).toBeCloseTo(category.revenue - category.cost, 5);

    const products = getProductInsights(data, window);
    expect(products.products.length).toBeGreaterThan(0);
    expect(products.top.length).toBeGreaterThan(0);
    expect(products.mostProfitable[0].profit).toBeGreaterThanOrEqual(products.mostProfitable[products.mostProfitable.length - 1].profit);

    const rooms = getRoomInsights(data, window, now);
    expect(rooms.totalUnits).toBeGreaterThan(0);
    expect(rooms.occupancy).toBeGreaterThanOrEqual(0);
    expect(rooms.occupancy).toBeLessThanOrEqual(100);
    expect(rooms.availableTonight + rooms.occupiedTonight).toBe(rooms.totalUnits);
    expect(rooms.profit).toBeCloseTo(rooms.revenue - rooms.cost, 5);

    const guests = getGuestInsights(data, window);
    expect(guests.newGuests + guests.returningGuests).toBe(guests.uniqueGuests);
    expect(guests.repeatRate).toBeGreaterThanOrEqual(0);
    expect(guests.repeatRate).toBeLessThanOrEqual(100);

    const stock = getInventoryInsights(data);
    expect(stock.items.length).toBeGreaterThan(0);
    expect(stock.stockValue).toBeCloseTo(stock.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0), 5);
    expect(stock.suggestions.length).toBe(stock.outOfStock.length + stock.lowStock.length);
    for (const suggestion of stock.suggestions) expect(suggestion.estimatedCost).toBe(suggestion.suggestedQty * suggestion.item.unitCost);
  });

  it("does not borrow the sample price list's costs for another business", () => {
    const data = createDemoData();
    const now = new Date();
    const cafe = { ...data, business: { ...data.business!, id: "cafe", slug: "cafe" } };
    // Same name and price as an item on the sample price list, but no cost of its own.
    cafe.orders = [{ ...data.orders[0], businessId: "cafe", orderStatus: "completed", total: 300, createdAt: now.toISOString(), items: [{ menuItemId: "cafe-1", name: "Pancakes", price: 300, quantity: 1 }] }];
    const summary = getPeriodSummary(cafe, resolveWindow(30, now));

    expect(isSampleWorkspace(data)).toBe(true);
    expect(isSampleWorkspace(cafe)).toBe(false);
    expect(summary.revenue).toBe(300);
    expect(summary.uncosted).toBe(300);
    expect(summary.profit).toBe(0);
  });

  it("builds CSV and multi-sheet Excel exports from live workspace records", () => {
    const data = createDemoData();
    const now = new Date();
    const window = resolveWindow(30, now);

    const eventsCsv = buildEventsCsv(data);
    expect(eventsCsv).toContain('"order"');
    expect(eventsCsv).toContain(data.orders[0].reference);
    expect(eventsCsv).toContain('"scan"');

    const sheets = buildWorkbookSheets(data, window, now);
    expect(sheets[0].name).toBe("Summary");
    expect(sheets[0].rows[0][0]).toContain(data.business?.name ?? "Owner workspace");
    expect(sheets.map((sheet) => sheet.name)).toEqual(expect.arrayContaining(["Summary", "Daily sales", "Transactions", "Products", "Guests", "Bookings", "Rooms", "Inventory"]));
    const transactions = sheets.find((sheet) => sheet.name === "Transactions")!;
    expect(transactions.rows[0]).toContain("Profit");
    expect(JSON.stringify(transactions.rows)).toContain(data.orders[0].reference);

    const workbook = buildExcelWorkbook(sheets);
    expect(workbook).toContain("<?mso-application progid=\"Excel.Sheet\"?>");
    expect(workbook).toContain("<Worksheet ss:Name=\"Summary\">");
    expect(workbook).toContain("<Worksheet ss:Name=\"Transactions\">");
  });
});

function WorkspaceProbe({ onReady }: { onReady: (context: ReturnType<typeof useWorkspace>) => void }) {
  const context = useWorkspace();
  onReady(context);
  return null;
}

describe("browser-local workspace management actions", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, "", "/dashboard?demo=1");
  });

  it("marks an order paid, refunds it, records a front-desk charge and saves room and stock records", async () => {
    let workspace!: ReturnType<typeof useWorkspace>;
    render(<MemoryRouter initialEntries={["/dashboard?demo=1"]}><WorkspaceProvider><WorkspaceProbe onReady={(context) => { workspace = context; }} /></WorkspaceProvider></MemoryRouter>);
    await waitFor(() => expect(workspace.mode).toBe("demo"));
    expect(workspace.data.orders.length).toBeGreaterThan(50);
    expect(workspace.data.rooms?.length).toBeGreaterThan(0);
    expect(workspace.data.inventory?.length).toBeGreaterThan(0);

    const pending = workspace.data.orders.find((order) => order.paymentStatus === "pending" && order.orderStatus !== "cancelled")!;
    await act(async () => { await workspace.markOrderPaid(pending.id, "QA-REF-001"); });
    await waitFor(() => {
      const updated = workspace.data.orders.find((order) => order.id === pending.id);
      expect(updated?.paymentStatus).toBe("paid");
      expect(updated?.paymentReference).toBe("QA-REF-001");
    });

    await act(async () => { await workspace.refundOrder(pending.id); });
    await waitFor(() => {
      const refunded = workspace.data.orders.find((order) => order.id === pending.id);
      expect(refunded?.paymentStatus).toBe("refunded");
      expect(refunded?.orderStatus).toBe("cancelled");
      expect(refunded?.refundedAmount).toBe(pending.total);
    });

    let failure = "";
    await act(async () => { try { await workspace.markOrderPaid(pending.id); } catch (cause) { failure = cause instanceof Error ? cause.message : ""; } });
    expect(failure).toContain("orders cannot be marked as paid.");

    let charge: Order | undefined;
    await act(async () => {
      charge = await workspace.recordCharge({
        customerName: "QA Guest", customerPhone: "Room OS-1",
        items: [{ menuItemId: "custom-transfer", name: "Airport transfer", price: 1200, quantity: 2, cost: 500, category: "Tours & activities" }],
        paymentMethod: "Cash at the resort", category: "Tours & activities", paid: false, roomNumber: "OS-1", note: "QA charge",
      });
    });
    await waitFor(() => {
      const saved = workspace.data.orders.find((order) => order.id === charge?.id);
      expect(saved?.reference).toMatch(/^CHG-/);
      expect(saved?.total).toBe(2400);
      expect(saved?.paymentStatus).toBe("pending");
      expect(saved?.channel).toBe("front-desk");
    });

    failure = "";
    await act(async () => {
      try { await workspace.recordCharge({ customerName: "QA Guest", customerPhone: "Room 1", items: [], paymentMethod: "Cash at the resort", paid: true }); }
      catch (cause) { failure = cause instanceof Error ? cause.message : ""; }
    });
    expect(failure).toContain("Add at least one item to the charge.");

    const rooms = workspace.data.rooms!;
    await act(async () => { await workspace.saveRoomType({ ...rooms[0], id: "qa-room", name: "QA Garden Room", units: 2, nightlyRate: 3500, nightlyCost: 900 }); });
    await waitFor(() => expect(workspace.data.rooms?.some((room) => room.id === "qa-room" && room.name === "QA Garden Room")).toBe(true));
    failure = "";
    await act(async () => { try { await workspace.saveRoomType({ ...rooms[0], id: "qa-bad-room", name: " ", units: 0 }); } catch (cause) { failure = cause instanceof Error ? cause.message : ""; } });
    expect(failure).toContain("Add a name for this room type.");

    const stock = workspace.data.inventory![0];
    await act(async () => { await workspace.saveInventoryItem({ ...stock, id: "qa-stock", name: "QA Sparkling Water", quantity: 12, unitCost: 45 }); });
    await waitFor(() => expect(workspace.data.inventory?.some((item) => item.id === "qa-stock" && item.quantity === 12)).toBe(true));
    failure = "";
    await act(async () => { try { await workspace.saveInventoryItem({ ...stock, id: "qa-bad-stock", quantity: -1 }); } catch (cause) { failure = cause instanceof Error ? cause.message : ""; } });
    expect(failure).toContain("Stock quantity cannot be negative.");

    await waitFor(() => {
      const stored = localStorage.getItem("merqato-one-demo-v2") ?? "";
      expect(stored).toContain("qa-room");
      expect(stored).toContain("qa-stock");
      expect(stored).toContain("QA-REF-001");
    });
  });
});
