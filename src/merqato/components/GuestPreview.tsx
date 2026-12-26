import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useWorkspace } from "../WorkspaceContext";
import { isSampleWorkspace } from "../dashboardData";
import { GUEST_HOST, withDemo } from "../utils";
import { Modal } from "./DashboardManagers";

/** The guest page as on a phone, on top of the dashboard. A new tab would not do: a site shown inside another page often may not open one. */
export default function GuestPreview({ onClose }: { onClose: () => void }) {
  const { data, mode, user } = useWorkspace();
  const navigate = useNavigate();
  const business = data.business!;
  const address = withDemo(`/g/${business.slug}`, mode === "demo");
  // Production guest links live on go.merqato.digital; local previews stay on the computer.
  const phoneUrl = mode === "live" && !import.meta.env.DEV && business.published ? `https://${GUEST_HOST}/${business.slug}` : address;
  const notOnPhones = import.meta.env.DEV ? "Once the site is online, you find a code here to open it on a phone."
    : mode === "demo" ? !isSampleWorkspace(data) && "A business made in the demo opens in this browser only."
    : !business.published && !user?.noLogin && "Publish your guest page to open it on a phone.";

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);

  /** "Publish it" on a draft leads to the dashboard: to this one, not to a second one inside the phone. */
  const followDashboardLinks = (page: Document | null) => page?.addEventListener("click", (event) => {
    const link = (event.target as Element).closest("a");
    if (!link?.pathname.startsWith("/dashboard")) return;
    event.preventDefault();
    event.stopPropagation();
    navigate(link.pathname + link.search);
  }, true);

  return <Modal title="What your guests see" className="mq-guest-preview" onClose={onClose}>
    <div>
      <iframe src={address} title={`Guest page of ${business.name}`} onLoad={(event) => followDashboardLinks(event.currentTarget.contentDocument)} />
      <aside>
        {notOnPhones
          ? <p>{notOnPhones}</p>
          : <><QRCodeSVG value={phoneUrl} size={156} level="M" fgColor="#102a2e" bgColor="#ffffff" /><b>Open it on a phone</b><p>Point the phone’s camera at this code.</p></>}
        {window.self === window.top && <a href={phoneUrl} target="_blank" rel="noreferrer">Open in a new tab <ExternalLink /></a>}
      </aside>
    </div>
  </Modal>;
}
