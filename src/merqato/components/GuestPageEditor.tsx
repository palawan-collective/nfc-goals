import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BedDouble, Check, Compass, ConciergeBell, Edit3, MapPin, Plus, Star, Trash2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { bookingServices, guestInfo } from "../guestInfo";
import type { GuestInfo } from "../types";
import { withDemo } from "../utils";
import { Modal } from "./DashboardManagers";
import PhotoField from "./PhotoField";

type RowField = { key: string; label: string; long?: boolean; photo?: boolean; placeholder?: string };

/** A list to add to, change and shorten. */
function RowsEditor<T extends Record<string, string>>({ name, rows, fields, onChange }: { name: string; rows: T[]; fields: RowField[]; onChange: (rows: T[]) => void }) {
  const blank = Object.fromEntries(fields.map((field) => [field.key, ""])) as T;
  const change = (index: number, key: string, value: string) => onChange(rows.map((row, at) => at === index ? { ...row, [key]: value } : row));
  const short = fields.length > 1 && !fields.some((field) => field.long || field.photo);
  return <div className={`mq-rows${short ? " mq-rows--short" : ""}`}>
    {rows.map((row, index) => <div className="mq-rows__row" role="group" aria-label={`${name} ${index + 1}`} key={index}>
      <div>{fields.map((field) => field.photo
        ? <PhotoField key={field.key} label={field.label} value={row[field.key]} onChange={(value) => change(index, field.key, value)} />
        : <label key={field.key}>{field.label}{field.long
          ? <textarea value={row[field.key]} placeholder={field.placeholder} onChange={(event) => change(index, field.key, event.target.value)} />
          : <input value={row[field.key]} placeholder={field.placeholder} onChange={(event) => change(index, field.key, event.target.value)} />}</label>)}</div>
      <button type="button" className="mq-icon-button" aria-label={`Remove ${name.toLowerCase()} ${index + 1}`} onClick={() => onChange(rows.filter((_, at) => at !== index))}><Trash2 /></button>
    </div>)}
    <button type="button" className="mq-secondary-button" onClick={() => onChange([...rows, blank])}><Plus /> Add {name.toLowerCase()}</button>
  </div>;
}

type TextKey = { [Key in keyof GuestInfo]: GuestInfo[Key] extends string ? Key : never }[keyof GuestInfo];
type Part = { title: string; about: string; icon: LucideIcon; now: string; form: ReactNode };

const NOT_YET = "Not on your page yet";
const count = (total: number, one: string, many: string) => total ? `${total} ${total === 1 ? one : many}` : NOT_YET;

