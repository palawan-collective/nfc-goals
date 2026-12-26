import { useRef, useState, type ChangeEvent } from "react";
import { Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "../WorkspaceContext";
import { PHOTO_TYPES } from "../photos";

type PhotoFieldProps = { label: string; hint?: string; value?: string; logo?: boolean; onChange: (address: string) => void };

/** Shows a photo, and lets the team choose another one from their phone or computer. */
export default function PhotoField({ label, hint, value, logo = false, onChange }: PhotoFieldProps) {
  const { uploadPhoto } = useWorkspace();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadPhoto(file, logo)); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to use this photo"); }
    finally { setBusy(false); }
  };

  return <div className={`mq-photo-field${logo ? " mq-photo-field--logo" : ""}`}>
    {value ? <img src={value} alt="" /> : <span className="mq-photo-field__empty"><ImageIcon /></span>}
    <div>
      <b>{label}</b>
      {hint && <small>{hint}</small>}
      <span>
        <button type="button" className="mq-secondary-button" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Adding photo…" : value ? "Change photo" : "Choose a photo"}</button>
        {value && <button type="button" className="mq-text-button" disabled={busy} onClick={() => onChange("")}>Remove</button>}
      </span>
      <input ref={input} type="file" accept={PHOTO_TYPES} hidden aria-label={label} onChange={(event) => void choose(event)} />
    </div>
  </div>;
}
