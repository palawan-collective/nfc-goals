import type {
  InventoryItem, Order, OrderChannel, OrderItem, OrderStatus, RoomType, WorkspaceData,
} from "./types";
import {
  addDays, businessDateKey, businessDayKey, businessDayStart, businessHour, businessKeyLabel, businessWeekday, DAY_MS,
} from "./businessTime";
import { demoBusinessId } from "./demo";
import { sampleCategoryOrder, sampleProductById } from "./sampleLedger";
import { formatPeso } from "./utils";

/**
 * Shared analytics and selector layer for the owner workspace.
 *
 * Every number shown in the dashboard is derived from the same workspace
 * records (orders with line-item costs, scans, bookings, feedback, rooms and
 * stock). Day, hour and weekday grouping uses Palawan business time (UTC+8).
 */

/** The seeded Cayo Coco workspace. Businesses people create themselves are never "sample data". */
export function isSampleWorkspace(data: WorkspaceData) {
  return data.business?.id === demoBusinessId;
}

export const CHART_COLORS = {
  teal: "#2f7d73",
  deepTeal: "#1f5b54",
  lagoon: "#5aa6a0",
  gold: "#d9a441",
  sand: "#c9a66b",
  ocean: "#3f6d8c",
  coral: "#c96a4b",
  sage: "#7d9b76",
  driftwood: "#9a7b5a",
  ink: "#23484a",
  muted: "#94a3a0",
} as const;

const FALLBACK_PALETTE = [
  CHART_COLORS.ocean, CHART_COLORS.gold, CHART_COLORS.sage, CHART_COLORS.coral,
  CHART_COLORS.lagoon, CHART_COLORS.driftwood, CHART_COLORS.ink, CHART_COLORS.muted,
];

export const CATEGORY_COLORS: Record<string, string> = {
  Stays: CHART_COLORS.teal,
  "Breakfast extras": CHART_COLORS.gold,
  "Bar & drinks": CHART_COLORS.ocean,
  "Tours & activities": CHART_COLORS.coral,
  "Spa & wellness": CHART_COLORS.sage,
  "Beach dining": CHART_COLORS.driftwood,
  Boutique: CHART_COLORS.ink,
  Other: CHART_COLORS.muted,
};

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) hash = (hash * 31 + value.charCodeAt(index)) | 0;
  return Math.abs(hash);
}

export function categoryColor(name: string) {
  if (CATEGORY_COLORS[name]) return CATEGORY_COLORS[name];
  const known = sampleCategoryOrder.indexOf(name);
  if (known >= 0) return FALLBACK_PALETTE[known % FALLBACK_PALETTE.length];
  return FALLBACK_PALETTE[hashString(name) % FALLBACK_PALETTE.length];
}

export function paymentColor(method: string, index = 0) {
  if (/cash/i.test(method)) return CHART_COLORS.gold;
  if (/paypal/i.test(method)) return CHART_COLORS.ocean;
  if (/gcash|maya/i.test(method)) return CHART_COLORS.teal;
  return FALLBACK_PALETTE[(hashString(method) + index) % FALLBACK_PALETTE.length];
}

// ---------------------------------------------------------------------------
// Date windows (business time)
// ---------------------------------------------------------------------------

export type TimeWindow = { startMs: number; endMs: number };

export type AnalyticsWindow = TimeWindow & {
  days: number;
  startKey: string;
  endKey: string;
  previousStartMs: number;
  previousEndMs: number;
};

/** Window covering the last `days` business days, including today. */
export function resolveWindow(days: number, now: Date = new Date()): AnalyticsWindow {
  const spanDays = Math.max(1, Math.floor(Number(days) || 1));
  const todayStart = businessDayStart(now);
  const start = addDays(todayStart, -(spanDays - 1));
  const end = addDays(todayStart, 1);
  const span = spanDays * DAY_MS;
  return {
    days: spanDays,
    startMs: start.getTime(),
    endMs: end.getTime(),
    startKey: businessDayKey(start),
    endKey: businessDayKey(todayStart),
    previousStartMs: start.getTime() - span,
    previousEndMs: start.getTime(),
  };
}

function timeOf(value: string | undefined) {
  if (!value) return Number.NaN;
  return new Date(value).getTime();
}

export function inWindow(value: string | undefined, window: TimeWindow) {
  const time = timeOf(value);
  return Number.isFinite(time) && time >= window.startMs && time < window.endMs;
}

export function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

// ---------------------------------------------------------------------------
// Transaction ledger
// ---------------------------------------------------------------------------

export type LedgerTransaction = {
  id: string;
  reference: string;
  createdAt: string;
  updatedAt?: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  total: number;
  cost: number;
  /** Value of the lines nobody entered a cost for. */
  uncosted: number;
  profit: number;
  category: string;
  paymentMethod: string;
  paymentStatus: Order["paymentStatus"];
  orderStatus: OrderStatus;
  channel: OrderChannel;
  paidAt?: string;
  refundedAt?: string;
  refundedAmount?: number;
  roomNumber?: string;
  note?: string;
  sample: boolean;
  isStay: boolean;
};

type Sales = { revenue: number; cost: number; uncosted: number };

/** Gross profit counts only sales with a known cost. The rest would look like pure profit. */
function withProfit<T extends Sales>(sales: T) {
  const known = sales.revenue - sales.uncosted;
  const profit = known - sales.cost;
  return { ...sales, profit, margin: known > 0 ? (profit / known) * 100 : 0 };
}

/** True when none of these sales has a cost, so there is no gross profit to show. */
export function profitUnknown({ revenue, uncosted }: Pick<Sales, "revenue" | "uncosted">) {
  return uncosted > 0 && uncosted >= revenue;
}

