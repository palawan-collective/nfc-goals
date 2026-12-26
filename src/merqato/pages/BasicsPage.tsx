import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, Copy, Download, KeyRound, QrCode, ShieldCheck, Star, Wifi } from "lucide-react";
import { toast } from "sonner";
import * as live from "../live";
import { useWorkspace } from "../WorkspaceContext";
import { MerqatoLogo, PalmMark } from "../components/Brand";
import { normalizeGoogleReviewUrl, googleMapsSearchUrl } from "../googleReviews";
import { APP_URL, copyText, guestUrl, isValidSlug, slugify, wifiJoinUri } from "../utils";

type QrItem = { id: string; title: string; note: string; value: string; icon: typeof QrCode };

/** Free self-serve basics: an owner account, a permanent link, and print-ready QR codes for what they pick. */
export default function BasicsPage() {
  const { mode, createBusiness } = useWorkspace();
  const demo = mode === "demo";
  const [signedIn, setSignedIn] = useState<live.LiveUser | null>(null);
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [wifiOn, setWifiOn] = useState(true);
  const [wifiName, setWifiName] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [menuOn, setMenuOn] = useState(true);
  const [reviewOn, setReviewOn] = useState(true);
  const [reviewUrl, setReviewUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ businessName: string; slug: string; email: string; codes: QrItem[] } | null>(null);

  useEffect(() => {
    if (demo) return;
    let active = true;
    void live.getSession().then((session) => { if (active) setSignedIn(session?.user ?? null); }).catch(() => undefined);
    return () => { active = false; };
  }, [demo]);

  const finalSlug = slugify(slug || businessName);
  useEffect(() => {
    if (demo || !isValidSlug(finalSlug)) { setSlugAvailable(null); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      void live.isSlugAvailable(finalSlug).then((ok) => { if (active) setSlugAvailable(ok); }).catch(() => undefined);
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [demo, finalSlug]);

  const downloadSvg = (code: QrItem) => {
    const svg = document.getElementById(`mq-basics-qr-${code.id}`);
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${finalSlug || "business"}-${code.id}-qr.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!businessName.trim()) { setError("Enter your business name."); return; }
    if (!isValidSlug(finalSlug)) { setError("Choose a permanent link with at least 3 letters or numbers."); return; }
    if (!demo && slugAvailable === false) { setError("That permanent link is already taken. Try another."); return; }
    if (!demo && !signedIn) {
      if (!ownerName.trim()) { setError("Enter your name."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Enter a valid email address."); return; }
      if (password.length < 8) { setError("Use a password with at least 8 characters."); return; }
    }
    if (wifiOn && (!wifiName.trim() || !wifiPassword.trim())) { setError("Enter your Wi-Fi network name and password, or turn Wi-Fi off."); return; }
    if (reviewOn && !reviewUrl.trim()) { setError("Paste your Google review link, or turn the review code off."); return; }
    if (!wifiOn && !menuOn && !reviewOn) { setError("Pick at least one QR code to create."); return; }

    setBusy(true);
    try {
      let accountEmail = signedIn?.email || email.trim();
      let businessId = "";
      if (!demo) {
        if (!signedIn) {
          const session = await live.signUp(ownerName.trim(), email.trim(), password);
          setSignedIn(session.user);
          accountEmail = session.user.email;
        }
        const created = await createBusiness({
          name: businessName.trim(),
          slug: finalSlug,
          category: "Service Business",
          email: accountEmail,
          published: true,
          features: [...(menuOn ? ["menu"] : []), ...(wifiOn ? ["wifi"] : []), "contact"],
          wifiName: wifiOn ? wifiName.trim() : "",
          wifiPassword: wifiOn ? wifiPassword.trim() : "",
          googleReviewUrl: reviewOn ? normalizeGoogleReviewUrl(reviewUrl) : "",
        });
        businessId = created.id;
      } else {
        businessId = "demo-basics";
      }

      const codes: QrItem[] = [];
      if (wifiOn) codes.push({
        id: "wifi", title: "Join our Wi-Fi", note: "Guests scan and join automatically — no password to type.",
        value: wifiJoinUri(wifiName.trim() || "Guest Wi-Fi", wifiPassword.trim() || "guestpass"), icon: Wifi,
      });
      if (menuOn) codes.push({
        id: "hub", title: "See our menu & hub", note: `Opens ${APP_URL}/g/${finalSlug}. Update anything behind it without reprinting.`,
        value: guestUrl(finalSlug), icon: QrCode,
      });
      if (reviewOn) codes.push({
        id: "review", title: "Leave a Google review", note: "Opens your Google review form in one tap.",
        value: normalizeGoogleReviewUrl(reviewUrl) || googleMapsSearchUrl({ name: businessName, address: "", location: "" }), icon: Star,
      });
      setDone({ businessName: businessName.trim(), slug: finalSlug, email: accountEmail, codes });
      toast.success("Your free QR codes are ready to print");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to set up your basics.");
    } finally { setBusy(false); }
  };

  if (done) {
    return <div className="mq-basics-page">
      <header className="mq-simple-header"><Link to="/"><MerqatoLogo /></Link><span>Free Basics · Setup complete</span></header>
      <main className="mq-basics-done">
        <span className="mq-confirmation__icon"><CheckCircle2 /></span>
        <p className="mq-eyebrow">YOUR FREE QR KIT IS READY</p>
        <h1>{done.businessName} — print and share.</h1>
        <p>Each code below is live and never needs reprinting. Download the SVG for printing, or copy the link behind it.</p>
        <div className="mq-basics-code-grid">
          {done.codes.map((code) => <article key={code.id} className="mq-basics-code">
            <div className="mq-basics-code__qr"><QRCodeSVG id={`mq-basics-qr-${code.id}`} value={code.value} size={148} level="M" fgColor="#102a2e" bgColor="#ffffff" /></div>
            <div className="mq-basics-code__info">
              <h3><code.icon /> {code.title}</h3>
              <p>{code.note}</p>
              <div className="mq-basics-code__actions">
                <button type="button" className="mq-primary-button" onClick={() => downloadSvg(code)}><Download /> Download QR</button>
                <button type="button" className="mq-secondary-button" onClick={() => void copyText(code.value).then(() => toast.success("Copied"))}><Copy /> Copy</button>
              </div>
            </div>
          </article>)}
        </div>
        <div className="mq-basics-done__account">
          <ShieldCheck /><div><b>Your own owner account</b><p>{done.email ? `${done.email} · ` : "In the live site you get your own private owner account · "}sign in any time at <Link to="/dashboard">Open dashboard</Link> to add menu items, change Wi-Fi details or upgrade to the full operating system.</p></div>
        </div>
        <div className="mq-basics-done__actions">
          <Link className="mq-primary-button" to={demo ? "/dashboard?demo=1" : "/dashboard"}>Open your owner dashboard <ArrowRight /></Link>
          <Link className="mq-secondary-button" to={demo ? `/g/${done.slug}?demo=1` : `/g/${done.slug}`}>Preview guest hub <ArrowUpRight /></Link>
          <Link className="mq-secondary-button" to="/#pricing">See plans &amp; pricing</Link>
        </div>
      </main>
    </div>;
  }

  return <div className="mq-basics-page">
    <header className="mq-simple-header"><Link to="/"><MerqatoLogo /></Link><nav><Link to="/">Back to home</Link><Link to="/onboarding">Full setup</Link></nav></header>
    <main className="mq-basics-layout">
      <section className="mq-onboarding-intro">
        <PalmMark />
        <p className="mq-eyebrow">FREE · JUST THE BASICS</p>
        <h1>Three QR codes.<br /><em>Nothing extra.</em></h1>
        <p>Pick what your codes should do, create your own owner account, and download print-ready QR codes in minutes. No payments, no apps, no technical setup.</p>
        <div className="mq-onboarding-benefits"><span><Check /> Your own owner account</span><span><Check /> Real scannable QR codes</span><span><Check /> Free forever for the basics</span></div>
        <div className="mq-onboarding-quote"><QrCode /><p>“One sticker. Guests scan.<br />You can update it anytime.”</p></div>
      </section>
      <section className="mq-onboarding-form-wrap">
        <form className="mq-basics-form" onSubmit={(event) => void submit(event)}>
          <h2>Choose what your QR codes do</h2>
          <p className="mq-basics-sub">Tick only what you need. You can add more later from your dashboard.</p>

          <label className="mq-basics-option">
            <input type="checkbox" checked={wifiOn} onChange={(event) => setWifiOn(event.target.checked)} />
            <span><Wifi /><b>Join our Wi-Fi</b><small>Guests scan to connect straight to your network.</small></span>
          </label>
          {wifiOn && <div className="mq-form-row">
            <label>Network name<input required value={wifiName} onChange={(event) => setWifiName(event.target.value)} placeholder="Your Wi-Fi name" /></label>
            <label>Password<input required value={wifiPassword} onChange={(event) => setWifiPassword(event.target.value)} placeholder="Wi-Fi password" /></label>
          </div>}

          <label className="mq-basics-option">
            <input type="checkbox" checked={menuOn} onChange={(event) => setMenuOn(event.target.checked)} />
            <span><QrCode /><b>See our menu &amp; digital hub</b><small>One permanent link you can update without reprinting.</small></span>
          </label>

          <label className="mq-basics-option">
            <input type="checkbox" checked={reviewOn} onChange={(event) => setReviewOn(event.target.checked)} />
            <span><Star /><b>Leave a Google review</b><small>One tap to your real Google review form.</small></span>
          </label>
          {reviewOn && <label>Google review link
            <input required value={reviewUrl} onChange={(event) => setReviewUrl(event.target.value)} placeholder="https://g.page/r/…/review" />
            <small>Paste your Google review form link, or a Google Maps link with your place ID.</small>
          </label>}

          <hr />
          <h2>Your business</h2>
          <label>Business name<input required value={businessName} onChange={(event) => { setBusinessName(event.target.value); if (!slugTouched) setSlug(""); }} placeholder="e.g. seaside café" /></label>
          {menuOn && <label>Permanent link
            <div className="mq-success-url"><span>{APP_URL}/g/</span><input value={slug} onChange={(event) => { setSlugTouched(true); setSlug(event.target.value); }} placeholder={slugify(businessName) || "your-business"} /><QrCode /></div>
            {slugAvailable === false && <small className="mq-form-error">That link is taken — try another.</small>}
          </label>}

          {!demo && !signedIn && <>
            <hr />
            <h2><KeyRound /> Your owner account</h2>
            <p className="mq-basics-sub">Only you can access your business. Your details stay private on the server.</p>
            <div className="mq-form-row"><label>Your name<input required value={ownerName} onChange={(event) => setOwnerName(event.target.value)} placeholder="Full name" /></label><label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@business.com" /></label></div>
            <label>Password<input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
          </>}

          {error && <p className="mq-form-error" role="alert">{error}</p>}
          <button type="submit" className="mq-primary-button" disabled={busy || (!demo && isValidSlug(finalSlug) && slugAvailable === false)}>{busy ? "Creating your QR codes…" : "Create my free QR codes"} <ArrowRight /></button>
          <p className="mq-form-note"><ShieldCheck /> Free basics: QR generator and your own owner account. Full dashboard, bookings, rooms, guest passes and AI agent are available as paid plans — <Link to="/#pricing">see pricing</Link>.</p>
        </form>
      </section>
    </main>
  </div>;
}
