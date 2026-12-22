import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import * as live from "../live";
import { MerqatoLogo, PalmMark } from "./Brand";

type SignInProps = {
  eyebrow: string;
  title: string;
  copy: string;
  /** The picture side, on wide screens only. */
  art: { eyebrow: string; title: ReactNode; copy: string; foot: string };
  /** For the few who need a login without a business: invited staff and the master admin. Owners get both at /onboarding. */
  newLogin?: "first" | "offered";
  onSignedIn: () => Promise<void>;
  /** What someone without a login can do instead. */
  children?: ReactNode;
};

/** The one sign-in screen, for the owner dashboard, staff invitations and the master admin. */
export default function SignIn({ eyebrow, title, copy, art, newLogin, onSignedIn, children }: SignInProps) {
  const [creating, setCreating] = useState(newLogin === "first");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (creating) await live.signUp(name, email, password);
      else await live.signIn(email, password);
      await onSignedIn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  };

  return <div className="mq-auth-page">
    <div className="mq-auth-art">
      <Link to="/"><MerqatoLogo light /></Link>
      <div><PalmMark /><p className="mq-eyebrow">{art.eyebrow}</p><h1>{art.title}</h1><p>{art.copy}</p></div>
      <span>{art.foot}</span>
    </div>
    <div className="mq-auth-form-wrap"><form className="mq-auth-form" onSubmit={submit}>
      <MerqatoLogo />
      <header><p className="mq-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{copy}</p></header>
      {creating && <label>Full name<input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
      <label>Email address<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@business.com" /></label>
      <label>Password<input required minLength={creating ? 8 : undefined} type="password" autoComplete={creating ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={creating ? "At least 8 characters" : "Your password"} /></label>
      {error && <p className="mq-form-error" role="alert">{error}</p>}
      <button className="mq-primary-button" disabled={busy}>{busy ? "Please wait…" : creating ? "Create login" : "Sign in"}</button>
      {newLogin && <button type="button" className="mq-text-button" onClick={() => { setCreating(!creating); setError(""); }}>{creating ? "Already have a login? Sign in" : "First time here? Create your login"}</button>}
      {children && <div className="mq-auth-more">{children}</div>}
    </form></div>
  </div>;
}