/** Unit cost, if someone entered one. Seeded items are matched by id, because other businesses sell "Pancakes" too. */
function itemCost(item: OrderItem) {
  if (typeof item.cost === "number" && Number.isFinite(item.cost)) return item.cost;
  const seeded = sampleProductById(item.menuItemId);
  return seeded && seeded.price === item.price ? seeded.cost : undefined;
}

/** What a line of an order adds to the cost, or to the sales without one. */
function lineCost(item: OrderItem): Pick<Sales, "cost" | "uncosted"> {
  const cost = itemCost(item);
  return cost === undefined ? { cost: 0, uncosted: item.price * item.quantity } : { cost: cost * item.quantity, uncosted: 0 };
}

function itemCategory(item: OrderItem): string | undefined {
  if (item.category) return item.category;
  return sampleProductById(item.menuItemId)?.category;
}

function orderCategory(order: Order, items: OrderItem[]): string {
  if (order.category) return order.category;
  const counts = new Map<string, number>();
  for (const item of items) {
    const category = itemCategory(item);
    if (category) counts.set(category, (counts.get(category) ?? 0) + item.price * item.quantity);
  }
  let best = "Other";
  let bestValue = 0;
  for (const [category, value] of counts) {
    if (value > bestValue) {
      best = category;
      bestValue = value;
    }
  }
  return best;
}

export function toTransaction(order: Order): LedgerTransaction {
  const lines = order.items.map(lineCost);
  const cost = lines.reduce((sum, line) => sum + line.cost, 0);
  const uncosted = lines.reduce((sum, line) => sum + line.uncosted, 0);
  const total = Number.isFinite(order.total) ? order.total : order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const category = orderCategory(order, order.items);
  return {
    id: order.id,
    reference: order.reference,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    items: order.items,
    total,
    cost,
    uncosted,
    profit: withProfit({ revenue: total, cost, uncosted }).profit,
    category,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    channel: order.channel ?? "qr",
    paidAt: order.paidAt ?? (order.paymentStatus === "paid" ? order.createdAt : undefined),
    refundedAt: order.refundedAt,
    refundedAmount: order.refundedAmount,
    roomNumber: order.roomNumber,
    note: order.note,
    sample: Boolean(order.sample),
    isStay: category === "Stays" || order.items.some((item) => itemCategory(item) === "Stays"),
  };
}

export function buildLedger(data: WorkspaceData): LedgerTransaction[] {
  return data.orders
    .map(toTransaction)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------------------
// Period summary
// ---------------------------------------------------------------------------

export type PeriodSummary = {
  revenue: number;
  cost: number;
  uncosted: number;
  profit: number;
  margin: number;
  collected: number;
  outstanding: number;
  refunds: number;
  averageOrder: number;
  orderCount: number;
  /** Orders guests placed themselves through a QR code or NFC tag. */
  guestOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  cancellationRate: number;
  paidOrders: number;
  pendingVerification: number;
  bookingCount: number;
  bookingGuests: number;
  scanCount: number;
  feedbackCount: number;
  averageRating: number;
  uniqueGuests: number;
  returningGuests: number;
  newGuests: number;
  repeatRate: number;
};

const OPEN_PAYMENT_STATUSES = new Set(["pending", "pending_verification", "failed"]);

function normalizePhone(value: string) {
  return value.replace(/\D/g, "");
}

function firstOrderByGuest(orders: Order[]) {
  const first = new Map<string, number>();
  for (const order of orders) {
    if (order.orderStatus === "cancelled") continue;
    const key = normalizePhone(order.customerPhone) || `name:${order.customerName.trim().toLowerCase()}`;
    const time = timeOf(order.createdAt);
    if (!Number.isFinite(time)) continue;
    const current = first.get(key);
    if (current === undefined || time < current) first.set(key, time);
  }
  return first;
}

function emptySummary(): PeriodSummary {
  return {
    revenue: 0, cost: 0, uncosted: 0, profit: 0, margin: 0, collected: 0, outstanding: 0, refunds: 0, averageOrder: 0,
    orderCount: 0, guestOrders: 0, completedOrders: 0, cancelledOrders: 0, cancellationRate: 0, paidOrders: 0, pendingVerification: 0,
    bookingCount: 0, bookingGuests: 0, scanCount: 0, feedbackCount: 0, averageRating: 0,
    uniqueGuests: 0, returningGuests: 0, newGuests: 0, repeatRate: 0,
  };
}

export function getPeriodSummary(data: WorkspaceData, window: TimeWindow): PeriodSummary {
  const summary = emptySummary();

  for (const order of data.orders) {
    if (!inWindow(order.createdAt, window)) continue;
    summary.orderCount += 1;
    if (order.channel !== "front-desk") summary.guestOrders += 1;
    if (order.orderStatus === "completed") summary.completedOrders += 1;
    if (order.orderStatus === "cancelled") {
      summary.cancelledOrders += 1;
      if (order.paymentStatus === "refunded" || typeof order.refundedAmount === "number") {
        summary.refunds += order.refundedAmount ?? order.total;
      }
      continue;
    }
    const transaction = toTransaction(order);
    summary.revenue += transaction.total;
    summary.cost += transaction.cost;
    summary.uncosted += transaction.uncosted;
    if (order.paymentStatus === "paid") {
      summary.collected += transaction.total;
      summary.paidOrders += 1;
    } else if (OPEN_PAYMENT_STATUSES.has(order.paymentStatus)) {
      summary.outstanding += transaction.total;
      if (order.paymentStatus === "pending_verification") summary.pendingVerification += 1;
    }
  }

  Object.assign(summary, withProfit(summary));
  const billableOrders = summary.orderCount - summary.cancelledOrders;
  summary.averageOrder = billableOrders > 0 ? summary.revenue / billableOrders : 0;
  summary.cancellationRate = summary.orderCount > 0 ? (summary.cancelledOrders / summary.orderCount) * 100 : 0;

  for (const booking of data.bookings) {
    if (!inWindow(booking.createdAt, window)) continue;
    if (booking.status === "cancelled") continue;
    summary.bookingCount += 1;
    summary.bookingGuests += booking.guests;
  }
  summary.scanCount = data.scans.filter((scan) => inWindow(scan.createdAt, window)).length;

  const feedback = data.feedback.filter((item) => inWindow(item.createdAt, window));
  summary.feedbackCount = feedback.length;
  summary.averageRating = feedback.length ? feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length : 0;

  const firstOrders = firstOrderByGuest(data.orders);
  const guests = new Set<string>();
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled" || !inWindow(order.createdAt, window)) continue;
    const key = normalizePhone(order.customerPhone) || `name:${order.customerName.trim().toLowerCase()}`;
    if (!guests.has(key)) {
      guests.add(key);
      const first = firstOrders.get(key);
      if (first !== undefined && first < window.startMs) summary.returningGuests += 1;
    }
  }
  summary.uniqueGuests = guests.size;
  summary.newGuests = Math.max(0, summary.uniqueGuests - summary.returningGuests);
  summary.repeatRate = summary.uniqueGuests > 0 ? (summary.returningGuests / summary.uniqueGuests) * 100 : 0;

  return summary;
}

