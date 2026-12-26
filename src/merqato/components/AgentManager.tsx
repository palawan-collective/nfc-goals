import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BarChart3, Bot, CheckCircle2, CircleAlert, CircleDashed, ExternalLink, Eye, EyeOff,
  KeyRound, Loader2, MessageSquareText, RefreshCw, ShieldCheck, Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import * as live from "../live";
import { useWorkspace } from "../WorkspaceContext";
import { relativeTime } from "../utils";
import { EmptyState, SectionTitle } from "./DashboardManagers";

type ProviderInfo = {
  id: live.AiProviderKey;
  label: string;
  short: string;
  keyLabel: string;
  placeholder: string;
  help: string;
  keyUrl?: string;
};

const PROVIDERS: ProviderInfo[] = [
  {
    id: "openrouter", label: "OpenRouter — free & paid models", short: "OpenRouter", keyLabel: "OpenRouter API key",
    placeholder: "Paste your OpenRouter key",
    help: "Free models on OpenRouter change often. Refresh models loads today's live list, and you can pick a paid model too.",
    keyUrl: "https://openrouter.ai/keys",
  },
  {
    id: "gemini", label: "Google Gemini — API key", short: "Gemini", keyLabel: "Gemini API key",
    placeholder: "Paste your Gemini API key",
    help: "Create a key in Google AI Studio. An API key is separate from the Gemini app or Google One subscription.",
    keyUrl: "https://aistudio.google.com/app/apikey",
  },
  {
    id: "openai", label: "OpenAI / ChatGPT — API", short: "OpenAI", keyLabel: "OpenAI API key",
    placeholder: "Paste your OpenAI API key (sk-…)",
    help: "Uses the OpenAI API. A ChatGPT Plus subscription does not include API credit; API billing is set up separately on your OpenAI platform account.",
    keyUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "anthropic", label: "Anthropic — Claude API", short: "Anthropic", keyLabel: "Anthropic API key",
    placeholder: "Paste your Anthropic API key",
    help: "Uses the Claude API. A Claude Pro subscription does not include API credit; credit is added separately in the Anthropic Console.",
    keyUrl: "https://console.anthropic.com/settings/keys",
  },
  {
    id: "nvidia", label: "NVIDIA Build / NIM API", short: "NVIDIA", keyLabel: "NVIDIA API key",
    placeholder: "Paste your NVIDIA Build key",
    help: "Get an API key from NVIDIA Build (build.nvidia.com).",
    keyUrl: "https://build.nvidia.com/settings/api-keys",
  },
  {
    id: "ollama", label: "Ollama — my own machine", short: "Ollama", keyLabel: "Access token (only if your tunnel asks for one)",
    placeholder: "Optional access token",
    help: "The site's server has to reach your Ollama server over the internet. Use a protected HTTPS tunnel such as Cloudflare Tunnel with access control; never expose Ollama without authentication. Local development can use http://127.0.0.1:11434. Local CPU models can take up to a minute on the first message; hosted providers answer faster.",
  },
];

const MODES: Array<{ id: live.AiAgentMode; title: string; blurb: string; icon: typeof Bot }> = [
  { id: "overview", title: "Run overview & backend", blurb: "Reads today's orders, bookings, stock, feedback and setup gaps, then writes a practical briefing with one next action.", icon: BarChart3 },
  { id: "onboarding", title: "Check onboarding", blurb: "Checks every setup step for completeness, explains what is still missing, and points to the exact dashboard screen to fix it.", icon: CheckCircle2 },
  { id: "guest_relations", title: "Guest relations", blurb: "Reviews pending bookings, orders needing attention and feedback, then drafts short replies for you to review and send.", icon: MessageSquareText },
];
const MODE_LABELS: Record<string, string> = { overview: "Overview & backend", onboarding: "Onboarding check", guest_relations: "Guest relations" };

