import {
  ApiError, type Env, type Row, all, canManage, first, getBusiness, isTeamMember, json,
  loadPublicWorkspace, loadWorkspace, now, parse, readJson, requireUser, run, sha256, text, uid,
} from "./lib";
import {
  aiProviderLabel, buildOnboardingAudit, chatWithProvider,
  cleanApiKey, decryptAiKey, encryptAiKey, fetchProviderModels, guestAssistantPrompt, isAiProvider,
  keyHint, normalizeOllamaBase, ownerAgentPrompt, pickDefaultModel,
  type AiChatMessage, type AiConnectionConfig, type AiModel, type AiProvider,
} from "./ai";

const STALE_MS = 24 * 60 * 60 * 1000;
const AGENT_MODES = ["overview", "onboarding", "guest_relations"] as const;
type AgentMode = typeof AGENT_MODES[number];
const GUEST_RATE_WINDOW_MS = 30 * 60 * 1000;
const GUEST_RATE_MAX = 12;

export type PublicAiConnection = {
  provider: AiProvider | "";
  providerLabel: string;
  hasKey: boolean;
  keyHint: string;
  baseUrl: string;
  model: string;
  models: AiModel[];
  modelsFetchedAt: string | null;
  modelsStale: boolean;
  status: "unconfigured" | "untested" | "connected" | "failed";
  lastError: string;
  lastTestedAt: string | null;
  updatedAt: string | null;
  guestAssistantEnabled: boolean;
};

async function connectionRow(db: D1Database, businessId: string) {
  return first(db, "SELECT * FROM ai_connections WHERE business_id = ?", businessId);
}

export function publicConnection(row: Row | null): PublicAiConnection {
  const provider = row && isAiProvider(row.provider) ? row.provider : "";
  const storedModels = parse<AiModel[]>(row?.models_json, []);
  const models = Array.isArray(storedModels) ? storedModels.filter((model) => model && typeof model.id === "string") : [];
  const fetchedAt = row?.models_fetched_at || null;
  const rawStatus = text(row?.status);
  const status = !provider ? "unconfigured" : rawStatus === "connected" || rawStatus === "failed" || rawStatus === "untested" ? rawStatus : "untested";
  const model = text(row?.model);
  return {
    provider,
    providerLabel: provider ? aiProviderLabel(provider) : "",
    hasKey: Boolean(text(row?.key_hint)),
    keyHint: text(row?.key_hint),
    baseUrl: text(row?.base_url),
    model,
    models,
    modelsFetchedAt: fetchedAt,
    modelsStale: Boolean(provider) && (!fetchedAt || Date.now() - Date.parse(fetchedAt) > STALE_MS),
    status,
    lastError: text(row?.last_error),
    lastTestedAt: row?.last_tested_at || null,
    updatedAt: row?.updated_at || null,
    guestAssistantEnabled: status === "connected" && Boolean(model),
  };
}

function changedRows(result: unknown) {
  return Number((result as { meta?: { changes?: number } })?.meta?.changes || 0);
}

async function editableBusiness(db: D1Database, env: Env, request: Request, businessId: string) {
  const user = await requireUser(db, env, request);
  if (!await canManage(db, env, user, businessId, "business:edit")) throw new ApiError("You do not have permission to change this workspace.", 403);
  const business = await getBusiness(db, businessId);
  if (!business) throw new ApiError("Business not found.", 404);
  return business;
}

async function configFromRow(env: Env, row: Row | null): Promise<AiConnectionConfig & { version: string }> {
  if (!row || !isAiProvider(row.provider)) throw new ApiError("Choose an AI provider first.", 400);
  const provider = row.provider;
  const apiKey = await decryptAiKey(env, text(row.api_key_cipher));
  if (provider !== "ollama" && !apiKey) throw new ApiError(`Enter your ${aiProviderLabel(provider)} API key first.`, 400);
  return { provider, apiKey, baseUrl: text(row.base_url), model: text(row.model), version: text(row.updated_at) };
}