export type ComparedSummary = {
  current: PeriodSummary;
  previous: PeriodSummary;
  delta: {
    revenue: number | null;
    profit: number | null;
    collected: number | null;
    orders: number | null;
    averageOrder: number | null;
    guests: number | null;
    bookings: number | null;
    scans: number | null;
    marginPoints: number | null;
  };
};

export function compareSummary(data: WorkspaceData, window: AnalyticsWindow): ComparedSummary {
  const current = getPeriodSummary(data, window);
  const previous = getPeriodSummary(data, { startMs: window.previousStartMs, endMs: window.previousEndMs });
  return {
    current,
    previous,
    delta: {
      revenue: percentChange(current.revenue, previous.revenue),
      profit: percentChange(current.profit, previous.profit),
      collected: percentChange(current.collected, previous.collected),
      orders: percentChange(current.orderCount, previous.orderCount),
      averageOrder: percentChange(current.averageOrder, previous.averageOrder),
      guests: percentChange(current.uniqueGuests, previous.uniqueGuests),
      bookings: percentChange(current.bookingCount, previous.bookingCount),
      scans: percentChange(current.scanCount, previous.scanCount),
      marginPoints: previous.revenue > 0 ? current.margin - previous.margin : null,
    },
  };
}

// ---------------------------------------------------------------------------
// Activity series and mixes
// ---------------------------------------------------------------------------

export type ActivityPoint = {
  label: string;
  scans: number;
  orders: number;
  bookings: number;
  feedback: number;
};

export type MixItem = {
  label: string;
  value: number;
  color: string;
};

function countByBusinessDay(items: Array<{ createdAt: string }>) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = businessDayKey(item.createdAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

/** Scans, orders, bookings and feedback per business day, derived from actual records. */
export function buildActivitySeries(data: WorkspaceData, days: number, now: Date = new Date()): ActivityPoint[] {
  const span = Math.max(1, Math.floor(Number(days) || 1));
  const todayStart = businessDayStart(now);
  const scans = countByBusinessDay(data.scans);
  const orders = countByBusinessDay(data.orders);
  const bookings = countByBusinessDay(data.bookings);
  const feedback = countByBusinessDay(data.feedback);
  return Array.from({ length: span }, (_, index) => {
    const date = addDays(todayStart, -(span - 1 - index));
    const key = businessDayKey(date);
    return {
      label: businessKeyLabel(key),
      scans: scans.get(key) ?? 0,
      orders: orders.get(key) ?? 0,
      bookings: bookings.get(key) ?? 0,
      feedback: feedback.get(key) ?? 0,
    };
  });
}

export type RevenuePoint = {
  key: string;
  label: string;
  revenue: number;
  cost: number;
  uncosted: number;
  profit: number;
  margin: number;
  orders: number;
  roomNights: number;
};

/** Daily sales, cost, profit and orders for the selected window. */
export function buildRevenueSeries(data: WorkspaceData, days: number, now: Date = new Date()): RevenuePoint[] {
  const window = resolveWindow(days, now);
  const buckets = new Map<string, RevenuePoint>();
  for (let index = 0; index < window.days; index += 1) {
    const day = addDays(new Date(window.startMs), index);
    const key = businessDayKey(day);
    buckets.set(key, { key, label: businessKeyLabel(key), revenue: 0, cost: 0, uncosted: 0, profit: 0, margin: 0, orders: 0, roomNights: 0 });
  }
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled") continue;
    const key = businessDayKey(order.createdAt);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const transaction = toTransaction(order);
    bucket.revenue += transaction.total;
    bucket.cost += transaction.cost;
    bucket.uncosted += transaction.uncosted;
    bucket.orders += 1;
    if (transaction.isStay) bucket.roomNights += order.items.filter((item) => itemCategory(item) === "Stays").reduce((sum, item) => sum + item.quantity, 0);
  }
  return Array.from(buckets.values()).map(withProfit);
}

/** Adds days up to one longer period, keyed by its last day. */
export function sumSales(days: RevenuePoint[], label: string): RevenuePoint {
  const sum = (key: "revenue" | "cost" | "uncosted" | "orders" | "roomNights") => days.reduce((total, day) => total + day[key], 0);
  return withProfit({
    key: days[days.length - 1].key, label,
    revenue: sum("revenue"), cost: sum("cost"), uncosted: sum("uncosted"), orders: sum("orders"), roomNights: sum("roomNights"),
  });
}

