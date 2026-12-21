import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { ActivityPoint, MixItem, RevenuePoint } from "../dashboardData";
import { formatNumber } from "../utils";

const TEAL = "#2f7d73";
const GOLD = "#d9a441";

export function Sparkline({ values, color = TEAL }: { values: number[]; color?: string }) {
  const safe = values.length ? values : [0, 0];
  const max = Math.max(1, ...safe);
  const points = safe.map((value, index) => `${(index / Math.max(1, safe.length - 1)) * 120},${34 - (value / max) * 28}`).join(" ");
  return <svg className="mq-modern-sparkline" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function MetricCard({ label, value, icon: Icon, tone = "violet", delta, footer, trend, color, deltaTone }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "violet" | "teal" | "amber" | "blue";
  delta?: string;
  footer?: string;
  trend?: number[];
  color?: string;
  deltaTone?: "up" | "down" | "flat";
}) {
  return <article className={`mq-modern-metric mq-modern-metric--${tone}`}>
    <div className="mq-modern-metric__top"><span className="mq-modern-metric__icon"><Icon /></span><span className="mq-modern-metric__label">{label}</span>{delta && <span className={`mq-modern-metric__delta${deltaTone ? ` is-${deltaTone}` : ""}`}>{delta}</span>}</div>
    <div className="mq-modern-metric__value"><strong>{value}</strong>{footer && <small>{footer}</small>}</div>
    {trend && <Sparkline values={trend} color={color} />}
  </article>;
}

export function ActivityChart({ series, demo = false }: { series: ActivityPoint[]; demo?: boolean }) {
  const rawId = useId();
  const id = rawId.replace(/:/g, "");
  const width = 760;
  const height = 260;
  const left = 46;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const base = height - bottom;
  const max = Math.max(1, ...series.flatMap((point) => [point.scans, point.orders]));
  const x = (index: number) => left + (index / Math.max(1, series.length - 1)) * (width - left - right);
  const y = (value: number) => top + (1 - value / max) * (base - top);
  const line = (key: "scans" | "orders") => series.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)} ${y(point[key]).toFixed(2)}`).join(" ");
  const area = (key: "scans" | "orders") => series.length ? `${line(key)} L${x(series.length - 1)} ${base} L${x(0)} ${base} Z` : "";
  const labelIndexes = Array.from(new Set([0, Math.floor((series.length - 1) * 0.25), Math.floor((series.length - 1) * 0.5), Math.floor((series.length - 1) * 0.75), series.length - 1])).filter((index) => index >= 0);
  return <div className="mq-modern-chart">
    <div className="mq-modern-chart__legend"><span><i className="is-scans" />Scans</span><span><i className="is-orders" />Orders</span>{demo && <small>Sample activity</small>}</div>
    <svg className="mq-modern-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Scans and orders activity over the selected period">
      <defs>
        <linearGradient id={`scan-fill-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={TEAL} stopOpacity=".24" /><stop offset="100%" stopColor={TEAL} stopOpacity="0" /></linearGradient>
        <linearGradient id={`order-fill-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GOLD} stopOpacity=".2" /><stop offset="100%" stopColor={GOLD} stopOpacity="0" /></linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((step) => {
        const lineY = top + (step / 4) * (base - top);
        return <g key={step}><line x1={left} x2={width - right} y1={lineY} y2={lineY} className="mq-modern-chart__grid" /><text x={left - 9} y={lineY + 3} textAnchor="end" className="mq-modern-chart__axis">{formatNumber(Math.round(max * (1 - step / 4)))}</text></g>;
      })}
      {series.length > 0 && <><path d={area("scans")} fill={`url(#scan-fill-${id})`} /><path d={area("orders")} fill={`url(#order-fill-${id})`} /><path d={line("scans")} className="mq-modern-chart__line mq-modern-chart__line--scans" /><path d={line("orders")} className="mq-modern-chart__line mq-modern-chart__line--orders" /></>}
      {labelIndexes.map((index) => <text key={index} x={x(index)} y={height - 10} textAnchor={index === 0 ? "start" : index === series.length - 1 ? "end" : "middle"} className="mq-modern-chart__axis">{series[index]?.label}</text>)}
    </svg>
  </div>;
}

function compactPeso(value: number) {
  if (!Number.isFinite(value) || value === 0) return "₱0";
  if (Math.abs(value) >= 1_000_000) return `₱${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (Math.abs(value) >= 1_000) return `₱${Math.round(value / 1_000)}k`;
  return `₱${Math.round(value)}`;
}

/** Grouped revenue and gross-profit columns per business day. */
export function RevenueChart({ series, ariaLabel = "Daily revenue and gross profit for the selected period" }: { series: RevenuePoint[]; ariaLabel?: string }) {
  const rawId = useId();
  const id = rawId.replace(/:/g, "");
  const width = 760;
  const height = 260;
  const left = 56;
  const right = 16;
  const top = 18;
  const bottom = 38;
  const base = height - bottom;
  const plotWidth = width - left - right;
  const max = Math.max(1, ...series.flatMap((point) => [point.revenue, Math.max(0, point.profit)]));
  const step = plotWidth / Math.max(1, series.length);
  const groupWidth = Math.max(2, Math.min(26, step * 0.72));
  const barWidth = Math.max(1, groupWidth / 2 - 0.6);
  const labelCount = Math.min(5, series.length);
  const labelIndexes = new Set<number>();
  for (let index = 0; index < labelCount; index += 1) {
    labelIndexes.add(labelCount === 1 ? 0 : Math.round((index / (labelCount - 1)) * (series.length - 1)));
  }
  const hasSales = series.some((point) => point.revenue > 0);
  return <div className="mq-modern-chart mq-revenue-chart">
    <div className="mq-modern-chart__legend"><span><i className="is-scans" />Revenue</span><span><i className="is-orders" />Gross profit</span><small>Sample estimates</small></div>
    <svg className="mq-modern-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
      <defs>
        <linearGradient id={`rev-bar-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3d9186" /><stop offset="100%" stopColor="#1f5b54" /></linearGradient>
        <linearGradient id={`profit-bar-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e6b75a" /><stop offset="100%" stopColor="#c98f2c" /></linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((tick) => {
        const lineY = top + (tick / 4) * (base - top);
        return <g key={tick}><line x1={left} x2={width - right} y1={lineY} y2={lineY} className="mq-modern-chart__grid" /><text x={left - 9} y={lineY + 3} textAnchor="end" className="mq-modern-chart__axis">{compactPeso(max * (1 - tick / 4))}</text></g>;
      })}
      {series.map((point, index) => {
        const groupX = left + index * step + (step - groupWidth) / 2;
        const revenueHeight = Math.max(0, (point.revenue / max) * (base - top));
        const profitHeight = Math.max(0, (Math.max(0, point.profit) / max) * (base - top));
        return <g key={point.key}>
          {point.revenue > 0 && <rect x={groupX} y={base - revenueHeight} width={barWidth} height={revenueHeight} rx={Math.min(2, barWidth / 2)} fill={`url(#rev-bar-${id})`} />}
          {point.profit > 0 && <rect x={groupX + groupWidth / 2 + 0.6} y={base - profitHeight} width={barWidth} height={profitHeight} rx={Math.min(2, barWidth / 2)} fill={`url(#profit-bar-${id})`} />}
        </g>;
      })}
      {series.length > 0 && Array.from(labelIndexes).sort((a, b) => a - b).map((index) => {
        const center = left + index * step + step / 2;
        return <text key={index} x={center} y={height - 10} textAnchor={index === 0 ? "start" : index === series.length - 1 ? "end" : "middle"} className="mq-modern-chart__axis">{series[index]?.label}</text>;
      })}
      {!hasSales && <text x={width / 2} y={base - 18} textAnchor="middle" className="mq-modern-chart__empty">No sales recorded in this period</text>}
    </svg>
  </div>;
}

