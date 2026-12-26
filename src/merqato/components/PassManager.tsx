import { useCallback, useEffect, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Copy, KeyRound, LogOut, Plus, ShieldCheck, WalletCards } from "lucide-react";
import { toast } from "sonner";
import * as live from "../live";
import type { GuestPass } from "../types";
import { useWorkspace } from "../WorkspaceContext";
import { copyText, formatPeso, guestUrl, relativeTime } from "../utils";
import { EmptyState, SectionTitle } from "./DashboardManagers";

/** Room-based guest accounts. Each pass is one stay with its own tab and one settlement. */
export default function PassManager() {
  const { data, mode } = useWorkspace();
  const business = data.business!;
  const demo = mode === "demo";
  const [passes, setPasses] = useState<GuestPass[]>([]);
  const [loading, setLoading] = useState(!demo);
  const [guestName, setGuestName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [passCode, setPassCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [settling, setSettling] = useState<string | null>(null);
  const [reference, setReference] = useState("");

  const reload = useCallback(async () => {
    if (demo) return;
    setLoading(true);
    try { setPasses(await live.getGuestPasses(business.id)); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to load guest passes."); }
    finally { setLoading(false); }
  }, [business.id, demo]);

  useEffect(() => { void reload(); }, [reload]);

  if (demo) {
    return <div className="mq-manager"><SectionTitle description="Room-based guest passes work in your live workspace." />
      <EmptyState icon={<KeyRound />} title="Issue passes in your live workspace"
        copy="Give each guest a room pass so they get their own portal and tab, and so the same payment can never be counted twice." />
    </div>;
  }

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!guestName.trim() || !roomName.trim()) {
      toast.error("Enter the guest's name and room.");
      return;
    }
    setBusy(true);
    try {
      const created = await live.createGuestPass(business.id, {
        guestName: guestName.trim(),
        roomLabel: roomName.trim(),
        passCode: passCode.trim() || undefined,
      });
      setPasses((current) => [created, ...current]);
      setGuestName("");
      setRoomName("");
      setPassCode("");
      toast.success(`Pass ${created.passCode} issued for ${created.guestName}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to issue the pass.");
    } finally { setBusy(false); }
  };

  const settle = async (pass: GuestPass) => {
    if (!reference.trim()) { toast.error("Enter the payment reference first."); return; }
    setBusy(true);
    try {
      const updated = await live.settleGuestPass(business.id, pass.id, reference.trim());
      setPasses((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSettling(null);
      setReference("");
      toast.success(`${pass.guestName}'s tab is settled. They cannot be asked to pay twice.`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to settle this tab.");
    } finally { setBusy(false); }
  };

  const checkout = async (pass: GuestPass) => {
    setBusy(true);
    try {
      const updated = await live.checkoutGuestPass(business.id, pass.id);
      setPasses((current) => current.map((item) => item.id === updated.id ? updated : item));
      toast.success(`${pass.guestName} has been checked out.`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to check out this guest.");
    } finally { setBusy(false); }
  };

  const active = passes.filter((pass) => pass.status === "active");
  const outstanding = active.reduce((sum, pass) => sum + pass.outstanding, 0);

  return (
    <div className="mq-manager mq-passes">
      <SectionTitle description="One pass per room and guest. Guests open their own portal with the code or the room QR code, see only their own orders, and settle their tab once." />

      <div className="mq-agent-status is-ok">
        <span className="mq-agent-light" aria-hidden="true" />
        <div>
          <b>{active.length} active {active.length === 1 ? "guest" : "guests"} · {formatPeso(outstanding)} outstanding</b>
          <p>Every charge placed through a pass belongs to that guest. Settlement checks the payment reference so nobody pays twice.</p>
        </div>
        <span className="mq-agent-status__badge"><ShieldCheck /> Reference-checked</span>
      </div>

      <div className="mq-agent-grid">
        <section className="mq-panel mq-agent-setup">
          <div className="mq-agent-panel-head">
            <span><KeyRound /></span>
            <div><h3>Issue a room pass</h3><p>Give the guest the code, or print the QR on their room card.</p></div>
          </div>
          <form className="mq-agent-form" onSubmit={(event) => void create(event)}>
            <label>Guest name
              <input required value={guestName} onChange={(event) => setGuestName(event.target.value)} placeholder="Full name" />
            </label>
            <label>Room or unit
              <input required list="mq-room-options" value={roomName} onChange={(event) => setRoomName(event.target.value)} placeholder="Ocean Suite · Room 2" />
              <datalist id="mq-room-options">
                {(data.rooms || []).map((room) => <option key={room.id} value={room.name} />)}
              </datalist>
            </label>
            <label>Pass code <small>(optional — we make one if you leave it blank)</small>
              <input value={passCode} onChange={(event) => setPassCode(event.target.value.toUpperCase())} placeholder="e.g. COCO-7F2K" maxLength={24} />
            </label>
            <button type="submit" className="mq-primary-button" disabled={busy}><Plus /> Issue guest pass</button>
          </form>
        </section>

        <section className="mq-panel">
          <div className="mq-agent-panel-head">
            <span><WalletCards /></span>
            <div><h3>How it works</h3><p>Simple for the guest, safe for reception.</p></div>
          </div>
          <ul className="mq-agent-checklist__list">
            <li className="is-done"><CheckCircle2 /><div><b>Guest opens their room link or types the code</b><small>They get their own portal with their name, room and tab.</small></div></li>
            <li className="is-done"><CheckCircle2 /><div><b>Orders and requests attach to their pass</b><small>Staff see which room every order belongs to.</small></div></li>
            <li className="is-done"><CheckCircle2 /><div><b>Settle once with the payment reference</b><small>The same reference cannot settle two tabs, and a settled tab cannot be paid again.</small></div></li>
          </ul>
        </section>
      </div>

      <section className="mq-panel">
        <div className="mq-agent-panel-head">
          <span><KeyRound /></span>
          <div><h3>Guest passes</h3><p>QR codes are ready to print or send to the room.</p></div>
        </div>
        {loading && <p className="mq-agent-placeholder">Loading passes…</p>}
        {!loading && !passes.length && <EmptyState icon={<KeyRound />} title="No passes issued yet" copy="Issue the first room pass above." />}
        {passes.length > 0 && <div className="mq-pass-grid">
          {passes.map((pass) => {
            const link = `${guestUrl(business.slug)}?pass=${encodeURIComponent(pass.passCode)}`;
            return <article key={pass.id} className={`mq-pass-card ${pass.status === "checked_out" ? "is-closed" : ""}`}>
              <div className="mq-pass-card__qr"><QRCodeSVG value={link} size={112} level="M" fgColor="#102a2e" bgColor="#ffffff" /></div>
              <div className="mq-pass-card__info">
                <div className="mq-pass-card__top">
                  <span className={pass.status === "active" ? "mq-published" : "mq-draft"}>{pass.status === "active" ? "Active" : "Checked out"}</span>
                  <b>{pass.passCode}</b>
                </div>
                <h3>{pass.guestName}</h3>
                <p>{pass.roomLabel}</p>
                <div className="mq-pass-card__tab">
                  {pass.settledAt ? <>
                    <strong><CheckCircle2 /> Settled · {formatPeso(pass.outstanding)}</strong>
                    <small>Ref {pass.settlementReference} · {relativeTime(pass.settledAt)}</small>
                  </> : <>
                    <strong>Tab: {formatPeso(pass.outstanding)}</strong>
                    <small>{pass.orderCount} {pass.orderCount === 1 ? "order" : "orders"} · not settled yet</small>
                  </>}
                </div>
                <button className="mq-text-button" onClick={() => void copyText(link).then(() => toast.success("Guest pass link copied"))}><Copy /> Copy room link</button>
                {pass.status === "active" && (
                  <div className="mq-pass-card__actions">
                    {!pass.settledAt && settling === pass.id ? (
                      <form className="mq-pass-settle" onSubmit={(event) => { event.preventDefault(); void settle(pass); }}>
                        <input required value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Payment reference" />
                        <button className="mq-primary-button" disabled={busy}>Confirm paid</button>
                        <button type="button" className="mq-text-button" onClick={() => { setSettling(null); setReference(""); }}>Cancel</button>
                      </form>
                    ) : !pass.settledAt ? (
                      <button className="mq-secondary-button" onClick={() => { setSettling(pass.id); setReference(""); }}><WalletCards /> Settle tab</button>
                    ) : null}
                    <button className="mq-secondary-button" disabled={busy || (!pass.settledAt && pass.outstanding > 0)} onClick={() => void checkout(pass)}><LogOut /> Check out</button>
                  </div>
                )}
              </div>
            </article>;
          })}
        </div>}
      </section>
      {!passes.some((pass) => pass.status === "active" && !pass.settledAt) && passes.length > 0 && <p className="mq-form-note"><ShieldCheck /> An unsettled tab cannot be checked out, so no guest slips away without settlement.</p>}
    </div>
  );
}