/** Whole weeks, counted back from the latest day. */
export function weeklySales(days: RevenuePoint[]): RevenuePoint[] {
  const weeks: RevenuePoint[] = [];
  for (let end = days.length; end > 0; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), end);
    weeks.unshift(sumSales(week, `${week[0].label} – ${week[week.length - 1].label}`));
  }
  return weeks;
}

export function getChannelMix(data: WorkspaceData, window?: TimeWindow): MixItem[] {
  const scans = window ? data.scans.filter((scan) => inWindow(scan.createdAt, window)) : data.scans;
  return [
    { label: "QR scans", value: scans.filter((scan) => scan.source === "qr").length, color: CHART_COLORS.teal },
    { label: "NFC taps", value: scans.filter((scan) => scan.source === "nfc").length, color: CHART_COLORS.gold },
  ];
}

export function getOrderStatusMix(data: WorkspaceData, window?: TimeWindow): MixItem[] {
  const statuses: Array<{ key: OrderStatus; label: string; color: string }> = [
    { key: "pending", label: "Pending", color: CHART_COLORS.gold },
    { key: "confirmed", label: "Confirmed", color: CHART_COLORS.ocean },
    { key: "preparing", label: "Preparing", color: "#7f9bb0" },
    { key: "ready", label: "Ready", color: CHART_COLORS.lagoon },
    { key: "completed", label: "Completed", color: CHART_COLORS.teal },
    { key: "cancelled", label: "Cancelled", color: CHART_COLORS.coral },
  ];
  const orders = window ? data.orders.filter((order) => inWindow(order.createdAt, window)) : data.orders;
  return statuses.map((status) => ({
    label: status.label,
    value: orders.filter((order) => order.orderStatus === status.key).length,
    color: status.color,
  }));
}

export function getPaymentMix(data: WorkspaceData, window: TimeWindow): MixItem[] {
  const totals = new Map<string, number>();
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled" || !inWindow(order.createdAt, window)) continue;
    totals.set(order.paymentMethod, (totals.get(order.paymentMethod) ?? 0) + order.total);
  }
  return Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, value], index) => ({ label, value, color: paymentColor(label, index) }));
}

export function getChannelOrderMix(data: WorkspaceData, window: TimeWindow): MixItem[] {
  const labels: Record<OrderChannel, { label: string; color: string }> = {
    qr: { label: "QR order", color: CHART_COLORS.teal },
    nfc: { label: "NFC order", color: CHART_COLORS.gold },
    "front-desk": { label: "Front desk", color: CHART_COLORS.ocean },
  };
  const orders = data.orders.filter((order) => order.orderStatus !== "cancelled" && inWindow(order.createdAt, window));
  return (Object.keys(labels) as OrderChannel[]).map((key) => ({
    label: labels[key].label,
    value: orders.filter((order) => (order.channel ?? "qr") === key).length,
    color: labels[key].color,
  }));
}

// ---------------------------------------------------------------------------
// Categories and products
// ---------------------------------------------------------------------------

export type CategoryPerformance = {
  label: string;
  revenue: number;
  cost: number;
  uncosted: number;
  profit: number;
  margin: number;
  orders: number;
  share: number;
  color: string;
};

export function getCategoryPerformance(data: WorkspaceData, window: TimeWindow): CategoryPerformance[] {
  const totals = new Map<string, CategoryPerformance>();
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled" || !inWindow(order.createdAt, window)) continue;
    const transaction = toTransaction(order);
    const entry = totals.get(transaction.category) ?? {
      label: transaction.category, revenue: 0, cost: 0, uncosted: 0, profit: 0, margin: 0, orders: 0, share: 0, color: categoryColor(transaction.category),
    };
    entry.revenue += transaction.total;
    entry.cost += transaction.cost;
    entry.uncosted += transaction.uncosted;
    entry.orders += 1;
    totals.set(transaction.category, entry);
  }
  const list = Array.from(totals.values()).sort((a, b) => b.revenue - a.revenue);
  const totalRevenue = list.reduce((sum, entry) => sum + entry.revenue, 0);
  return list.map((entry) => ({
    ...withProfit(entry),
    share: totalRevenue > 0 ? (entry.revenue / totalRevenue) * 100 : 0,
  }));
}

export type ProductPerformance = {
  key: string;
  name: string;
  category: string;
  quantity: number;
  orders: number;
  revenue: number;
  cost: number;
  uncosted: number;
  profit: number;
  margin: number;
  color: string;
};

