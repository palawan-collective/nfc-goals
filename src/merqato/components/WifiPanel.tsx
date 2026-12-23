import { useState } from "react";
import { ArrowRight, Check, Copy, Gauge, Map as MapIcon, Wifi } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { CAYO_COCO_WIFI, isCayoCoco } from "../cayoCoco";
import type { Business } from "../types";
import { copyText, wifiJoinUri } from "../utils";

/** The guest Wi-Fi page, also shown to the owner while typing. A website cannot join a network, so the main button copies the password and says what to do next. */
export default function WifiPanel({ business }: { business: Business }) {
  const [copied, setCopied] = useState("");
  const { wifiName: network, wifiPassword: password } = business;
  const texts = isCayoCoco(business.slug) ? CAYO_COCO_WIFI : {
    intro: `Use these details to get online at ${business.name}.`,
    button: "Copies the password for you",
    status: "",
    note: "Tap Connect or scan the code to start browsing.",
    map: "Open Map",
  };
  const copy = async (value: string, label: string) => { await copyText(value); toast.success(`${label} copied`); };
  const connect = async () => { await copyText(password); setCopied(password); };

  return <div className="mq-wifi">
    <section className="mq-wifi-card">
      <span className="mq-wifi-icon"><Wifi /></span>
      <p className="mq-eyebrow">Stay connected</p>
      <h2>Guest Wi-Fi</h2>
      <p>{texts.intro}</p>

      <div className="mq-wifi-field">
        <span><small>Network name</small><b><Wifi /> {network}</b></span>
        <button type="button" onClick={() => void copy(network, "Network name")} aria-label="Copy network name"><Copy /> Copy</button>
      </div>
      <div className="mq-wifi-field">
        <span><small>Network password</small><b>{password}</b></span>
        <button type="button" onClick={() => void copy(password, "Password")} aria-label="Copy password"><Copy /> Copy</button>
      </div>

      <button type="button" className="mq-wifi-connect" onClick={() => void connect()}>
        {copied === password
          ? <><b><Check /> Password copied</b><small>Now open your Wi-Fi settings, choose {network} and paste it.</small></>
          : <><b>Connect now <ArrowRight /></b><small>{texts.button}</small></>}
      </button>

      <div className="mq-wifi-scan">
        <span><b>Scan to connect directly</b><small>Scan from any device for instant login</small></span>
        <span className="mq-wifi-scan__code"><QRCodeSVG value={wifiJoinUri(network, password)} size={84} level="M" fgColor="#0f2f2d" bgColor="transparent" /></span>
      </div>
    </section>

    {texts.status && <p className="mq-wifi-status"><Check /> {texts.status}</p>}
    <p className="mq-wifi-note">{texts.note}</p>
    <div className="mq-wifi-actions">
      <a href="https://fast.com" target="_blank" rel="noreferrer"><Gauge /> Speed Test</a>
      {business.googleMapsUrl && <a href={business.googleMapsUrl} target="_blank" rel="noreferrer"><MapIcon /> {texts.map}</a>}
    </div>
  </div>;
}
