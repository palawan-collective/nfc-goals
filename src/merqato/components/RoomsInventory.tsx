import { useState } from "react";
import { BedDouble, Minus, Package, Plus } from "lucide-react";
import { useWorkspace } from "../WorkspaceContext";
import { demoRooms, demoStockItems } from "../demo";
import { formatPeso } from "../utils";
import { EmptyState, SectionTitle } from "./DashboardManagers";

/**
 * Rooms & stock panels for the new-format overview (x.merqato.digital).
 * Data is demo/mock today — `rooms`/`stock` are optional on WorkspaceData
 * and the live API does not return them yet. The planned rooms/inventory
 * endpoints will feed these same components (see roadmap).
 */
export function RoomsManager() {
  const { data, mode } = useWorkspace();
  const demo = mode === "demo";
  const rooms = data.rooms ?? (demo ? demoRooms : []);
  const occupied = rooms.reduce((sum, room) => sum + room.unitsOccupied, 0);
  const total = rooms.reduce((sum, room) => sum + room.unitsTotal, 0);
  const occupancy = total ? Math.round((occupied / total) * 100) : 0;
  const rates = rooms.map((room) => room.rate).filter((rate): rate is number => typeof rate === "number");
  const adr = rates.length ? Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length) : 0;
  const revpar = adr ? Math.round(adr * (occupancy / 100)) : 0;

  return (
    <div className="mq-manager">
      <SectionTitle title="Rooms & Rates" description="Room types, tonight's occupancy and rates. Daily figures update from the same workspace records." />
      {rooms.length ? (
        <>
          <div className="mq-modern-metric-grid">
            <div className="mq-panel mq-modern-panel mq-room-stat"><BedDouble /><div><small>Occupancy tonight</small><strong>{occupancy}%</strong><span>{occupied} of {total} rooms occupied</span></div></div>
            <div className="mq-panel mq-modern-panel mq-room-stat"><div><small>ADR</small><strong>{formatPeso(adr)}</strong><span>Average daily rate</span></div></div>
            <div className="mq-panel mq-modern-panel mq-room-stat"><div><small>RevPAR</small><strong>{formatPeso(revpar)}</strong><span>Revenue per available room</span></div></div>
          </div>
          <section className="mq-panel mq-modern-panel">
            <header><div><p className="mq-eyebrow">ROOMS</p><h2>Room types</h2><p>{occupied} of {total} rooms occupied tonight.</p></div></header>
            <div className="mq-room-list">
              {rooms.map((room) => (
                <div className="mq-room-row" key={room.name}>
                  <div className="mq-room-row__main"><b>{room.name}</b><small>{room.unitsOccupied}/{room.unitsTotal} tonight{room.periodOccupancy !== undefined ? ` · ${room.periodOccupancy}% period` : ""}</small></div>
                  <div className="mq-room-bar" role="img" aria-label={`${room.name} ${room.unitsOccupied} of ${room.unitsTotal} occupied`}>
                    <span style={{ width: `${room.unitsTotal ? (room.unitsOccupied / room.unitsTotal) * 100 : 0}%` }} />
                  </div>
                  {room.rate !== undefined && <span className="mq-room-rate">{formatPeso(room.rate)}/night</span>}
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <EmptyState icon={<BedDouble />} title="Rooms are not connected yet" copy="Room types, occupancy and rates will appear here once the rooms endpoint is wired up. In demo mode, open the sample workspace to preview this panel." />
      )}
    </div>
  );
}

export function InventoryManager() {
  const { data, mode } = useWorkspace();
  const demo = mode === "demo";
  const initial = data.stock ?? (demo ? demoStockItems : []);
  const [items, setItems] = useState(initial);
  const value = items.reduce((sum, item) => sum + item.onHand * (item.unitCost || 0), 0);
  const outCount = items.filter((item) => item.onHand <= 0).length;
  const lowCount = items.filter((item) => item.onHand > 0 && item.onHand <= item.reorderAt).length;
  const adjust = (name: string, delta: number) =>
    setItems((current) => current.map((item) => (item.name === name ? { ...item, onHand: Math.max(0, item.onHand + delta) } : item)));

  return (
    <div className="mq-manager">
      <SectionTitle title="Stock Levels" description="On-hand quantities, reorder points and sample stock value." />
      {items.length ? (
        <section className="mq-panel mq-modern-panel">
          <header><div><p className="mq-eyebrow">STOCK</p><h2>Stock watch</h2><p>{formatPeso(value)} sample stock value · {outCount} out, {lowCount} low.</p></div></header>
          <div className="mq-stock-list">
            {items.map((item) => {
              const status = item.onHand <= 0 ? "Out" : item.onHand <= item.reorderAt ? "Low" : "OK";
              return (
                <div className="mq-stock-row" key={item.name}>
                  <span className={`mq-stock-pill is-${status.toLowerCase()}`}>{status}</span>
                  <div className="mq-stock-row__main"><b>{item.name}</b><small>{item.onHand} {item.unit} on hand · reorder at {item.reorderAt}</small></div>
                  <div className="mq-stock-stepper">
                    <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => adjust(item.name, -1)}><Minus /></button>
                    <span>{item.onHand}</span>
                    <button type="button" aria-label={`Increase ${item.name}`} onClick={() => adjust(item.name, 1)}><Plus /></button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mq-form-note"><Package /> {formatPeso(value)} total sample stock value across {items.length} lines.</p>
        </section>
      ) : (
        <EmptyState icon={<Package />} title="Stock is not connected yet" copy="Stock lines and reorder alerts will appear here once the inventory endpoint is wired up. In demo mode, open the sample workspace to preview this panel." />
      )}
    </div>
  );
}