/** Compact vertical columns for hourly, weekday or monthly comparisons. */
export function ColumnChart({ items, ariaLabel, formatValue = formatNumber, labelEvery = 1, color = TEAL, height = 190 }: {
  items: MixItem[];
  ariaLabel: string;
  formatValue?: (value: number) => string;
  labelEvery?: number;
  color?: string;
  height?: number;
}) {
  const width = 760;
  const top = 14;
  const bottom = 34;
  const left = 12;
  const right = 12;
  const base = height - bottom;
  const max = Math.max(1, ...items.map((item) => item.value));
  const step = (width - left - right) / Math.max(1, items.length);
  const barWidth = Math.max(3, Math.min(38, step * 0.58));
  return <div className="mq-modern-chart mq-column-chart">
    <svg className="mq-modern-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
      <line x1={left} x2={width - right} y1={base} y2={base} className="mq-modern-chart__grid" />
      {items.map((item, index) => {
        const barHeight = item.value > 0 ? Math.max(2, (item.value / max) * (base - top)) : 0;
        const center = left + index * step + step / 2;
        return <g key={item.label}>
          {barHeight > 0 && <rect x={center - barWidth / 2} y={base - barHeight} width={barWidth} height={barHeight} rx={Math.min(4, barWidth / 2)} fill={item.color || color} />}
          {barHeight > 0 && items.length <= 8 && <text x={center} y={base - barHeight - 5} textAnchor="middle" className="mq-modern-chart__value">{formatValue(item.value)}</text>}
          {index % labelEvery === 0 && <text x={center} y={height - 10} textAnchor="middle" className="mq-modern-chart__axis">{item.label}</text>}
        </g>;
      })}
    </svg>
  </div>;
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
