import type { WorkspaceData } from "./types";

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

const dayKey = (value: string | Date) => new Date(value).toISOString().slice(0, 10);
const dateLabel = (value: Date) => new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" }).format(value);

function dateSeries(days: number) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return { date, key: dayKey(date), label: dateLabel(date) };
  });
}

function countOn(items: Array<{ createdAt: string }>, key: string) {
  return items.filter((item) => dayKey(item.createdAt) === key).length;
}

/** Demo series are deliberately labelled as sample data in the UI. Live series use actual events. */
export function buildActivitySeries(data: WorkspaceData, days: number, demo: boolean): ActivityPoint[] {
  const dates = dateSeries(days);
  if (!demo) {
    return dates.map(({ key, label }) => ({
      label,
      scans: countOn(data.scans, key),
      orders: countOn(data.orders, key),
      bookings: countOn(data.bookings, key),
      feedback: countOn(data.feedback, key),
    }));
  }
  const wave = (index: number, offset: number) => 0.78 + Math.sin(index * 0.73 + offset) * 0.18 + Math.cos(index * 0.29 + offset) * 0.1;
  return dates.map(({ label }, index) => ({
    label,
    scans: Math.max(0, Math.round((data.metrics.scans / 30) * wave(index, 0.4))),
    orders: Math.max(0, Math.round((data.metrics.orders / 30) * wave(index, 1.8))),
    bookings: Math.max(0, Math.round((data.metrics.bookings / 30) * wave(index, 3.1))),
    feedback: Math.max(0, Math.round((data.metrics.reviews / 30) * wave(index, 4.4))),
  }));
}

export function getReportMetrics(data: WorkspaceData) {
  const orderValue = data.orders.reduce((sum, order) => sum + order.total, 0);
  const paidValue = data.orders.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.total, 0);
  return {
    scans: data.metrics.scans,
    orders: data.metrics.orders,
    bookings: data.metrics.bookings,
    feedback: data.metrics.reviews,
    orderValue,
    paidValue,
    pendingPayments: data.orders.filter((order) => order.paymentStatus !== "paid").length,
    scanToOrder: data.metrics.scans ? (data.metrics.orders / data.metrics.scans) * 100 : 0,
  };
}

export function getChannelMix(data: WorkspaceData, demo: boolean): MixItem[] {
  if (demo) {
    const qr = Math.round(data.metrics.scans * 0.78);
    return [
      { label: "QR scans", value: qr, color: "#6c5ce7" },
      { label: "NFC taps", value: Math.max(0, data.metrics.scans - qr), color: "#20b8a6" },
    ];
  }
  return [
    { label: "QR scans", value: data.scans.filter((scan) => scan.source === "qr").length, color: "#6c5ce7" },
    { label: "NFC taps", value: data.scans.filter((scan) => scan.source === "nfc").length, color: "#20b8a6" },
  ];
}

const revenueColors = ["#6c5ce7", "#3b82f6", "#20b8a6", "#f4b942", "#e66b6b", "#287c78", "#8a5a3c", "#d6a83e"];

/** Revenue grouped by menu category (orders joined to the catalogue).
 * Order lines whose item is no longer on the menu fall under "Other". */
export function getRevenueMix(data: WorkspaceData): MixItem[] {
  const categoryByItem = new Map(data.menu.map((item) => [item.id, item.category]));
  const totals = new Map<string, number>();
  for (const order of data.orders) {
    for (const item of order.items) {
      const category = categoryByItem.get(item.menuItemId) || "Other";
      totals.set(category, (totals.get(category) || 0) + item.price * item.quantity);
    }
  }
  return [...totals.entries()]
    .map(([label, value], index) => ({ label, value, color: revenueColors[index % revenueColors.length] }))
    .sort((a, b) => b.value - a.value);
}

export function getOrderStatusMix(data: WorkspaceData): MixItem[] {
  const statuses = [
    { key: "pending", label: "Pending", color: "#f4b942" },
    { key: "confirmed", label: "Confirmed", color: "#6c5ce7" },
    { key: "preparing", label: "Preparing", color: "#3b82f6" },
    { key: "ready", label: "Ready", color: "#20b8a6" },
    { key: "completed", label: "Completed", color: "#22a06b" },
    { key: "cancelled", label: "Cancelled", color: "#e66b6b" },
  ] as const;
  return statuses.map((status) => ({ label: status.label, value: data.orders.filter((order) => order.orderStatus === status.key).length, color: status.color }));
}