export function getProductPerformance(data: WorkspaceData, window: TimeWindow): ProductPerformance[] {
  const products = new Map<string, ProductPerformance & { orderIds: Set<string> }>();
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled" || !inWindow(order.createdAt, window)) continue;
    for (const item of order.items) {
      const key = item.menuItemId || item.name;
      const category = itemCategory(item) ?? orderCategory(order, order.items);
      const entry = products.get(key) ?? {
        key, name: item.name, category, quantity: 0, orders: 0, revenue: 0, cost: 0, uncosted: 0, profit: 0, margin: 0,
        color: categoryColor(category), orderIds: new Set<string>(),
      };
      entry.quantity += item.quantity;
      entry.revenue += item.price * item.quantity;
      const line = lineCost(item);
      entry.cost += line.cost;
      entry.uncosted += line.uncosted;
      entry.orderIds.add(order.id);
      products.set(key, entry);
    }
  }
  return Array.from(products.values())
    .map(({ orderIds, ...entry }) => ({
      ...withProfit(entry),
      orders: orderIds.size,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export type ProductInsights = {
  products: ProductPerformance[];
  top: ProductPerformance[];
  bottom: ProductPerformance[];
  mostProfitable: ProductPerformance[];
  leastProfitable: ProductPerformance[];
};

export function getProductInsights(data: WorkspaceData, window: TimeWindow): ProductInsights {
  const products = getProductPerformance(data, window);
  const withRevenue = products.filter((product) => product.revenue > 0);
  const withKnownProfit = withRevenue.filter((product) => !profitUnknown(product));
  return {
    products,
    top: withRevenue.slice(0, 6),
    bottom: [...withRevenue].reverse().slice(0, 5),
    mostProfitable: [...withKnownProfit].sort((a, b) => b.profit - a.profit).slice(0, 5),
    leastProfitable: [...withKnownProfit].sort((a, b) => a.profit - b.profit).slice(0, 5),
  };
}

export type ProductRanking = "top" | "bottom" | "most-profitable" | "least-profitable";

export function rankProducts(insights: ProductInsights, ranking: ProductRanking): ProductPerformance[] {
  if (ranking === "top") return insights.products.filter((product) => product.revenue > 0).slice(0, 10);
  if (ranking === "bottom") return insights.bottom;
  if (ranking === "most-profitable") return insights.mostProfitable;
  return insights.leastProfitable;
}

// ---------------------------------------------------------------------------
// Guests
// ---------------------------------------------------------------------------

export type GuestSummary = {
  key: string;
  name: string;
  phone: string;
  orders: number;
  spend: number;
  averageOrder: number;
  firstOrderAt: string;
  lastOrderAt: string;
  returning: boolean;
};

function guestKey(order: Pick<Order, "customerPhone" | "customerName">) {
  return normalizePhone(order.customerPhone) || `name:${order.customerName.trim().toLowerCase()}`;
}

function summarizeGuests(orders: Order[]): GuestSummary[] {
  const guests = new Map<string, GuestSummary & { firstMs: number; lastMs: number }>();
  for (const order of orders) {
    if (order.orderStatus === "cancelled") continue;
    const key = guestKey(order);
    const time = timeOf(order.createdAt);
    if (!Number.isFinite(time)) continue;
    const entry = guests.get(key) ?? {
      key, name: order.customerName, phone: order.customerPhone || "No phone", orders: 0, spend: 0, averageOrder: 0,
      firstOrderAt: order.createdAt, lastOrderAt: order.createdAt, returning: false, firstMs: time, lastMs: time,
    };
    entry.orders += 1;
    entry.spend += order.total;
    if (time < entry.firstMs) { entry.firstMs = time; entry.firstOrderAt = order.createdAt; }
    if (time >= entry.lastMs) { entry.lastMs = time; entry.lastOrderAt = order.createdAt; entry.name = order.customerName; entry.phone = order.customerPhone || entry.phone; }
    guests.set(key, entry);
  }
  return Array.from(guests.values())
    .map(({ firstMs, lastMs, ...guest }) => ({
      ...guest,
      averageOrder: guest.orders > 0 ? guest.spend / guest.orders : 0,
      returning: guest.orders > 1,
    }))
    .sort((a, b) => b.spend - a.spend);
}

export type GuestInsights = {
  uniqueGuests: number;
  returningGuests: number;
  newGuests: number;
  repeatRate: number;
  topGuests: GuestSummary[];
  directory: GuestSummary[];
};

export function getGuestInsights(data: WorkspaceData, window: TimeWindow): GuestInsights {
  const allTime = summarizeGuests(data.orders);
  const windowOrders = data.orders.filter((order) => order.orderStatus !== "cancelled" && inWindow(order.createdAt, window));
  const windowGuests = summarizeGuests(windowOrders);
  const topGuests = windowGuests.slice(0, 8);
  const firstByKey = new Map(allTime.map((guest) => [guest.key, timeOf(guest.firstOrderAt)]));
  const returningKeys = new Set<string>();
  for (const order of windowOrders) {
    const key = guestKey(order);
    const first = firstByKey.get(key);
    if (first !== undefined && first < window.startMs) returningKeys.add(key);
  }
  const uniqueGuests = windowGuests.length;
  const returningGuests = returningKeys.size;
  return {
    uniqueGuests,
    returningGuests,
    newGuests: Math.max(0, uniqueGuests - returningGuests),
    repeatRate: uniqueGuests > 0 ? (returningGuests / uniqueGuests) * 100 : 0,
    topGuests,
    directory: allTime,
  };
}

// ---------------------------------------------------------------------------
// Rooms, occupancy and stock
// ---------------------------------------------------------------------------

export type RoomPerformance = RoomType & {
  nightsSold: number;
  stayRevenue: number;
  stayCost: number;
  stayUncosted: number;
  occupancy: number;
  adr: number;
  revPar: number;
  occupiedTonight: number;
  availableTonight: number;
};

export type RoomInsights = {
  rooms: RoomPerformance[];
  totalUnits: number;
  occupiedTonight: number;
  availableTonight: number;
  occupancyTonight: number;
  occupancy: number;
  nightsSold: number;
  revenue: number;
  cost: number;
  uncosted: number;
  profit: number;
  adr: number;
  revPar: number;
  windowDays: number;
};

type StayStayNight = { productId: string; name: string; checkInMs: number; checkOutMs: number; unitPrice: number; unitCost?: number; roomNumber?: string };

function extractStays(data: WorkspaceData): StayStayNight[] {
  const stays: StayStayNight[] = [];
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled") continue;
    for (const item of order.items) {
      if (itemCategory(item) !== "Stays") continue;
      const nights = Math.max(0, Math.floor(item.quantity));
      if (!nights) continue;
      const checkInMs = businessDayStart(order.createdAt).getTime();
      stays.push({
        productId: item.menuItemId,
        name: item.name,
        checkInMs,
        checkOutMs: checkInMs + nights * DAY_MS,
        unitPrice: item.price,
        unitCost: itemCost(item),
        roomNumber: order.roomNumber,
      });
    }
  }
  return stays;
}

export function getRoomInsights(data: WorkspaceData, window: TimeWindow, now: Date = new Date()): RoomInsights {
  const rooms = data.rooms ?? [];
  const stays = extractStays(data);
  const todayMs = businessDayStart(now).getTime();
  const windowDays = Math.max(1, Math.round((window.endMs - window.startMs) / DAY_MS));

  const perRoom = new Map<string, RoomPerformance>();
  for (const room of rooms) {
    perRoom.set(room.id, {
      ...room, nightsSold: 0, stayRevenue: 0, stayCost: 0, stayUncosted: 0, occupancy: 0, adr: 0, revPar: 0,
      occupiedTonight: 0, availableTonight: room.units,
    });
  }
  const findRoom = (stay: StayStayNight) => {
    const direct = perRoom.get(stay.productId);
    if (direct) return direct;
    const lower = stay.name.trim().toLowerCase();
    for (const room of perRoom.values()) if (room.name.trim().toLowerCase() === lower) return room;
    return undefined;
  };

  for (const stay of stays) {
    const room = findRoom(stay);
    if (!room) continue;
    const totalNights = Math.round((stay.checkOutMs - stay.checkInMs) / DAY_MS);
    if (!totalNights) continue;
    if (stay.checkInMs <= todayMs && todayMs < stay.checkOutMs) room.occupiedTonight += 1;
    const overlapStart = Math.max(stay.checkInMs, window.startMs);
    const overlapEnd = Math.min(stay.checkOutMs, window.endMs);
    const overlap = Math.max(0, Math.round((overlapEnd - overlapStart) / DAY_MS));
    if (overlap > 0) {
      room.nightsSold += overlap;
      room.stayRevenue += stay.unitPrice * overlap;
      if (stay.unitCost === undefined) room.stayUncosted += stay.unitPrice * overlap;
      else room.stayCost += stay.unitCost * overlap;
    }
  }

  const list = Array.from(perRoom.values()).map((room) => {
    const capacity = room.units * windowDays;
    const availableTonight = Math.max(0, room.units - room.occupiedTonight);
    return {
      ...room,
      availableTonight,
      occupancy: capacity > 0 ? (room.nightsSold / capacity) * 100 : 0,
      adr: room.nightsSold > 0 ? room.stayRevenue / room.nightsSold : 0,
      revPar: capacity > 0 ? room.stayRevenue / capacity : 0,
    };
  });

  const totalUnits = list.reduce((sum, room) => sum + room.units, 0);
  const nightsSold = list.reduce((sum, room) => sum + room.nightsSold, 0);
  const revenue = list.reduce((sum, room) => sum + room.stayRevenue, 0);
  const cost = list.reduce((sum, room) => sum + room.stayCost, 0);
  const uncosted = list.reduce((sum, room) => sum + room.stayUncosted, 0);
  const occupiedTonight = list.reduce((sum, room) => sum + room.occupiedTonight, 0);
  const capacity = totalUnits * windowDays;
  return {
    rooms: list,
    totalUnits,
    occupiedTonight,
    availableTonight: Math.max(0, totalUnits - occupiedTonight),
    occupancyTonight: totalUnits > 0 ? (occupiedTonight / totalUnits) * 100 : 0,
    occupancy: capacity > 0 ? (nightsSold / capacity) * 100 : 0,
    nightsSold,
    ...withProfit({ revenue, cost, uncosted }),
    adr: nightsSold > 0 ? revenue / nightsSold : 0,
    revPar: capacity > 0 ? revenue / capacity : 0,
    windowDays,
  };
}

export type RestockSuggestion = {
  item: InventoryItem;
  suggestedQty: number;
  estimatedCost: number;
  reason: "out" | "low";
};

export type InventoryInsights = {
  items: InventoryItem[];
  stockValue: number;
  lowStock: InventoryItem[];
  outOfStock: InventoryItem[];
  healthy: InventoryItem[];
  categories: string[];
  suggestions: RestockSuggestion[];
};

export function getInventoryInsights(data: WorkspaceData): InventoryInsights {
  const items = data.inventory ?? [];
  const outOfStock = items.filter((item) => item.quantity <= 0);
  const lowStock = items.filter((item) => item.quantity > 0 && item.quantity <= item.reorderLevel);
  const healthy = items.filter((item) => item.quantity > item.reorderLevel);
  const suggestions: RestockSuggestion[] = [...outOfStock.map((item) => ({ item, reason: "out" as const })), ...lowStock.map((item) => ({ item, reason: "low" as const }))]
    .map(({ item, reason }) => {
      const suggestedQty = Math.max(item.reorderLevel * 2 - item.quantity, item.reorderLevel);
      return { item, reason, suggestedQty, estimatedCost: suggestedQty * item.unitCost };
    })
    .sort((a, b) => (a.reason === b.reason ? b.estimatedCost - a.estimatedCost : a.reason === "out" ? -1 : 1));
  return {
    items,
    stockValue: items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0),
    lowStock,
    outOfStock,
    healthy,
    categories: Array.from(new Set(items.map((item) => item.category))),
    suggestions,
  };
}

// ---------------------------------------------------------------------------
// Bookings, patterns and monthly trend
// ---------------------------------------------------------------------------

export function getUpcomingBookings(data: WorkspaceData, limit = 6, now: Date = new Date()) {
  const todayKey = businessDateKey(now);
  return data.bookings
    .filter((booking) => booking.status !== "cancelled" && booking.requestedDate >= todayKey)
    .sort((a, b) => `${a.requestedDate} ${a.requestedTime}`.localeCompare(`${b.requestedDate} ${b.requestedTime}`))
    .slice(0, limit);
}

export type PatternPoint = { label: string; orders: number; revenue: number };

export function getHourlyPattern(data: WorkspaceData, window: TimeWindow): PatternPoint[] {
  const points = Array.from({ length: 24 }, (_, hour) => ({ label: `${String(hour).padStart(2, "0")}:00`, orders: 0, revenue: 0 }));
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled" || !inWindow(order.createdAt, window)) continue;
    const point = points[businessHour(order.createdAt)];
    if (!point) continue;
    point.orders += 1;
    point.revenue += order.total;
  }
  return points;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function getWeekdayPattern(data: WorkspaceData, window: TimeWindow): PatternPoint[] {
  const points = WEEKDAYS.map((label) => ({ label, orders: 0, revenue: 0 }));
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled" || !inWindow(order.createdAt, window)) continue;
    const point = points[businessWeekday(order.createdAt)];
    if (!point) continue;
    point.orders += 1;
    point.revenue += order.total;
  }
  return points;
}