/** The texts and photos on the guest page that have no page of their own in the dashboard. */
export default function GuestPageEditor() {
  const { data, mode, updateBusiness } = useWorkspace();
  const business = data.business!;
  const info = guestInfo(business);
  const [open, setOpen] = useState("");
  const [draft, setDraft] = useState(info);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<GuestInfo>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      // A row left without its name is one the owner added and did not use.
      await updateBusiness({ guestInfo: {
        ...draft,
        experiences: draft.experiences.filter((item) => item.title.trim()),
        services: draft.services.filter((item) => item.name.trim()),
        arrival: draft.arrival.filter((item) => item.title.trim()),
        bookingCategories: draft.bookingCategories.filter((item) => item.label.trim()),
      } });
      toast.success("Your guest page is updated");
      setOpen("");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to save"); }
    finally { setBusy(false); }
  };

  const line = (key: TextKey, label: string, placeholder?: string) => <label>{label}<input value={draft[key]} placeholder={placeholder} onChange={(event) => set({ [key]: event.target.value })} /></label>;
  const lines = (key: TextKey, label: string, hint?: string) => <label>{label}<textarea value={draft[key]} onChange={(event) => set({ [key]: event.target.value })} />{hint && <small>{hint}</small>}</label>;
  const number = (key: TextKey, label: string, max?: number) => <label>{label}<input type="number" min="0" max={max} step={max ? "0.1" : "1"} value={draft[key]} onChange={(event) => set({ [key]: event.target.value })} /></label>;

  const parts: Record<string, Part> = {
    stay: {
      title: "Your stay", icon: BedDouble, about: "The heading and the notes around your rooms.",
      now: count(data.rooms.filter((room) => room.description || room.imageUrl).length, "room", "rooms"),
      form: <>
        <p className="mq-form-note">The rooms themselves, with their photos and descriptions, are in <Link to={withDemo("/dashboard/rooms", mode === "demo")}>Rooms &amp; Rates</Link>.</p>
        {line("stayTitle", "Heading above your rooms", "Our rooms")}
        {lines("stayNotes", "Notes under your rooms", "Check-in times, extra beds, house rules. Each line becomes a line on the page.")}
      </>,
    },
    experiences: {
      title: "Things to do", icon: Compass, about: "Restaurant, bar, spa, tours and activities.",
      now: count(info.experiences.length, "activity", "activities"),
      form: <>
        {line("experiencesTitle", "Heading", "Things to do")}
        <RowsEditor name="Activity" rows={draft.experiences} onChange={(experiences) => set({ experiences })} fields={[{ key: "imageUrl", label: "Photo", photo: true }, { key: "title", label: "Name", placeholder: "e.g. Sunset kayaking" }, { key: "description", label: "Description", long: true }]} />
      </>,
    },
    services: {
      title: "What guests can request", icon: ConciergeBell, about: "The choices on the booking page, with your prices.",
      now: info.services.length ? count(info.services.length, "choice", "choices") : "Standard choices",
      form: <>
        {!draft.services.length && <p className="mq-form-note">Guests now choose from: {bookingServices({ ...business, guestInfo: draft }).join(", ")}. Add your own to replace these.</p>}
        <RowsEditor name="Choice" rows={draft.services} onChange={(services) => set({ services })} fields={[{ key: "name", label: "What guests can ask for", placeholder: "e.g. Island hopping, from ₱2,500" }]} />
        {lines("bookingNote", "Note under the list", "What guests should know first, such as a minimum number of people.")}
      </>,
    },
    arrival: {
      title: "Getting here", icon: MapPin, about: "Directions and pickup, on your contact page.",
      now: info.arrivalIntro || info.arrival.length ? count(info.arrival.length, "step", "steps") : NOT_YET,
      form: <>
        {lines("arrivalIntro", "Where you are")}
        <RowsEditor name="Step" rows={draft.arrival} onChange={(arrival) => set({ arrival })} fields={[{ key: "title", label: "Title", placeholder: "e.g. Pickup" }, { key: "description", label: "What guests need to know", long: true }]} />
        {lines("included", "What is included in the stay")}
      </>,
    },
    scores: {
      title: "Review scores", icon: Star, about: "Your scores on Google and Booking.com.",
      now: [info.googleScore && `Google ${info.googleScore}`, info.bookingScore && `Booking.com ${info.bookingScore}`].filter(Boolean).join(" · ") || NOT_YET,
      form: <>
        <p className="mq-form-note">Copy them from your listings when they change. A score left empty is not shown.</p>
        <div className="mq-form-grid">{number("googleScore", "Google score, out of 5", 5)}{number("googleCount", "Google reviews")}{number("bookingScore", "Booking.com score, out of 10", 10)}{number("bookingCount", "Booking.com stays")}</div>
        <RowsEditor name="Booking.com category" rows={draft.bookingCategories} onChange={(bookingCategories) => set({ bookingCategories })} fields={[{ key: "label", label: "Category", placeholder: "e.g. Staff" }, { key: "score", label: "Score", placeholder: "e.g. 9.2" }]} />
      </>,
    },
  };

  return <section className="mq-panel mq-guest-parts">
    <header><div><h2>What guests read</h2><p>Texts and photos on your guest page. Your menu, offers, payments and Wi-Fi have their own pages in the menu.</p></div></header>
    {Object.entries(parts).map(([key, { title, about, icon: Icon, now }]) => <div key={key}>
      <Icon /><span><b>{title}</b><small>{about}</small></span><em>{now}</em>
      <button type="button" className="mq-secondary-button" aria-label={`Edit ${title}`} onClick={() => { setDraft(info); setOpen(key); }}><Edit3 /> Edit</button>
    </div>)}
    {open && <Modal title={parts[open].title} onClose={() => setOpen("")} wide><form className="mq-editor-form" onSubmit={save}>
      {parts[open].form}
      <div className="mq-modal-actions"><button type="button" className="mq-secondary-button" onClick={() => setOpen("")}>Cancel</button><button className="mq-primary-button" disabled={busy}>{busy ? "Saving…" : "Save"}<Check /></button></div>
    </form></Modal>}
  </section>;
}
