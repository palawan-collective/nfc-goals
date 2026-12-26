import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, KeyRound, ShieldCheck } from "lucide-react";
import * as live from "../live";
import { MerqatoLogo } from "../components/Brand";
import { CAYO_COCO_SHORT_SLUG, CAYO_COCO_SLUG } from "../cayoCoco";
import { GUEST_HOST } from "../utils";

const guestUrl = import.meta.env.DEV ? `/g/${CAYO_COCO_SLUG}` : `https://${GUEST_HOST}/${CAYO_COCO_SHORT_SLUG}`;

/** Cayo Coco's own way in, while the workspace still uses a shared team code instead of email and password. */
export default function CayoCocoAccessPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [access, setAccess] = useState<live.ClientAccessStatus>({ authenticated: false });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    live.getCayoCocoAccessStatus()
      .then((result) => { if (active) setAccess(result); })
      .catch(() => { if (active) setAccess({ authenticated: false }); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  const dashboardPath = access.businessId ? `/dashboard?business=${encodeURIComponent(access.businessId)}` : "/dashboard";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const entered = code.trim();
    if (!entered) {
      setError("Enter the Cayo Coco access code.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await live.openCayoCoco(entered);
      navigate(`/dashboard?business=${encodeURIComponent(result.businessId)}`, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to open the Cayo Coco workspace.");
    } finally {
      setBusy(false);
    }
  };

  return <div className="mq-auth-page mq-coco-access">
    <aside className="mq-auth-art">
      <Link to="/" aria-label="MerQato One home"><MerqatoLogo light /></Link>
      <div>
        <img className="mq-coco-access__logo" src="/images/cayo-coco/logo.png" alt="Cayo Coco Island Glamping" />
        <p className="mq-eyebrow">CAYO COCO WORKSPACE</p>
        <h1>Your island business,<br /><em>one clear view.</em></h1>
        <p>Update your guest page, manage orders, bookings and rooms, and keep Cayo Coco running from one place.</p>
      </div>
      <span>MerQato One · Palawan Collective</span>
    </aside>

    <div className="mq-auth-form-wrap">
      <div className="mq-auth-form mq-coco-access__form">
        <Link to="/" className="mq-coco-access__home" aria-label="Back to MerQato One"><MerqatoLogo /></Link>
        <header>
          <p className="mq-eyebrow">CAYO COCO OWNER ACCESS</p>
          <h2>Open your workspace</h2>
          <p>No email or password for now. Enter the Cayo Coco access code your MerQato team gave you.</p>
        </header>

        {checking ? <p className="mq-coco-access__checking" role="status">Checking this device…</p> : access.authenticated ? <div className="mq-coco-access__signed-in">
          <p><Check /> This device is already signed in to Cayo Coco.</p>
          <Link className="mq-primary-button" to={dashboardPath}>Open Cayo Coco workspace <ArrowRight /></Link>
          <button type="button" className="mq-text-button" onClick={() => setAccess({ authenticated: false })}>Use the access code instead</button>
        </div> : <form className="mq-coco-access__code-form" onSubmit={submit}>
          <label htmlFor="cayo-coco-code">Access code</label>
          <div className="mq-coco-access__field">
            <KeyRound />
            <input
              id="cayo-coco-code"
              name="access-code"
              value={code}
              onChange={(event) => { setCode(event.target.value); if (error) setError(""); }}
              placeholder="4 digits"
              inputMode="numeric"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              disabled={busy}
            />
          </div>
          {error && <p className="mq-form-error" role="alert">{error}</p>}
          <button className="mq-primary-button" disabled={busy}>{busy ? "Opening…" : "Open workspace"} {!busy && <ArrowRight />}</button>
        </form>}

        <div className="mq-coco-access__links">
          <a href={guestUrl} target="_blank" rel="noreferrer">View Cayo Coco guest page <ArrowUpRight /></a>
          <Link to="/">Back to MerQato One</Link>
        </div>

        <p className="mq-coco-access__note"><ShieldCheck /><span>For now this code is the key to the Cayo Coco workspace. Keep it private and share it only with the Cayo Coco team. After opening it once, this device stays signed in for a year.</span></p>
      </div>
    </div>
  </div>;
}