// Local CPU models (Ollama) can take longer to load and answer than hosted providers.
const isLocal = (config: Pick<AiConnectionConfig, "provider">) => config.provider === "ollama";

function connectionTest(env: Env, config: AiConnectionConfig) {
  // A real provider reply is the only thing that turns the connection light green.
  return chatWithProvider({ ...config }, {
    system: "You are a connection check for a business workspace. Follow the user's instruction exactly.",
    messages: [{ role: "user", content: "Reply with the single word OK." }],
    maxTokens: 512, temperature: 0, timeoutMs: isLocal(config) ? 80000 : 35000,
  });
}

function mapRun(row: Row) {
  return {
    id: row.id,
    mode: row.mode,
    provider: row.provider || "",
    model: row.model || "",
    status: row.status || "ok",
    summary: row.summary || "",
    report: row.report || "",
    createdAt: row.created_at,
  };
}

async function loadAudit(db: D1Database, businessRow: Row) {
  const workspace = await loadWorkspace(db, businessRow);
  return { workspace, audit: buildOnboardingAudit(workspace) };
}

async function saveTestResult(db: D1Database, businessId: string, version: string, ok: boolean, message: string) {
  const result = await run(
    db,
    "UPDATE ai_connections SET status = ?, last_error = ?, last_tested_at = ? WHERE business_id = ? AND updated_at = ?",
    ok ? "connected" : "failed", message.slice(0, 500), now(), businessId, version,
  );
  return changedRows(result) > 0;
}

async function refreshModels(db: D1Database, env: Env, businessId: string, row: Row) {
  const config = await configFromRow(env, row);
  let models: AiModel[];
  try {
    models = await fetchProviderModels(config.provider, config.apiKey, config.baseUrl, isLocal(config) ? 10000 : 25000);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Could not refresh models.";
    await saveTestResult(db, businessId, config.version, false, message);
    throw cause instanceof ApiError ? cause : new ApiError(message, 502);
  }
  const current = text(row.model);
  const model = models.some((entry) => entry.id === current) ? current : pickDefaultModel(config.provider, models);
  let reply = "";
  let testError = "";
  try {
    reply = await connectionTest(env, { ...config, model });
  } catch (cause) {
    testError = cause instanceof Error ? cause.message : "The test message failed.";
  }
  const updated = await run(
    db,
    "UPDATE ai_connections SET models_json = ?, models_fetched_at = ?, model = ?, status = ?, last_error = ?, last_tested_at = ? WHERE business_id = ? AND updated_at = ?",
    JSON.stringify(models), now(), model, testError ? "failed" : "connected", testError.slice(0, 500), now(), businessId, config.version,
  );
  if (!changedRows(updated)) throw new ApiError("Your AI settings changed while the models were loading. Refresh again.", 409);
  if (testError) throw new ApiError(`Models loaded (${models.length}), but the test message failed. ${testError}`, 502);
  return { modelsLoaded: models.length, reply: reply.slice(0, 80) };
}

function cleanMode(value: unknown): AgentMode {
  const mode = text(value);
  if (!(AGENT_MODES as readonly string[]).includes(mode)) throw new ApiError("Choose an agent task first.", 400);
  return mode as AgentMode;
}

