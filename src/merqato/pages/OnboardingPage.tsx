import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, Compass, Menu, QrCode, ShieldCheck, Sparkles, Store } from "lucide-react";
import { toast } from "sonner";
import { businessTemplates } from "../demo";
import { BUILD_OPEN_ACCESS } from "../buildMode";
import { useWorkspace } from "../WorkspaceContext";
import { MerqatoLogo, PalmMark } from "../components/Brand";
import type { Business } from "../types";
import * as live from "../live";
import { isValidSlug, slugify, withDemo } from "../utils";

const DRAFT_KEY = "merqato-onboarding-draft-v1";

type OnboardingDraft = {
  templateId: string;
  ownerName: string;
  email: string;
  businessName: string;
  slug: string;
  slugTouched: boolean;
  category: string;
  location: string;
  tagline: string;
};

const emptyDraft: OnboardingDraft = {
  templateId: "resort",
  ownerName: "",
  email: "",
  businessName: "",
  slug: "",
  slugTouched: false,
  category: "Resort & Restaurant",
  location: "Palawan, Philippines",
  tagline: "Your business, all in one place.",
};

function readDraft(): OnboardingDraft {
  let draft = emptyDraft;
  try {
    const stored = sessionStorage.getItem(DRAFT_KEY);
    if (stored) draft = { ...emptyDraft, ...JSON.parse(stored) as Partial<OnboardingDraft> };
  } catch { /* Storage can be unavailable in private browsing. */ }
  if (typeof window !== "undefined") {
    const requested = new URLSearchParams(window.location.search).get("template");
    const selected = businessTemplates.find((item) => item.id === requested);
    if (selected) {
      draft = {
        ...draft,
        templateId: selected.id,
        category: selected.category === "Hospitality" ? "Resort & Restaurant" : selected.category === "Food & Drink" ? "Restaurant & Café" : selected.category === "Travel" ? "Tour Operator" : selected.category === "Retail" ? "Retail" : "Service Business",
      };
    }
  }
  return draft;
}

