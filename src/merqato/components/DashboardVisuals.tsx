import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { ActivityPoint, MixItem } from "../dashboardData";
import { formatNumber } from "../utils";

export function Sparkline({ values, color = "#6c5ce7" }: { values: number[]; color?: string }) {
  const safe = values.length ? values : [0, 0];
  const max = Math.max(1, ...safe);
  const points = safe.map((value, index) => `${(index / Math.max(1, safe.length - 1)) * 120},${34 - (value / max) * 28}`).join(" ");
  return <svg className="mq-modern-sparkline" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function MetricCard({ label, value, icon: Icon, tone = "violet", delta, footer, trend, color }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "violet" | "teal" | "amber" | "blue";
  delta?: string;
  footer?: string;
  trend?: number[];
  color?: string;
}) {
  return <article className={`mq-modern-metric mq-modern-metric--${tone}`}>
    <div className="mq-modern-metric__top"><span className="mq-modern-metric__icon"><Icon /></span><span className="mq-modern-metric__label">{label}</span>{delta && <span className="mq-modern-metric__delta">{delta}</span>}</div>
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
    <div className="mq-modern-chart__legend"><span><i className="is-violet" />Scans</span><span><i className="is-teal" />Orders</span>{demo && <small>Sample activity</small>}</div>
    <svg className="mq-modern-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Scans and orders activity over the selected period">
      <defs><linearGradient id={`scan-fill-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6c5ce7" stopOpacity=".24" /><stop offset="100%" stopColor="#6c5ce7" stopOpacity="0" /></linearGradient><linearGradient id={`order-fill-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20b8a6" stopOpacity=".16" /><stop offset="100%" stopColor="#20b8a6" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2, 3, 4].map((step) => {
        const lineY = top + (step / 4) * (base - top);
        return <g key={step}><line x1={left} x2={width - right} y1={lineY} y2={lineY} className="mq-modern-chart__grid" /><text x={left - 9} y={lineY + 3} textAnchor="end" className="mq-modern-chart__axis">{formatNumber(Math.round(max * (1 - step / 4)))}</text></g>;
      })}
      {series.length > 0 && <><path d={area("scans")} fill={`url(#scan-fill-${id})`} /><path d={area("orders")} fill={`url(#order-fill-${id})`} /><path d={line("scans")} className="mq-modern-chart__line mq-modern-chart__line--scans" /><path d={line("orders")} className="mq-modern-chart__line mq-modern-chart__line--orders" /></>}
      {labelIndexes.map((index) => <text key={index} x={x(index)} y={height - 10} textAnchor={index === 0 ? "start" : index === series.length - 1 ? "end" : "middle"} className="mq-modern-chart__axis">{series[index]?.label}</text>)}
    </svg>
  </div>;
}

export function DonutChart({ items, label = "Total" }: { items: MixItem[]; label?: string }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return <div className="mq-modern-donut"><div className="mq-modern-donut__visual"><svg viewBox="0 0 140 140" role="img" aria-label={`${label} breakdown`}><circle cx="70" cy="70" r={radius} fill="none" stroke="#edf0f7" strokeWidth="15" />{total > 0 && items.map((item) => { const fraction = item.value / total; const dash = `${fraction * circumference} ${circumference}`; const currentOffset = offset; offset += fraction; return <circle key={item.label} cx="70" cy="70" r={radius} fill="none" stroke={item.color} strokeWidth="15" strokeDasharray={dash} strokeDashoffset={-currentOffset * circumference} transform="rotate(-90 70 70)" />; })}<text x="70" y="66" textAnchor="middle" className="mq-modern-donut__total">{formatNumber(total)}</text><text x="70" y="83" textAnchor="middle" className="mq-modern-donut__caption">{label}</text></svg></div><div className="mq-modern-donut__legend">{items.map((item) => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><b>{formatNumber(item.value)}</b><small>{total ? Math.round((item.value / total) * 100) : 0}%</small></div>)}</div></div>;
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