function runSummary(report: string) {
  const firstLine = report.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || "Agent report ready.";
  const clean = firstLine.replace(/^#+\s*/, "").replace(/^[-*]\s*/, "");
  return clean.length > 240 ? `${clean.slice(0, 239)}…` : clean;
}

function guestSlug(raw: string) {
  const decoded = decodeURIComponent(raw);
  return decoded === "cayo-coco" || decoded === "cayococo" ? "cayo-coco-island-glamping" : decoded;
}

async function guestAssistantAnswer(db: D1Database, env: Env, request: Request, slug: string) {
  const body = await readJson(request);
  const message = text(body.message).trim();
  if (!message) throw new ApiError("Type a question first.", 400);
  if (message.length > 600) throw new ApiError("Please keep the question under 600 characters.", 400);
  const page = text(body.page).replace(/[^a-z0-9-]/gi, "").slice(0, 40);
  const history: AiChatMessage[] = [];
  if (Array.isArray(body.history)) {
    for (const entry of body.history.slice(-8)) {
      const role = entry?.role === "assistant" ? "assistant" : entry?.role === "user" ? "user" : "";
      const content = text(entry?.content).trim().slice(0, 1200);
      if (role && content) history.push({ role, content });
    }
  }

  const businessRow = await first(db, "SELECT * FROM businesses WHERE slug = ?", slug);
  if (!businessRow) throw new ApiError("This guest page is not available.", 404);
  const workspace = await loadPublicWorkspace(db, env, slug, request);
  if (!workspace) throw new ApiError("This guest page is not available.", 404);

  const row = await connectionRow(db, businessRow.id);
  const connection = publicConnection(row);
  if (!connection.guestAssistantEnabled || !row) {
    if (!connection.provider) throw new ApiError("The guest assistant is not set up yet. Please contact Cayo Coco reception.", 503);
    if (connection.status !== "connected") throw new ApiError("The guest assistant is currently unavailable. Please try again later or contact reception.", 503);
    throw new ApiError("The guest assistant is not switched on for this business yet.", 503);
  }

  // A public page can be shared widely, so allow a small number of questions per network address.
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const rateKey = await sha256(`guest-ai:${slug}:${ip}`);
  const nowMs = Date.now();
  const existing = await first(db, "SELECT count, window_started_at FROM ai_guest_rate WHERE rate_key = ?", rateKey);
  const windowOpen = existing && nowMs - Number(existing.window_started_at || 0) < GUEST_RATE_WINDOW_MS;
  const used = windowOpen ? Number(existing!.count || 0) : 0;
  if (used >= GUEST_RATE_MAX) throw new ApiError("The assistant is taking a short break. Please ask reception or try again a little later.", 429);
  await run(
    db,
    "INSERT INTO ai_guest_rate (rate_key, count, window_started_at) VALUES (?, ?, ?) ON CONFLICT(rate_key) DO UPDATE SET count = excluded.count, window_started_at = excluded.window_started_at",
    rateKey, used + 1, windowOpen ? Number(existing!.window_started_at) : nowMs,
  );

  const config = await configFromRow(env, row);
  const { system: baseSystem } = guestAssistantPrompt(workspace, page);
  const local = isLocal(config);
  // Public guest assistant needs higher timeout because it's accessed over the internet with latency
  const timeoutMs = local ? 90000 : 60000;
  const system = local ? `${baseSystem}\n\nFor this connection, keep the reply under 35 words.` : baseSystem;
  let reply: string;
  try {
    // For smaller models like NVIDIA nemotron, use fewer maxTokens to avoid timeouts
    const maxTokens = local ? 170 : (config.provider === "nvidia" ? 280 : 420);
    reply = await chatWithProvider(config, {
      system,
      messages: [...history, { role: "user", content: message }],
      maxTokens, temperature: 0.45, timeoutMs,
    });
  } catch (cause: unknown) {
    // Log the error for troubleshooting but return a user-friendly message
    if (cause instanceof Error) console.error("Guest assistant failed", cause.message);
    throw new ApiError("The guest assistant is unavailable right now. Please contact reception.", 502);
  }
  return { reply };
}

async function ownerRoutes(db: D1Database, env: Env, request: Request, method: string, businessId: string, parts: string[]) {
  // parts: ["ai"] | ["ai", "refresh"] | ["ai", "test"] | ["ai", "run"]
  const tail = parts.slice(1).join("/");
  const business = await getBusiness(db, businessId);
  if (!business) throw new ApiError("Business not found.", 404);

  if (tail === "" && method === "GET") {
    const user = await requireUser(db, env, request);
    if (!await isTeamMember(db, env, user, businessId)) throw new ApiError("You do not have access to this workspace.", 403);
    const [row, runs, auditData] = await Promise.all([
      connectionRow(db, businessId),
      all(db, "SELECT * FROM ai_runs WHERE business_id = ? ORDER BY created_at DESC LIMIT 12", businessId),
      loadAudit(db, business),
    ]);
    return json({
      connection: publicConnection(row),
      audit: auditData.audit,
      runs: runs.map(mapRun),
    });
  }

  if (tail === "" && method === "PUT") {
    await editableBusiness(db, env, request, businessId);
    const body = await readJson(request);
    const provider = text(body.provider);
    if (!isAiProvider(provider)) throw new ApiError("Choose an AI provider.", 400);
    const existing = await connectionRow(db, businessId);
    const sameProvider = Boolean(existing && existing.provider === provider);
    const keyInput = cleanApiKey(body.apiKey);
    if (provider !== "ollama" && !keyInput && !(sameProvider && text(existing?.api_key_cipher))) {
      throw new ApiError(`Enter your ${aiProviderLabel(provider)} API key.`, 400);
    }
    let cipher = sameProvider ? text(existing?.api_key_cipher) : "";
    let hint = sameProvider ? text(existing?.key_hint) : "";
    if (keyInput) {
      cipher = await encryptAiKey(env, keyInput);
      hint = keyHint(keyInput);
    }
    let baseUrl = "";
    if (provider === "ollama") {
      const raw = text(body.baseUrl).trim() || (sameProvider ? text(existing?.base_url) : "") || "http://127.0.0.1:11434";
      baseUrl = normalizeOllamaBase(raw);
    }
    const providerChanged = !existing || existing.provider !== provider;
    const settingsReset = providerChanged || baseUrl !== text(existing?.base_url) || cipher !== text(existing?.api_key_cipher);
    const previousModels = settingsReset ? [] : parse<AiModel[]>(existing?.models_json, []);
    const requestedModel = text(body.model).trim();
    if (requestedModel.length > 200 || /[\r\n]/.test(requestedModel)) throw new ApiError("That model name is not valid.", 400);
    const model = settingsReset ? "" : requestedModel || text(existing?.model);
    if (model && !previousModels.some((entry) => entry?.id === model)) throw new ApiError("Refresh models and choose one from the list.", 400);
    const configChanged = settingsReset || model !== text(existing?.model);
    const untouched = !configChanged && Boolean(existing);
    const status = untouched ? text(existing?.status) || "untested" : "untested";
    const lastError = untouched ? text(existing?.last_error) : "";
    const lastTestedAt = untouched ? existing?.last_tested_at || null : null;
    const stamp = untouched ? text(existing?.updated_at) || now() : now();
    await run(
      db,
      `INSERT INTO ai_connections (business_id, provider, api_key_cipher, key_hint, base_url, model, models_json, models_fetched_at, status, last_error, last_tested_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(business_id) DO UPDATE SET provider = excluded.provider, api_key_cipher = excluded.api_key_cipher, key_hint = excluded.key_hint,
         base_url = excluded.base_url, model = excluded.model, models_json = excluded.models_json, models_fetched_at = excluded.models_fetched_at,
         status = excluded.status, last_error = excluded.last_error, last_tested_at = excluded.last_tested_at, updated_at = excluded.updated_at`,
      businessId, provider, cipher, hint, baseUrl, model,
      settingsReset ? "[]" : text(existing?.models_json) || "[]",
      settingsReset ? null : existing?.models_fetched_at || null,
      status, lastError, lastTestedAt, stamp,
    );
    const saved = await connectionRow(db, businessId);
    return json({ connection: publicConnection(saved) });
  }

  if (tail === "refresh" && method === "POST") {
    await editableBusiness(db, env, request, businessId);
    const row = await connectionRow(db, businessId);
    if (!row) throw new ApiError("Save your provider and API key first.", 400);
    const result = await refreshModels(db, env, businessId, row);
    return json({ connection: publicConnection(await connectionRow(db, businessId)), ...result });
  }

  if (tail === "test" && method === "POST") {
    await editableBusiness(db, env, request, businessId);
    const row = await connectionRow(db, businessId);
    const config = await configFromRow(env, row);
    if (!config.model) throw new ApiError("Refresh models and choose one from the list first.", 400);
    try {
      const reply = await connectionTest(env, config);
      const saved = await saveTestResult(db, businessId, config.version, true, "");
      if (!saved) throw new ApiError("Your AI settings changed while testing. Test again.", 409);
      return json({ ok: true, reply: reply.slice(0, 80), connection: publicConnection(await connectionRow(db, businessId)) });
    } catch (cause) {
      if (cause instanceof ApiError && cause.message.startsWith("Your AI settings changed")) throw cause;
      const message = cause instanceof Error ? cause.message : "The connection test failed.";
      await saveTestResult(db, businessId, config.version, false, message);
      throw cause instanceof ApiError ? cause : new ApiError(message, 502);
    }
  }

  if (tail === "run" && method === "POST") {
    await editableBusiness(db, env, request, businessId);
    const mode = cleanMode((await readJson(request)).mode);
    const row = await connectionRow(db, businessId);
    const config = await configFromRow(env, row);
    if (!config.model) throw new ApiError("Refresh models and choose one from the list first.", 400);
    const { workspace, audit } = await loadAudit(db, business);
    const { system: baseSystem, prompt } = ownerAgentPrompt(mode, workspace, audit);
    const local = isLocal(config);
    const system = local ? `${baseSystem}\n\nKeep the whole report under 200 words.` : baseSystem;
    let report: string;
    try {
      report = await chatWithProvider(config, {
        system, messages: [{ role: "user", content: prompt }],
        maxTokens: local ? 600 : 1800, temperature: 0.35, timeoutMs: local ? 95000 : 65000,
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The agent could not finish.";
      await saveTestResult(db, businessId, config.version, false, message);
      throw cause instanceof ApiError ? cause : new ApiError(message, 502);
    }
    const saved = await saveTestResult(db, businessId, config.version, true, "");
    if (!saved) throw new ApiError("Your AI settings changed while the agent was working. Run it again.", 409);
    const createdAt = now();
    const runId = uid();
    await run(
      db,
      "INSERT INTO ai_runs (id, business_id, mode, provider, model, status, summary, report, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      runId, businessId, mode, config.provider, config.model, "ok", runSummary(report), report.slice(0, 16000), createdAt,
    );
    await run(
      db,
      "DELETE FROM ai_runs WHERE business_id = ? AND id NOT IN (SELECT id FROM ai_runs WHERE business_id = ? ORDER BY created_at DESC LIMIT 30)",
      businessId, businessId,
    );
    const savedRun = await first(db, "SELECT * FROM ai_runs WHERE id = ?", runId);
    return json({ run: mapRun(savedRun!), connection: publicConnection(await connectionRow(db, businessId)) });
  }

  return null;
}

/**
 * AI connection, owner agent, and guest assistant endpoints.
 * Returns null when the path is not an AI route so the main router can keep going.
 */
export async function handleAiRoutes(env: Env, request: Request, url: URL, method: string, path: string): Promise<Response | null> {
  const ownerMatch = path.match(/^\/api\/businesses\/([^/]+)\/ai(?:\/(refresh|test|run))?$/);
  if (ownerMatch) {
    const businessId = decodeURIComponent(ownerMatch[1]);
    const parts = ["ai", ...(ownerMatch[2] ? [ownerMatch[2]] : [])];
    const response = await ownerRoutes(env.DB, env, request, method, businessId, parts);
    if (response) return response;
  }
  const guestMatch = path.match(/^\/api\/public\/([^/]+)\/assistant$/);
  if (guestMatch && method === "POST") {
    return json(await guestAssistantAnswer(env.DB, env, request, guestSlug(guestMatch[1])));
  }
  return null;
}
