import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import type { WorkspaceData } from "../types";
import { formatPeso, withDemo } from "../utils";

const SOUND_KEY = "merqato-one-sound";

/** The latest things guests sent, newest first. What the team put in at the front desk is not among them. */
function listArrivals(data: WorkspaceData) {
  return [
    ...data.orders.filter((order) => order.channel !== "front-desk").slice(0, 20).map((order) => ({ id: order.id, title: `Order from ${order.customerName}`, note: `${formatPeso(order.total)} · ${order.reference}`, time: order.createdAt, page: "/dashboard/orders" })),
    ...data.bookings.slice(0, 20).map((booking) => ({ id: booking.id, title: `Request from ${booking.guestName}`, note: `${booking.service} · ${booking.requestedDate}`, time: booking.createdAt, page: "/dashboard/bookings" })),
    ...data.feedback.slice(0, 20).map((item) => ({ id: item.id, title: `Feedback from ${item.name}`, note: `${item.rating} out of 5 stars`, time: item.createdAt, page: "/dashboard/feedback" })),
  ].sort((a, b) => b.time.localeCompare(a.time));
}

let audio: AudioContext | undefined;

/** Phones and tablets play a sound only through a player that was opened by a tap, so it opens with any tap on the page and stays open. */
function openSound() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch { /* This device plays no sound. The message still shows. */ }
}

function ring() {
  openSound();
  if (!audio) return;
  for (const [index, pitch] of [880, 1175].entries()) {
    const start = audio.currentTime + index * .18;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(.2, start);
    volume.gain.exponentialRampToValueAtTime(.001, start + .6);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + .6);
  }
}

/** Shows and sounds an alert for whatever guests send while the dashboard is open, on any of its pages. */
export function useArrivals() {
  const { data, mode } = useWorkspace();
  const navigate = useNavigate();
  const arrivals = useMemo(() => listArrivals(data), [data]);
  const known = useRef({ businessId: "", ids: new Set<string>() });
  const [unseen, setUnseen] = useState(0);
  const [sound, setSound] = useState(() => localStorage.getItem(SOUND_KEY) !== "off");
  const businessId = data.business!.id;

  useEffect(() => {
    const opened = known.current.businessId !== businessId;
    const fresh = opened ? [] : arrivals.filter((item) => !known.current.ids.has(item.id));
    known.current = { businessId, ids: new Set([...(opened ? [] : known.current.ids), ...arrivals.map((item) => item.id)]) };
    if (opened) setUnseen(0);
    if (!fresh.length) return;
    setUnseen((count) => count + fresh.length);
    fresh.slice(0, 3).forEach((item) => toast(item.title, { id: item.id, description: item.note, duration: 20_000, action: { label: "Open", onClick: () => navigate(withDemo(item.page, mode === "demo")) } }));
    if (sound) ring();
  }, [arrivals, businessId, mode, navigate, sound]);

  useEffect(() => {
    window.addEventListener("click", openSound, true);
    window.addEventListener("keydown", openSound, true);
    return () => { window.removeEventListener("click", openSound, true); window.removeEventListener("keydown", openSound, true); };
  }, []);

  const toggleSound = () => {
    localStorage.setItem(SOUND_KEY, sound ? "off" : "on");
    if (!sound) ring(); // Lets them hear what they turned on.
    setSound(!sound);
  };
  return { latest: arrivals.slice(0, 5), unseen, markSeen: () => setUnseen(0), sound, toggleSound };
}