export type MonthlyPoint = {
  key: string;
  label: string;
  revenue: number;
  cost: number;
  uncosted: number;
  profit: number;
  orders: number;
};

export function getMonthlyTrend(data: WorkspaceData, months = 6, now: Date = new Date()): MonthlyPoint[] {
  const span = Math.max(1, Math.floor(months));
  const [year, month] = businessDayKey(now).split("-").map(Number);
  const list: MonthlyPoint[] = [];
  const lookup = new Map<string, MonthlyPoint>();
  for (let index = span - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("en-PH", { month: "short", year: "2-digit", timeZone: "UTC" }).format(date);
    const point: MonthlyPoint = { key, label, revenue: 0, cost: 0, uncosted: 0, profit: 0, orders: 0 };
    list.push(point);
    lookup.set(key, point);
  }
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled") continue;
    const key = businessDayKey(order.createdAt).slice(0, 7);
    const point = lookup.get(key);
    if (!point) continue;
    const transaction = toTransaction(order);
    point.revenue += transaction.total;
    point.cost += transaction.cost;
    point.uncosted += transaction.uncosted;
    point.orders += 1;
  }
  return list.map(withProfit);
}

// ---------------------------------------------------------------------------
// Export helpers (CSV and Excel-compatible SpreadsheetML workbooks)
// ---------------------------------------------------------------------------