export default function OnboardingPage() {
  const { mode, createBusiness, startDemo, startLive } = useWorkspace();
  const [draft, setDraft] = useState<OnboardingDraft>(readDraft);
  const [signedIn, setSignedIn] = useState<live.LiveUser | null>(null);
  const [password, setPassword] = useState("");
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [createdBusiness, setCreatedBusiness] = useState<Business | null>(null);
  const {
    templateId, ownerName, email, businessName, slug, slugTouched, category, location: businessLocation, tagline,
  } = draft;
  const template = businessTemplates.find((item) => item.id === templateId) || businessTemplates[0];
  const account = mode === "live" ? signedIn : null;
  const patch = (value: Partial<OnboardingDraft>) => setDraft((current) => ({ ...current, ...value }));

  useEffect(() => {
    if (mode !== "live") return;
    let active = true;
    void live.getSession().then((session) => {
      if (active) setSignedIn(session?.user ?? null);
    }).catch(() => {
      if (active) setSignedIn(null);
    });
    return () => { active = false; };
  }, [mode]);

  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* Draft persistence is best-effort. */ }
  }, [draft]);

  useEffect(() => {
    if (mode !== "live") {
      setSlugAvailable(null);
      return;
    }
    const candidate = slugify(slug || businessName);
    if (!isValidSlug(candidate)) {
      setSlugAvailable(null);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      void live.isSlugAvailable(candidate).then((available) => {
        if (active) setSlugAvailable(available);
      }).catch(() => {
        if (active) setSlugAvailable(null);
      });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mode, slug, businessName]);

  const chooseTemplate = (id: string) => {
    const selected = businessTemplates.find((item) => item.id === id) || businessTemplates[0];
    patch({
      templateId: id,
      category: selected.category === "Hospitality" ? "Resort & Restaurant" : selected.category === "Food & Drink" ? "Restaurant & Café" : selected.category === "Travel" ? "Tour Operator" : selected.category === "Retail" ? "Retail" : "Service Business",
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    const finalSlug = slugify(slug || businessName);
    if (!isValidSlug(finalSlug)) {
      setError("Choose a permanent URL with at least 3 letters or numbers, using lowercase letters, numbers and hyphens.");
      return;
    }
    setBusy(true);
    try {
      let session = mode === "live" ? await live.getSession() : null;
      if (mode === "live" && !session && password.length < 8) {
        setError("Use a password with at least 8 characters.");
        return;
      }
      if (mode === "live" && !session) session = await live.signUp(ownerName, email, password);
      const business = await createBusiness({
        name: businessName,
        slug: finalSlug,
        category,
        location: businessLocation,
        tagline,
        email: session?.user.email || email,
        features: template.features,
        templateId: template.id,
        accentColor: String(template.config.accentColor || "#d6a83e"),
      });
      setCreatedBusiness(business);
      try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* Best-effort cleanup. */ }
      toast.success("Your business is ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create your business.");
    } finally {
      setBusy(false);
    }
  };

  const dashboardUrl = (path: string) => `${path}?${mode === "demo" ? "demo=1&" : ""}business=${createdBusiness?.id || ""}`;

  if (createdBusiness) {
    const createdTemplate = businessTemplates.find((item) => item.id === createdBusiness.templateId) || template;
    return <div className="mq-onboarding-page">
      <header className="mq-simple-header"><Link to="/"><MerqatoLogo /></Link><span>Setup complete</span></header>
      <main className="mq-onboarding-success">
        <span className="mq-confirmation__icon"><CheckCircle2 /></span>
        <p className="mq-eyebrow">YOUR WORKSPACE IS READY</p>
        <h1>Your digital home is ready.</h1>
        <p>{createdBusiness.name} has been created with the {createdTemplate.name} template. Add your content, then publish when you’re ready.</p>
        <div className="mq-success-url"><span>Permanent guest URL</span><b>x.merqato.digital/g/{createdBusiness.slug}</b><QrCode /></div>
        <div className="mq-success-actions">
          <Link className="mq-primary-button" to={dashboardUrl("/dashboard")}>Open owner dashboard <ArrowRight /></Link>
          <Link className="mq-secondary-button" to={mode === "demo" ? `/g/${createdBusiness.slug}?demo=1` : `/g/${createdBusiness.slug}`}>Preview guest hub <ArrowUpRight /></Link>
          <Link className="mq-secondary-button" to={dashboardUrl("/dashboard/payments")}>Set up payments <ArrowRight /></Link>
        </div>
        <button className="mq-text-button" onClick={() => {
          setCreatedBusiness(null);
          setDraft({ ...emptyDraft, templateId });
          setPassword("");
          setError("");
          setNotice("");
        }}>Create another business</button>
      </main>
    </div>;
  }

  return <div className="mq-onboarding-page">
    <header className="mq-simple-header"><Link to="/"><MerqatoLogo /></Link><nav><Link to={withDemo("/dashboard", mode === "demo")}>Open dashboard</Link><Link to={withDemo("/g/cayo-coco-island-glamping?demo=1", mode === "demo")}>View guest demo</Link></nav></header>
    <main className="mq-onboarding-layout">
      <section className="mq-onboarding-intro"><PalmMark /><p className="mq-eyebrow">CREATE YOUR DIGITAL HOME</p><h1>One link.<br /><em>Everything together.</em></h1><p>Choose a starting point, make it yours, and share one permanent QR/NFC destination with your customers.</p><div className="mq-onboarding-benefits"><span><Check /> No customer account needed to browse</span><span><Check /> Your own branding and features</span><span><Check /> Publish when you’re ready</span></div><div className="mq-onboarding-quote"><Sparkles /><p>“The sticker never changes.<br />The business can change everything behind it.”</p></div></section>
      <section className="mq-onboarding-form-wrap"><form className="mq-onboarding-form" onSubmit={submit}>
        <div className="mq-onboarding-step"><span>01</span><div><h2>Choose a template</h2><p>You can enable more features later.</p></div></div>
        <div className="mq-template-selector">{businessTemplates.map((item) => <button type="button" key={item.id} className={templateId === item.id ? "is-selected" : ""} onClick={() => chooseTemplate(item.id)}><span>{item.name === "Resorts" ? <Store /> : item.name === "Restaurants" ? <Menu /> : <Compass />}</span><div><b>{item.name}</b><small>{item.description}</small></div>{templateId === item.id && <CheckCircle2 />}</button>)}</div>
        <div className="mq-onboarding-step"><span>02</span><div><h2>Tell us about your business</h2><p>These details can be edited at any time.</p></div></div>
        <div className="mq-form-grid"><label>Business name<input required value={businessName} onChange={(event) => patch({ businessName: event.target.value, slug: slugTouched ? slug : slugify(event.target.value) })} placeholder="e.g. The Island Escape" /></label><label>Category<input required value={category} onChange={(event) => patch({ category: event.target.value })} /></label></div>
        <label>Permanent guest URL<div className="mq-slug-input"><span>x.merqato.digital/g/</span><input required value={slug} onChange={(event) => patch({ slugTouched: true, slug: slugify(event.target.value) })} placeholder="your-business" /></div><small>Lowercase letters, numbers and hyphens. QR codes and NFC tags will always use this address.</small>{slugAvailable === false && <small className="mq-form-error">That guest URL is already taken. Try another one.</small>}{slugAvailable === true && <small className="mq-slug-available">Available — you can use this permanent URL.</small>}</label>
        <div className="mq-form-grid"><label>Location<input value={businessLocation} onChange={(event) => patch({ location: event.target.value })} /></label><label>Tagline<input value={tagline} onChange={(event) => patch({ tagline: event.target.value })} /></label></div>
        {!account?.noLogin && <div className="mq-onboarding-step"><span>03</span><div><h2>{account ? "Continue your owner account" : "Create your owner account"}</h2><p>{mode === "demo" ? "This is the demo, so the business is saved only in this browser." : account ? "You’re already signed in, so this step is skipped." : "Use a password to continue securely."}</p></div></div>}
        {account ? !account.noLogin && <div className="mq-onboarding-existing-account"><CheckCircle2 /><div><b>Continue as {account.email}</b><p>Your new business will be added to this account.</p></div></div> : <>
          <div className="mq-form-grid"><label>Your name<input required={mode === "live"} value={ownerName} onChange={(event) => patch({ ownerName: event.target.value })} placeholder="Full name" /></label><label>Email address<input required type="email" value={email} onChange={(event) => patch({ email: event.target.value })} placeholder="you@business.com" /></label></div>
          {mode === "live" && <label>Password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}
        </>}
        <div className="mq-onboarding-payment-option"><div><h2>Payment destinations <small>After setup</small></h2><p>Create your workspace first, then add your payment details in the owner dashboard.</p></div></div>
        {error && <p className="mq-form-error">{error}</p>}{notice && <p className="mq-form-notice">{notice}</p>}
        <button className="mq-primary-button mq-onboarding-submit" disabled={busy}>{busy ? "Creating your workspace…" : mode === "demo" ? "Create business" : "Create my business"}<ArrowRight /></button>
        <p className="mq-form-note"><ShieldCheck /> You can add payment destinations after creating your workspace. By continuing, you agree to keep customer data private.</p>
      </form>{mode !== "demo" && <button className="mq-demo-link" onClick={startDemo}>Just looking around? Explore the demo <ArrowUpRight /></button>}{mode === "demo" && !BUILD_OPEN_ACCESS && <button className="mq-demo-link" onClick={startLive}>Ready for real? Create your business <ArrowUpRight /></button>}</section>
    </main>
  </div>;
}
