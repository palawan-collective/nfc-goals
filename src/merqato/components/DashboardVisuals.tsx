import { useId, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import { profitUnknown, sumSales, weeklySales, type ActivityPoint, type MixItem, type RevenuePoint } from "../dashboardData";
import { businessKeyLabel } from "../businessTime";
import { compactPeso, formatNumber, formatPeso } from "../utils";

const TEAL = "#2f7d73";

/** Catmull-Rom style smoothing so KPI sparklines read as a calm trend, not jagged noise. */
function smoothPath(points: Array<[number, number]>) {
  if (!points.length) return "";
  if (points.length === 1) return `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  let d = `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = Math.max(2, p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = Math.max(2, p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

export function Sparkline({ values, color = TEAL, tone = "light", label = "Trend over the selected period" }: { values: number[]; color?: string; tone?: "light" | "dark"; label?: string }) {
  const rawId = useId();
  const id = rawId.replace(/:/g, "");
  const safe = values.length ? values : [0, 0];
  const max = Math.max(1, ...safe);
  const width = 240;
  const height = 56;
  const padX = 4;
  const points: Array<[number, number]> = safe.map((value, index) => [
    padX + (index / Math.max(1, safe.length - 1)) * (width - padX * 2),
    8 + (1 - value / max) * (height - 14),
  ]);
  const line = smoothPath(points);
  const last = points[points.length - 1];
  const area = `${line} L${last[0].toFixed(2)} ${height} L${points[0][0].toFixed(2)} ${height} Z`;
  return <div className={`mq-spark${tone === "dark" ? " mq-spark--dark" : ""}`} role="img" aria-label={label}>
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={tone === "dark" ? ".46" : ".26"} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
    <i className="mq-spark__dot" style={{ left: `${(last[0] / width) * 100}%`, top: `${(last[1] / height) * 100}%`, background: color, boxShadow: `0 0 0 3px ${tone === "dark" ? "#e8c77a3d" : `${color}2e`}` }} />
  </div>;
}

/** Daily columns; brightness follows value so the busiest days stand out. */
export function MiniBars({ values, color = TEAL, label = "Daily values" }: { values: number[]; color?: string; label?: string }) {
  const safe = values.length ? values : [0];
  const max = Math.max(1, ...safe);
  return <div className="mq-minibars" role="img" aria-label={label}>
    {safe.map((value, index) => {
      const height = value > 0 ? Math.max(10, (value / max) * 100) : 0;
      return <i key={index} style={{ height: `${height}%`, background: value > 0 ? color : "#d5ded8", opacity: value > 0 ? 0.42 + 0.58 * (value / max) : 1 }} />;
    })}
  </div>;
}

/** Compact radial gauge for a percentage KPI such as gross margin. */
export function MiniRing({ percent, color = "#d9a441", caption, valueLabel, label }: { percent: number; color?: string; caption?: string; valueLabel?: string; label?: string }) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  return <div className="mq-miniring">
    <svg viewBox="0 0 56 56" role="img" aria-label={label || `${clamped.toFixed(1)}%`}>
      <circle cx="28" cy="28" r={radius} fill="none" stroke="#ece6d8" strokeWidth="6" />
      <circle cx="28" cy="28" r={radius} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(clamped / 100) * circumference} ${circumference}`} transform="rotate(-90 28 28)" />
    </svg>
    <span><b>{valueLabel ?? `${clamped.toFixed(1)}%`}</b>{caption && <small>{caption}</small>}</span>
  </div>;
}

export type MetricSegment = { label: string; value: number; color: string };

/** Proportional bar for money that is split between two or three states. */
export function MiniStack({ segments, label = "Breakdown" }: { segments: MetricSegment[]; label?: string }) {
  const total = segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);
  return <div className="mq-ministack">
    <div className="mq-ministack__bar" role="img" aria-label={label}>
      {total > 0
        ? segments.filter((segment) => segment.value > 0).map((segment) => <span key={segment.label} style={{ width: `${(Math.max(0, segment.value) / total) * 100}%`, background: segment.color }} />)
        : <span className="is-empty" />}
    </div>
    <div className="mq-ministack__legend">{segments.map((segment) => <span key={segment.label}><i style={{ background: segment.color }} />{segment.label}</span>)}</div>
  </div>;
}

export type MetricVisual =
  | { kind: "area"; values: number[]; color?: string; label?: string }
  | { kind: "bars"; values: number[]; color?: string; label?: string }
  | { kind: "stack"; segments: MetricSegment[]; label?: string }
  | { kind: "ring"; percent: number; color?: string; caption?: string; valueLabel?: string; label?: string };

function MetricVisualView({ visual, fallbackColor, dark }: { visual: MetricVisual; fallbackColor?: string; dark: boolean }) {
  if (visual.kind === "area") return <Sparkline values={visual.values} color={visual.color ?? fallbackColor} tone={dark ? "dark" : "light"} label={visual.label} />;
  if (visual.kind === "bars") return <MiniBars values={visual.values} color={visual.color ?? fallbackColor} label={visual.label} />;
  if (visual.kind === "stack") return <MiniStack segments={visual.segments} label={visual.label} />;
  return <MiniRing percent={visual.percent} color={visual.color ?? fallbackColor} caption={visual.caption} valueLabel={visual.valueLabel} label={visual.label} />;
}

export function MetricCard({ label, value, icon: Icon, tone = "violet", delta, footer, trend, color, deltaTone, kicker, visual, featured = false, note }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "violet" | "teal" | "amber" | "blue";
  delta?: string;
  footer?: string;
  trend?: number[];
  color?: string;
  deltaTone?: "up" | "down" | "flat";
  kicker?: string;
  visual?: MetricVisual;
  featured?: boolean;
  note?: string;
}) {
  const resolvedVisual = visual ?? (trend ? { kind: "area" as const, values: trend, color } : undefined);
  const footerParts = footer ? footer.split(" · ").filter(Boolean) : [];
  return <article className={`mq-modern-metric mq-modern-metric--${tone}${featured ? " mq-modern-metric--featured" : ""}`}>
    {featured && <svg className="mq-modern-metric__frond" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M188 12C134 24 86 54 52 96 38 114 27 137 23 164c23-4 46-15 64-29 42-34 77-74 101-123Z" fill="currentColor" />
      <path d="M180 20C138 66 100 108 66 152M124 52c-2 14 0 28 6 42M96 78c-2 12 1 24 8 36M150 40c-2 15 1 30 8 44" fill="none" stroke="#071f1c" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" />
    </svg>}
    <div className="mq-modern-metric__top">
      <span className="mq-modern-metric__icon"><Icon /></span>
      <span className="mq-modern-metric__heading">
        <span className="mq-modern-metric__label">{label}</span>
        {kicker && <small className="mq-modern-metric__kicker">{kicker}</small>}
      </span>
      {delta && <span className={`mq-modern-metric__delta${deltaTone ? ` is-${deltaTone}` : ""}`} title={note || "Change versus the previous period"}>
        {deltaTone === "up" ? <TrendingUp aria-hidden="true" /> : deltaTone === "down" ? <TrendingDown aria-hidden="true" /> : null}
        {delta}
      </span>}
    </div>
    <div className="mq-modern-metric__value"><strong>{value}</strong></div>
    {footerParts.length > 0 && <p className="mq-modern-metric__footer">{footerParts.map((part, index) => <span key={index}>{part}</span>)}</p>}
    {resolvedVisual && <div className="mq-modern-metric__visual"><MetricVisualView visual={resolvedVisual} fallbackColor={color} dark={featured} /></div>}
  </article>;
}

/** Steps of 1, 2 or 5, so a scale reads 0, 5k, 10k and never a fraction of the best day. */
function roundScale(highest: number) {
  const rough = Math.max(1, highest / 4);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * [1, 2, 5, 10].find((size) => size * power >= rough)!;
  return Array.from({ length: Math.max(1, Math.ceil(highest / step)) + 1 }, (_, index) => index * step);
}

/** About five dates under a chart, always with the latest one. */
const hasLabel = (index: number, count: number) => count <= 7 || (count - 1 - index) % Math.ceil(count / 5) === 0;

/** A scale with a line for each step, and the chart on top of it. Laid out in percentages, so it fits any screen and its text keeps its size. */
function Plot({ scale, format, children, ...area }: { scale: number[]; format: (value: number) => string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const height = (value: number) => ({ bottom: `${(value / scale[scale.length - 1]) * 100}%` });
  return <div className="mq-plot">
    <div className="mq-plot__scale" aria-hidden="true">{scale.map((value) => <span key={value} style={height(value)}>{format(value)}</span>)}</div>
    <div className="mq-plot__area" {...area}>{scale.map((value) => <hr key={value} style={height(value)} />)}{children}</div>
  </div>;
}

export function ActivityChart({ series }: { series: ActivityPoint[] }) {
  const scale = roundScale(Math.max(0, ...series.flatMap((point) => [point.scans, point.orders])));
  const x = (index: number) => ((index + 0.5) / series.length) * 100;
  const line = (key: "scans" | "orders") => series.map((point, index) => `${x(index).toFixed(2)} ${(100 - (point[key] / scale[scale.length - 1]) * 100).toFixed(2)}`).join(" L");
  return <div>
    <div className="mq-chart-legend"><span><i className="is-scans" />Scans</span><span><i className="is-orders" />Orders</span></div>
    <Plot scale={scale} format={formatNumber} role="img" aria-label="Scans and orders activity over the selected period">
      {series.length > 0 && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="is-area" d={`M${x(0).toFixed(2)} 100 L${line("scans")} L${x(series.length - 1).toFixed(2)} 100 Z`} />
        <path className="is-scans" d={`M${line("scans")}`} />
        <path className="is-orders" d={`M${line("orders")}`} />
      </svg>}
      {series.map((point, index) => <div key={index}>{hasLabel(index, series.length) && <span>{point.label}</span>}</div>)}
    </Plot>
  </div>;
}

/**
 * Sales per day, or per week for longer periods. A bar is the revenue, split into what the items cost and what was left.
 * The amounts above the bars are for the whole period, or for the bar being pointed at or tapped.
 */
export function RevenueChart({ series }: { series: RevenuePoint[] }) {
  const weekly = series.length > 31;
  const bars = weekly ? weeklySales(series) : series;
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked === null ? sumSales(series, `Last ${series.length} days`) : bars[Math.min(picked, bars.length - 1)];
  const scale = roundScale(Math.max(0, ...bars.map((bar) => bar.revenue)));
  const share = (value: number) => `${(Math.max(0, value) / scale[scale.length - 1]) * 100}%`;
  const unknown = profitUnknown(shown);

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setPicked(Math.min(bars.length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * bars.length))));
  };
  const step = (event: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move) setPicked((current) => Math.min(bars.length - 1, Math.max(0, (current ?? bars.length) + move)));
    if (event.key === "Escape") setPicked(null);
  };

  if (!series.some((day) => day.revenue > 0)) return <div className="mq-modern-empty"><BarChart3 /><p>No sales in this period</p><span>Guest orders and front-desk charges show up here.</span></div>;
  return <div className="mq-sales">
    <div className="mq-sales__amounts">
      <p><b>{shown.label}</b><small>{formatNumber(shown.orders)} {shown.orders === 1 ? "order" : "orders"}</small></p>
      <p><span>Revenue</span><b>{formatPeso(Math.round(shown.revenue))}</b></p>
      {(shown.cost > 0 || !unknown) && <p><span><i className="is-cost" />Cost of what you sold</span><b>{formatPeso(Math.round(shown.cost))}</b></p>}
      <p><span><i className="is-profit" />Gross profit</span><b>{unknown ? "—" : formatPeso(Math.round(shown.profit))}</b>{!unknown && shown.revenue > 0 && <small>{shown.margin.toFixed(0)}% margin</small>}</p>
      {shown.uncosted > 0 && <p><span><i />Sales with no cost entered</span><b>{formatPeso(Math.round(shown.uncosted))}</b></p>}
    </div>
    <Plot
      scale={scale} format={compactPeso} role="slider" tabIndex={0} aria-label={weekly ? "Sales by week" : "Sales by day"}
      aria-valuemin={1} aria-valuemax={bars.length} aria-valuenow={(picked ?? bars.length - 1) + 1} aria-valuetext={`${shown.label}: ${formatPeso(Math.round(shown.revenue))} revenue`}
      onPointerDown={point} onPointerMove={point} onPointerLeave={(event) => { if (event.pointerType === "mouse") setPicked(null); }} onKeyDown={step} onBlur={() => setPicked(null)}
    >
      {bars.map((bar, index) => <div key={bar.key} className={index === picked ? "is-picked" : ""}>
        <i style={{ height: share(bar.uncosted) }} />
        <i className="is-cost" style={{ height: share(Math.min(bar.cost, bar.revenue - bar.uncosted)) }} />
        <i className="is-profit" style={{ height: share(bar.profit) }} />
        {hasLabel(index, bars.length) && <span>{businessKeyLabel(bar.key)}</span>}
      </div>)}
    </Plot>
    <p className="mq-sales__hint">{weekly ? "One bar is one week." : "One bar is one day."} Tap a bar to see its amounts.</p>
  </div>;
}

/** Compact vertical columns for hourly, weekday or monthly comparisons. */
export function ColumnChart({ items, ariaLabel, formatValue = formatNumber, labelEvery = 1 }: {
  items: MixItem[];
  ariaLabel: string;
  formatValue?: (value: number) => string;
  labelEvery?: number;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return <div className="mq-columns" role="img" aria-label={ariaLabel}>{items.map((item, index) => <div key={item.label}>
    {item.value > 0 && items.length <= 8 && <b>{formatValue(item.value)}</b>}
    <i style={{ height: `${(item.value / max) * 100}%`, background: item.color }} />
    {index % labelEvery === 0 && <span>{item.label}</span>}
  </div>)}</div>;
}

export function DonutChart({ items, label = "Total", valueFormatter = formatNumber }: {
  items: MixItem[];
  label?: string;
  valueFormatter?: (value: number) => string;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return <div className="mq-modern-donut"><div className="mq-modern-donut__visual"><svg viewBox="0 0 140 140" role="img" aria-label={`${label} breakdown`}><circle cx="70" cy="70" r={radius} fill="none" stroke="#edf2ee" strokeWidth="15" />{total > 0 && items.map((item) => { const fraction = item.value / total; const dash = `${fraction * circumference} ${circumference}`; const currentOffset = offset; offset += fraction; return <circle key={item.label} cx="70" cy="70" r={radius} fill="none" stroke={item.color} strokeWidth="15" strokeDasharray={dash} strokeDashoffset={-currentOffset * circumference} transform="rotate(-90 70 70)" />; })}<text x="70" y="66" textAnchor="middle" className="mq-modern-donut__total">{valueFormatter(total)}</text><text x="70" y="83" textAnchor="middle" className="mq-modern-donut__caption">{label}</text></svg></div><div className="mq-modern-donut__legend">{items.map((item) => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><b>{valueFormatter(item.value)}</b><small>{total ? Math.round((item.value / total) * 100) : 0}%</small></div>)}{!items.length && <p className="mq-modern-donut__empty">Nothing recorded yet.</p>}</div></div>;
}

export function ProgressList({ items }: { items: MixItem[] }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return <div className="mq-modern-progress">{items.map((item) => <div key={item.label}><div><span><i style={{ background: item.color }} />{item.label}</span><b>{formatNumber(item.value)}</b></div><div className="mq-modern-progress__track"><span style={{ width: `${(item.value / max) * 100}%`, background: item.color }} /></div></div>)}</div>;
}

export type DataTableColumn<T> = {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
};

export function DataTable<T>({ columns, rows, getRowKey, empty }: {
  columns: Array<DataTableColumn<T>>;
  rows: T[];
  getRowKey: (row: T) => string;
  empty: ReactNode;
}) {
  return <div className="mq-modern-table-wrap"><table className="mq-modern-table"><thead><tr>{columns.map((column) => <th key={column.key} className={column.className}>{column.header}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={getRowKey(row)}>{columns.map((column) => <td key={column.key} className={column.className}>{column.render(row)}</td>)}</tr>)}</tbody></table>{!rows.length && <div className="mq-modern-table__empty">{empty}</div>}</div>;
}