export default function AgentManager() {
  const { data, mode: workspaceMode, startLive } = useWorkspace();
  const business = data.business!;
  const demo = workspaceMode === "demo";
  const [agent, setAgent] = useState<live.AiAgentState | null>(null);
  const [loading, setLoading] = useState(!demo);
  const [loadError, setLoadError] = useState("");
  const [provider, setProvider] = useState<live.AiProviderKey>("openrouter");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingModel, setSavingModel] = useState(false);
  const [running, setRunning] = useState<live.AiAgentMode | "">("");
  const [selectedRunId, setSelectedRunId] = useState("");

  const reload = useCallback(async () => {
    if (demo) return;
    setLoading(true);
    setLoadError("");
    try {
      const next = await live.getAiAgent(business.id);
      setAgent(next);
      if (next.connection.provider) {
        setProvider(next.connection.provider);
        setBaseUrl(next.connection.baseUrl || "");
      }
      setApiKey("");
      setShowKey(false);
      setSelectedRunId(next.runs[0]?.id || "");
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Unable to load the AI agent.");
    } finally {
      setLoading(false);
    }
  }, [business.id, demo]);

  useEffect(() => { void reload(); }, [reload]);

  if (loading && !agent) {
    return <div className="mq-manager mq-agent"><div className="mq-dashboard-loading" role="status"><span className="mq-modern-loading-spinner" aria-hidden="true" /><p>Loading your AI agent…</p></div></div>;
  }
  if (loadError && !agent) {
    return (
      <div className="mq-manager mq-agent">
        <div className="mq-agent-error" role="alert">
          <CircleAlert />
          <div><b>We couldn't load the AI agent</b><p>{loadError}</p></div>
          <button className="mq-secondary-button" onClick={() => void reload()}>Try again</button>
        </div>
      </div>
    );
  }
  if (!agent) return null;

  if (demo) {
    return (
      <div className="mq-manager mq-agent">
        <SectionTitle description="Connect your own AI provider and let the built-in agent help run your business." />
        <EmptyState
          icon={<Bot />}
          title="The AI agent works in your live workspace"
          copy="You are viewing the sample workspace. Open your live workspace to connect OpenRouter, Gemini, OpenAI, Anthropic, NVIDIA or Ollama and run the agent on your real data."
          action={<button className="mq-primary-button" onClick={startLive}>Go to live workspace <ArrowRight /></button>}
        />
      </div>
    );
  }

  const connection = agent.connection;
  const savedProvider = connection.provider;
  const providerInfo = PROVIDERS.find((item) => item.id === provider) || PROVIDERS[0];
  const isSavedProvider = savedProvider === provider;
  const hasSavedKey = Boolean(isSavedProvider && connection.hasKey);
  const models = isSavedProvider ? connection.models : [];
  const model = isSavedProvider ? connection.model : "";
  const currentModel = models.find((item) => item.id === model);
  const audit = agent.audit;
  const doneCount = audit.filter((item) => item.done).length;
  const auditPercent = audit.length ? Math.round((doneCount / audit.length) * 100) : 0;
  const activeRun = agent.runs.find((item) => item.id === selectedRunId) || agent.runs[0];
  const status = connection.status;
  const statusTone = status === "connected" ? "ok" : status === "untested" ? "warn" : "idle";

  // Show a clear message when AI service connection has failed
  if (status === "failed") {
    return (
      <div className="mq-manager mq-agent">
        <SectionTitle description="Connect your own AI provider and let the built-in agent help run your business. v2026.12.26.05" />
        <div className="mq-agent-error" role="alert">
          <CircleAlert />
          <div>
            <b>The AI agent could not connect to your provider</b>
            <p>{connection.lastError || "Check your API key and try again."}</p>
          </div>
          <button className="mq-secondary-button" onClick={() => void refresh()}>Retry connection</button>
        </div>
      </div>
    );
  }

  const statusTitle = status === "connected" ? "Connected and working" : status === "untested" ? "Saved — not tested yet" : "Not connected yet";
  const statusCopy = status === "connected"
    ? `${connection.providerLabel} answered a real test message. The agent and guest assistant can use this connection.`
    : status === "untested"
      ? "Your settings are saved. Click Refresh models to load the live list and send a real test message."
      : "Choose a provider, enter your key, then click Refresh models.";

  const syncAgent = async () => {
    try {
      const next = await live.getAiAgent(business.id);
      setAgent(next);
      setSelectedRunId((current) => (next.runs.some((item) => item.id === current) ? current : next.runs[0]?.id || ""));
    } catch { /* A toast already explains the failure. */ }
  };

  const refresh = async () => {
    if (refreshing) return;
    if (provider !== "ollama" && !apiKey.trim() && !hasSavedKey) {
      toast.error(`Paste your ${providerInfo.keyLabel} first.`);
      return;
    }
    if (provider === "ollama" && !baseUrl.trim() && !hasSavedKey && !connection.baseUrl) {
      toast.error("Enter your Ollama server URL first.");
      return;
    }
    setRefreshing(true);
    let saved = false;
    try {
      await live.saveAiConnection(business.id, {
        provider,
        apiKey: apiKey.trim() || undefined,
        baseUrl: provider === "ollama" ? baseUrl.trim() : undefined,
        model: isSavedProvider && connection.model ? connection.model : undefined,
      });
      saved = true;
      setApiKey("");
      setShowKey(false);
      const result = await live.refreshAiModels(business.id);
      setAgent((current) => (current ? { ...current, connection: result.connection } : current));
      toast.success(`Connected to ${result.connection.providerLabel} — ${result.modelsLoaded} models loaded`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not refresh models.");
      if (saved) await syncAgent();
    } finally {
      setRefreshing(false);
    }
  };

  const chooseModel = async (nextModel: string) => {
    if (!nextModel || nextModel === connection.model || savingModel) return;
    setSavingModel(true);
    try {
      const result = await live.saveAiConnection(business.id, { provider, model: nextModel });
      setAgent((current) => (current ? { ...current, connection: result.connection } : current));
      toast.success("Model selected. Run a test to confirm it answers.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not select that model.");
      await syncAgent();
    } finally {
      setSavingModel(false);
    }
  };

  const test = async () => {
    if (testing) return;
    setTesting(true);
    try {
      const result = await live.testAiConnection(business.id);
      setAgent((current) => (current ? { ...current, connection: result.connection } : current));
      toast.success(`${result.connection.providerLabel} answered: “${result.reply}”`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The connection test failed.");
      await syncAgent();
    } finally {
      setTesting(false);
    }
  };

  const run = async (mode: live.AiAgentMode) => {
    if (running) return;
    setRunning(mode);
    try {
      const result = await live.runAiAgent(business.id, mode);
      setAgent((current) => (current
        ? { ...current, connection: result.connection, runs: [result.run, ...current.runs.filter((item) => item.id !== result.run.id)].slice(0, 12) }
        : current));
      setSelectedRunId(result.run.id);
      toast.success(`${MODE_LABELS[mode]} report ready`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The agent could not finish.");
      await syncAgent();
    } finally {
      setRunning("");
    }
  };

  return (
    <div className="mq-manager mq-agent">
      <SectionTitle description="Connect your own AI provider once. The agent then checks onboarding, briefs you on the whole backend, drafts guest-relations replies, and can answer guests on your guest page." />

      <div className={`mq-agent-status is-${statusTone}`} role="status">
        <span className="mq-agent-light" aria-hidden="true" />
        <div>
          <b>{statusTitle}</b>
          <p>{statusCopy}</p>
          {connection.lastTestedAt && <small>Last checked {relativeTime(connection.lastTestedAt)}{connection.providerLabel ? ` · ${connection.providerLabel}` : ""}</small>}
        </div>
        {status === "connected" && <span className="mq-agent-status__badge"><CheckCircle2 /> {currentModel?.free ? "Free model" : (currentModel?.label || connection.model)}</span>}
      </div>

      <div className="mq-agent-grid">
        <section className="mq-panel mq-agent-setup">
          <div className="mq-agent-panel-head">
            <span><KeyRound /></span>
            <div><h3>AI provider</h3><p>Your key is encrypted on the server, never shown to the browser again, and never stored in Git.</p></div>
          </div>
          <form className="mq-agent-form" onSubmit={(event) => { event.preventDefault(); void refresh(); }}>
            <label>Provider
              <select value={provider} onChange={(event) => { setProvider(event.target.value as live.AiProviderKey); setApiKey(""); setShowKey(false); }}>
                {PROVIDERS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <p className="mq-agent-help">{providerInfo.help}{" "}{providerInfo.keyUrl && <a href={providerInfo.keyUrl} target="_blank" rel="noreferrer">Get a key <ExternalLink /></a>}</p>
            {provider === "ollama" && (
              <label>Ollama server URL
                <input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://ollama.your-tunnel.example.com" inputMode="url" autoComplete="off" spellCheck={false} />
              </label>
            )}
            <label>{providerInfo.keyLabel}
              <span className="mq-agent-key">
                <input type={showKey ? "text" : "password"} value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={hasSavedKey ? `Saved (${connection.keyHint}) — leave blank to keep it` : providerInfo.placeholder} autoComplete="off" spellCheck={false} />
                <button type="button" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? "Hide key" : "Show key"}>{showKey ? <EyeOff /> : <Eye />}</button>
              </span>
            </label>
            <button type="submit" className="mq-primary-button" disabled={refreshing || testing}>
              {refreshing ? <><Loader2 className="mq-spin" /> Loading live models…</> : <><RefreshCw /> Refresh models</>}
            </button>
            <p className="mq-agent-note"><ShieldCheck /> Refresh models saves these details, fetches the provider's live model list (free models rotate daily), and sends one real test message. The light only turns green when the provider answers.</p>
          </form>
        </section>

        <section className="mq-panel mq-agent-model">
          <div className="mq-agent-panel-head">
            <span><Sparkles /></span>
            <div><h3>Model</h3><p>Pick any model from the live list. Lists change, so refresh whenever you want today's options.</p></div>
          </div>
          {!isSavedProvider ? (
            <p className="mq-agent-placeholder">Click <b>Refresh models</b> to save {providerInfo.short} and load its live model list.</p>
          ) : models.length === 0 ? (
            <p className="mq-agent-placeholder">No models loaded yet. Click <b>Refresh models</b>.</p>
          ) : (
            <>
              <label className="mq-agent-model__select">Choose model
                <select value={models.some((item) => item.id === model) ? model : ""} onChange={(event) => void chooseModel(event.target.value)} disabled={savingModel} aria-label="Choose model">
                  {!models.some((item) => item.id === model) && <option value="">Choose a model…</option>}
                  {models.map((item) => (
                    <option key={item.id} value={item.id}>{item.free ? "Free · " : ""}{item.label}{item.label !== item.id ? ` (${item.id})` : ""}</option>
                  ))}
                </select>
              </label>
              {model && (
                <div className="mq-agent-model__meta">
                  <span>{currentModel?.free ? <b className="mq-agent-free">Free</b> : null}<code>{model}</code></span>
                  {currentModel?.context ? <small>{(currentModel.context / 1000).toFixed(currentModel.context >= 100000 ? 0 : 1)}k context</small> : null}
                </div>
              )}
              <p className="mq-agent-help">
                {connection.modelsFetchedAt ? `List loaded ${relativeTime(connection.modelsFetchedAt)}.` : ""}{" "}
                {connection.modelsStale ? <b>Models rotate daily — refresh to see today's list.</b> : "List is from today."}
              </p>
            </>
          )}
          <div className="mq-agent-model__actions">
            <button type="button" className="mq-secondary-button" onClick={() => void test()} disabled={!isSavedProvider || !connection.model || testing || refreshing}>
              {testing ? <><Loader2 className="mq-spin" /> Testing…</> : <><ShieldCheck /> Test connection</>}
            </button>
            <span>{isSavedProvider && connection.model ? `Using ${connection.model}` : "Refresh first to test"}</span>
          </div>
        </section>
      </div>

      <div className="mq-agent-columns">
        <section className="mq-panel mq-agent-checklist">
          <div className="mq-agent-panel-head">
            <span><CheckCircle2 /></span>
            <div><h3>Onboarding · {doneCount} of {audit.length} done</h3><p>What your workspace still needs. Fix links open the exact screen.</p></div>
          </div>
          <div className="mq-agent-progress" role="progressbar" aria-label="Onboarding progress" aria-valuemin={0} aria-valuemax={Math.max(audit.length, 1)} aria-valuenow={doneCount}><i style={{ width: `${auditPercent}%` }} /></div>
          <ul className="mq-agent-checklist__list">
            {audit.map((item) => (
              <li key={item.id} className={item.done ? "is-done" : ""}>
                {item.done ? <CheckCircle2 /> : <CircleDashed />}
                <div><b>{item.label}</b><small>{item.hint}</small></div>
                {!item.done && <Link to={item.path}>Fix <ArrowRight /></Link>}
              </li>
            ))}
          </ul>
          {audit.length > 0 && doneCount === audit.length && <p className="mq-agent-done"><CheckCircle2 /> Every onboarding step this checklist checks is done.</p>}
        </section>

        <section className="mq-panel mq-agent-guest">
          <div className="mq-agent-panel-head">
            <span><MessageSquareText /></span>
            <div><h3>Guest portal assistant</h3><p>Answers guest questions on your public guest page using only your business info.</p></div>
          </div>
          <div className={`mq-agent-guest__state ${connection.guestAssistantEnabled ? "is-on" : ""}`}>
            {connection.guestAssistantEnabled
              ? <><CheckCircle2 /><div><b>Live on your guest page</b><p>Guests see an Ask button. It answers from your menu, rooms, offers, arrival notes and contact details. It cannot take orders, bookings or payments, and each visitor is rate-limited.</p></div></>
              : <><CircleDashed /><div><b>Off until the light is green</b><p>Connect your provider and get the green light to switch the guest assistant on for guests.</p></div></>}
          </div>
          <a className="mq-secondary-button" href={`/g/${encodeURIComponent(business.slug)}`} target="_blank" rel="noreferrer"><ExternalLink /> Open guest page</a>
        </section>
      </div>

      <section className="mq-panel mq-agent-tasks">
        <div className="mq-agent-panel-head">
          <span><Bot /></span>
          <div><h3>Agent tasks</h3><p>Runs on demand with your connected model. It reads your data and writes a report; it does not change records or message guests.</p></div>
        </div>
        <div className="mq-agent-task-grid">
          {MODES.map(({ id, title, blurb, icon: Icon }) => {
            const ready = status === "connected" && Boolean(connection.model);
            return (
              <article key={id} className="mq-agent-task">
                <span><Icon /></span>
                <div><h4>{title}</h4><p>{blurb}</p></div>
                <button type="button" className="mq-primary-button" disabled={Boolean(running) || !ready} onClick={() => void run(id)}>
                  {running === id ? <><Loader2 className="mq-spin" /> Working…</> : running ? "Busy…" : <>{ready ? "Run task" : "Connect first"}<ArrowRight /></>}
                </button>
              </article>
            );
          })}
        </div>
        {status !== "connected" && <p className="mq-agent-note"><CircleAlert /> Tasks unlock when the connection light is green.</p>}
      </section>

      {activeRun && (
        <section className="mq-panel mq-agent-report" aria-live="polite">
          <header>
            <div>
              <p className="mq-eyebrow">{MODE_LABELS[activeRun.mode] || activeRun.mode}</p>
              <h3>{new Date(activeRun.createdAt).toLocaleString()}</h3>
              <small>{activeRun.provider} · {activeRun.model}</small>
            </div>
          </header>
          <div className="mq-agent-report__body">{activeRun.report}</div>
          {agent.runs.length > 1 && (
            <div className="mq-agent-history">
              <h4>Recent reports</h4>
              <div>
                {agent.runs.map((item) => (
                  <button key={item.id} type="button" className={item.id === activeRun.id ? "is-active" : ""} onClick={() => setSelectedRunId(item.id)}>
                    <span>{MODE_LABELS[item.mode] || item.mode}</span>
                    <small>{relativeTime(item.createdAt)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
