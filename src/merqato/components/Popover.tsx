import { useEffect, useRef, useState, type ReactNode } from "react";

type PopoverProps = { label: string; buttonClassName: string; button: ReactNode; className: string; onOpen?: () => void; children: ReactNode };

/** A button with a panel under it. The panel closes on a choice, a click elsewhere or Escape. */
export default function Popover({ label, buttonClassName, button, className, onOpen, children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <div className="mq-popover-wrap" ref={wrap}>
    <button type="button" className={buttonClassName} aria-label={label} aria-expanded={open} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}>{button}</button>
    {open && <div className={`mq-popover ${className}`} onClick={() => setOpen(false)}>{children}</div>}
  </div>;
}