export type ExportCell = string | number | null | undefined;
export type ExportSheet = { name: string; rows: ExportCell[][] };

export function toCsv(rows: ExportCell[][]): string {
  return rows
    .map((row) => row.map((cell) => `"${cell === null || cell === undefined ? "" : String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}

/** Every workspace event as one flat CSV (scans, orders, bookings, feedback). */
export function buildEventsCsv(data: WorkspaceData): string {
  const rows: ExportCell[][] = [["Date", "Type", "Reference", "Detail"]];
  for (const scan of data.scans) rows.push([scan.createdAt, "scan", scan.tagKey || "home", scan.source === "nfc" ? "NFC tap" : "QR scan"]);
  for (const order of data.orders) rows.push([order.createdAt, "order", order.reference, `${order.customerName} · ${formatPeso(order.total)} · ${order.paymentStatus}`]);
  for (const booking of data.bookings) rows.push([booking.createdAt, "booking", booking.id, `${booking.guestName} · ${booking.service}`]);
  for (const item of data.feedback) rows.push([item.createdAt, "feedback", item.id, `${item.name} · ${item.rating} stars`]);
  return toCsv(rows);
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** Multi-sheet Excel 2003 XML workbook; opens in Excel, LibreOffice and Google Sheets without extra dependencies. */
export function buildExcelWorkbook(sheets: ExportSheet[]): string {
  const worksheets = sheets.map((sheet) => {
    const rows = sheet.rows.map((row) => `<Row>${row.map((cell) => {
      const numeric = typeof cell === "number" && Number.isFinite(cell);
      const value = cell === null || cell === undefined ? "" : String(cell);
      return `<Cell><Data ss:Type="${numeric ? "Number" : "String"}">${escapeXml(value)}</Data></Cell>`;
    }).join("")}</Row>`).join("");
    return `<Worksheet ss:Name="${escapeXml(sheet.name.slice(0, 31))}"><Table>${rows}</Table></Worksheet>`;
  }).join("");
  return `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${worksheets}</Workbook>`;
}

export function buildWorkbookSheets(data: WorkspaceData, window: AnalyticsWindow, now: Date = new Date()): ExportSheet[] {
  const summary = compareSummary(data, window);
  const ledger = buildLedger(data).filter((transaction) => inWindow(transaction.createdAt, window));
  const summaryRows: ExportCell[][] = [
    [`${data.business?.name ?? "Owner workspace"} report`],
    ["Window", `${window.startKey} to ${window.endKey} (${window.days} days)`],
    ["Generated", new Date().toISOString()],
    ["Sample data", isSampleWorkspace(data) ? "Yes — all transactions are sample data" : "No"],
    [],
    ["Metric", "Current", "Previous", "Change %"],
    ["Revenue", summary.current.revenue, summary.previous.revenue, summary.delta.revenue ?? ""],
    ["Cost", summary.current.cost, summary.previous.cost, percentChange(summary.current.cost, summary.previous.cost) ?? ""],
    ["Revenue without a cost entered", summary.current.uncosted, summary.previous.uncosted, ""],
    ["Gross profit", summary.current.profit, summary.previous.profit, summary.delta.profit ?? ""],
    ["Margin %", summary.current.margin, summary.previous.margin, ""],
    ["Collected", summary.current.collected, summary.previous.collected, summary.delta.collected ?? ""],
    ["Outstanding", summary.current.outstanding, summary.previous.outstanding, ""],
    ["Refunds", summary.current.refunds, summary.previous.refunds, ""],
    ["Orders", summary.current.orderCount, summary.previous.orderCount, summary.delta.orders ?? ""],
    ["Cancelled orders", summary.current.cancelledOrders, summary.previous.cancelledOrders, ""],
    ["Cancellation rate %", summary.current.cancellationRate, summary.previous.cancellationRate, ""],
    ["Average order", summary.current.averageOrder, summary.previous.averageOrder, summary.delta.averageOrder ?? ""],
    ["Unique guests", summary.current.uniqueGuests, summary.previous.uniqueGuests, summary.delta.guests ?? ""],
    ["Repeat guests", summary.current.returningGuests, summary.previous.returningGuests, ""],
    ["Repeat rate %", summary.current.repeatRate, summary.previous.repeatRate, ""],
    ["Bookings", summary.current.bookingCount, summary.previous.bookingCount, summary.delta.bookings ?? ""],
    ["Guest places booked", summary.current.bookingGuests, summary.previous.bookingGuests, ""],
    ["Recorded scans", summary.current.scanCount, summary.previous.scanCount, summary.delta.scans ?? ""],
    ["Feedback", summary.current.feedbackCount, summary.previous.feedbackCount, ""],
    ["Average rating", summary.current.averageRating, summary.previous.averageRating, ""],
  ];

  const dailyRows: ExportCell[][] = [["Date", "Revenue", "Cost", "Profit", "Orders", "Room nights"]];
  for (const point of buildRevenueSeries(data, window.days, now)) {
    dailyRows.push([point.key, point.revenue, point.cost, point.profit, point.orders, point.roomNights]);
  }

  const transactionRows: ExportCell[][] = [[
    "Reference", "Created", "Guest", "Phone", "Category", "Items", "Total", "Cost", "Profit",
    "Payment method", "Payment status", "Order status", "Channel", "Room", "Refunded amount",
  ]];
  for (const transaction of ledger) {
    transactionRows.push([
      transaction.reference, transaction.createdAt, transaction.customerName, transaction.customerPhone, transaction.category,
      transaction.items.map((item) => `${item.quantity} × ${item.name}`).join("; "),
      transaction.total, transaction.cost, transaction.profit, transaction.paymentMethod, transaction.paymentStatus,
      transaction.orderStatus, transaction.channel, transaction.roomNumber ?? "", transaction.refundedAmount ?? "",
    ]);
  }

  const productRows: ExportCell[][] = [["Item", "Category", "Qty", "Orders", "Revenue", "Cost", "Profit", "Margin %"]];
  for (const product of getProductPerformance(data, window)) {
    productRows.push([product.name, product.category, product.quantity, product.orders, product.revenue, product.cost, product.profit, Math.round(product.margin * 10) / 10]);
  }

  const guestRows: ExportCell[][] = [["Guest", "Phone", "Orders", "Spend", "Average order", "First order", "Last order", "Returning"]];
  for (const guest of getGuestInsights(data, window).directory) {
    guestRows.push([guest.name, guest.phone, guest.orders, guest.spend, guest.averageOrder, guest.firstOrderAt, guest.lastOrderAt, guest.returning ? "yes" : "no"]);
  }

  const bookingRows: ExportCell[][] = [["Created", "Guest", "Phone", "Service", "Date", "Time", "Guests", "Status", "Notes"]];
  for (const booking of data.bookings) {
    if (!inWindow(booking.createdAt, window)) continue;
    bookingRows.push([booking.createdAt, booking.guestName, booking.phone, booking.service, booking.requestedDate, booking.requestedTime, booking.guests, booking.status, booking.notes]);
  }

  const roomInsights = getRoomInsights(data, window, now);
  const roomRows: ExportCell[][] = [["Room type", "Units", "Nightly rate", "Nightly cost", "Nights sold", "Occupancy %", "ADR", "RevPAR", "Revenue", "Occupied tonight"]];
  for (const room of roomInsights.rooms) {
    roomRows.push([room.name, room.units, room.nightlyRate, room.nightlyCost, room.nightsSold, Math.round(room.occupancy * 10) / 10, Math.round(room.adr), Math.round(room.revPar), room.stayRevenue, room.occupiedTonight]);
  }

  const inventoryRows: ExportCell[][] = [["Item", "Category", "Unit", "Quantity", "Reorder level", "Unit cost", "Stock value", "Status"]];
  for (const item of getInventoryInsights(data).items) {
    inventoryRows.push([item.name, item.category, item.unit, item.quantity, item.reorderLevel, item.unitCost, item.quantity * item.unitCost, item.quantity <= 0 ? "out" : item.quantity <= item.reorderLevel ? "low" : "healthy"]);
  }

  return [
    { name: "Summary", rows: summaryRows },
    { name: "Daily sales", rows: dailyRows },
    { name: "Transactions", rows: transactionRows },
    { name: "Products", rows: productRows },
    { name: "Guests", rows: guestRows },
    { name: "Bookings", rows: bookingRows },
    { name: "Rooms", rows: roomRows },
    { name: "Inventory", rows: inventoryRows },
  ];
}

/** Orders created in the current window, newest first, with derived cost/profit. */
export function getWindowTransactions(data: WorkspaceData, window: TimeWindow): LedgerTransaction[] {
  return buildLedger(data).filter((transaction) => inWindow(transaction.createdAt, window));
}

/** Nothing at all when there is no earlier period to compare with. */
export function formatDelta(delta: number | null): string | undefined {
  if (delta === null || !Number.isFinite(delta)) return undefined;
  if (Math.abs(delta) < 0.05) return "No change";
  const rounded = Math.abs(delta) >= 100 ? Math.round(delta) : Math.round(delta * 10) / 10;
  return `${delta > 0 ? "+" : "−"}${Math.abs(rounded)}%`;
}
