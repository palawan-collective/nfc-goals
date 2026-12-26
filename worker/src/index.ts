import {
  ApiError, type Env, type Row, type User, all, bool, businessPayload, canManage,
  clearSessionCookie, createSession, emptyData, first, getBusiness, getUser, hex,
  isMaster, isTeamMember, json, loadPublicWorkspace, loadWorkspace, mapBooking, mapBusiness,
  mapFeedback, mapInventory, mapLoyalty, mapMenu, mapOrder, mapPaymentMethod, mapPromotion,
  mapRoomType, mapScan, mapStaff, mapTag, mapTemplate, now, paymentPayload, parse, readJson,
  requireUser, run, sessionCookie, sha256, text, uid, userWithKey,
} from "./lib";
import { handleAiRoutes, publicConnection } from "./aiRoutes";
import { activePass, guestPortal, handlePassRoutes } from "./passes";

const SESSION_COOKIE = "merqato_session";
const CAYO_COCO_SLUG = "cayo-coco-island-glamping";
const businessFields = [
  "slug", "name", "category", "location", "tagline", "description", "logo_url",
  "hero_image_url", "accent_color", "heading_font", "body_font", "published",
  "features", "phone", "email", "address", "google_maps_url", "google_review_url",
  "wifi_name", "wifi_password", "facebook_url", "instagram_url", "tripadvisor_url",
  "guest_info", "template_id",
] as const;
const paymentFields = [
  "method_key", "name", "kind", "enabled", "instructions", "payment_url",
  "qr_code_url", "account_name", "account_number", "bank_name", "display_order",
  "configured", "is_placeholder",
] as const;
/** The kinds of photo the dashboard sends, with the ending each gets in storage. */
const photoTypes: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const businessParams = (payload: Row) => businessFields.map((field) => payload[field]);
const paymentParams = (payload: Row) => paymentFields.map((field) => payload[field]);
const placeholders = (count: number) => Array.from({ length: count }, () => "?").join(", ");
const businessInsert = `INSERT INTO businesses (id, ${businessFields.join(",")}, created_by, created_at, updated_at) VALUES (?, ${placeholders(businessFields.length)}, ?, ?, ?)`;
const businessUpdate = `UPDATE businesses SET ${businessFields.map((field) => `${field} = ?`).join(", ")}, updated_at = ? WHERE id = ?`;
const paymentInsert = (db: D1Database, businessId: string, method: Row, index = 0) => {
  const payload = paymentPayload(method, index);
  return db.prepare(`INSERT INTO payment_methods (id, business_id, ${paymentFields.join(",")}) VALUES (?, ?, ${placeholders(paymentFields.length)})`)
    .bind(payload.id, businessId, ...paymentParams(payload));
};

function fromHex(value: string) {
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) bytes[index] = parseInt(value.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}

async function derivePassword(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return new Uint8Array(bits);
}

async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePassword(password, salt, 100000);
  return `pbkdf2$100000$${hex(salt)}$${hex(hash)}`;
}

async function verifyPassword(password: string, stored: string) {
  const [scheme, iterationText, saltText, hashText] = stored.split("$");
  if (scheme !== "pbkdf2" || !saltText || !hashText) return false;
  const iterations = Number(iterationText);
  if (!Number.isFinite(iterations) || iterations < 1) return false;
  const actual = await derivePassword(password, fromHex(saltText), iterations);
  const expected = fromHex(hashText);
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) difference |= actual[index] ^ expected[index];
  return difference === 0;
}

function normalizeEmail(value: unknown) {
  const email = text(value).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError("Enter a valid email address.");
  return email;
}

function validSlug(value: unknown) {
  const slug = text(value).trim().toLowerCase();
  return slug.length >= 3 && slug.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : "";
}

/** Codes are compared without spaces, dashes or case, so COCO-7F2K and coco7f2k are the same code. */
function normalizeAccessCode(value: unknown) {
  return text(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

async function cayoCocoAccessStatus(db: D1Database, env: Env, request: Request) {
  const business = await first(db, "SELECT id, slug, name FROM businesses WHERE slug = ?", CAYO_COCO_SLUG);
  const user = await getUser(db, env, request);
  // Allow access status check without authentication - the frontend handles showing the access code form
  if (!business) return json({ authenticated: false });
  if (!user) return json({ authenticated: false });
  if (!await isTeamMember(db, env, user, business.id)) return json({ authenticated: false });
  return json({ authenticated: true, businessId: business.id, slug: business.slug, name: business.name });
}

async function openCayoCoco(db: D1Database, env: Env, request: Request) {
  const configured = normalizeAccessCode(env.CAYO_COCO_ACCESS_CODE);
  if (configured.length < 4) throw new ApiError("Cayo Coco access is not set up yet. Ask MerQato to finish the setup.", 503);
  const body = await readJson(request);
  const entered = normalizeAccessCode(body.code);

  // A short code is easy to remember, so cap wrong guesses per device address in the database.
  const attemptKey = await sha256("cayo-coco-access:" + (request.headers.get("cf-connecting-ip") || "unknown"));
  const nowMs = Date.now();
  const attempt = await first(db, "SELECT failures, window_started_at, blocked_until FROM access_attempts WHERE attempt_key = ?", attemptKey);
  if (attempt && Number(attempt.blocked_until) > nowMs) throw new ApiError("Too many tries. Wait 15 minutes and try again.", 429);
  if (!entered || await sha256(entered) !== await sha256(configured)) {
    const windowOpen = attempt && Number(attempt.blocked_until) === 0 && nowMs - Number(attempt.window_started_at) < 15 * 60 * 1000;
    const failures = (windowOpen ? Number(attempt.failures) : 0) + 1;
    const windowStartedAt = windowOpen ? Number(attempt.window_started_at) : nowMs;
    const blockedUntil = failures >= 5 ? nowMs + 15 * 60 * 1000 : 0;
    await run(
      db,
      `INSERT INTO access_attempts (attempt_key, failures, window_started_at, blocked_until) VALUES (?, ?, ?, ?)
       ON CONFLICT(attempt_key) DO UPDATE SET failures = excluded.failures, window_started_at = excluded.window_started_at, blocked_until = excluded.blocked_until`,
      attemptKey, failures, windowStartedAt, blockedUntil,
    );
    if (blockedUntil) throw new ApiError("Too many tries. Wait 15 minutes and try again.", 429);
    throw new ApiError("That access code is not right.", 401);
  }
  if (attempt) await run(db, "DELETE FROM access_attempts WHERE attempt_key = ?", attemptKey);

  const business = await first(db, "SELECT id, slug, name FROM businesses WHERE slug = ?", CAYO_COCO_SLUG);
  if (!business) throw new ApiError("Cayo Coco is not loaded yet. Run the Cayo Coco loader first.", 409);
  const owner = await first(
    db,
    "SELECT u.id, u.email, u.name FROM business_members m JOIN users u ON u.id = m.user_id WHERE m.business_id = ? AND m.role = 'owner' AND m.user_id IS NOT NULL ORDER BY m.created_at LIMIT 1",
    business.id,
  );
  if (!owner) throw new ApiError("Cayo Coco has no owner account yet.", 409);
  const user: User = { id: owner.id, email: owner.email, name: owner.name };
  const { token } = await createSession(db, user);
  return json({ ok: true, businessId: business.id, slug: business.slug, name: business.name }, 200, { "set-cookie": sessionCookie(request, token) });
}

function sessionToken(request: Request) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === SESSION_COOKIE) return value.join("=");
  }
  return "";
}

async function claimInvitation(db: D1Database, user: User, token: string) {
  if (!token) throw new ApiError("The invitation token is missing.");
  const invitation = await first(db, "SELECT * FROM invitations WHERE token_hash = ?", await sha256(token));
  if (!invitation) throw new ApiError("This invitation is invalid or has expired.", 400);
  const member = await first(db, "SELECT * FROM business_members WHERE id = ?", invitation.membership_id);
  if (!member) throw new ApiError("The invited workspace membership could not be found.", 404);
  if (invitation.claimed_at) {
    if (member.user_id === user.id) return;
    throw new ApiError("This invitation has already been claimed.", 409);
  }
  if (new Date(invitation.expires_at).getTime() <= Date.now()) throw new ApiError("This invitation is invalid or has expired.", 400);
  if (text(invitation.email).toLowerCase() !== user.email.toLowerCase()) throw new ApiError("This invitation belongs to a different email address.", 403);
  if (member.user_id && member.user_id !== user.id) throw new ApiError("This invitation has already been claimed.", 409);
  await db.batch([
    db.prepare("UPDATE business_members SET user_id = ? WHERE id = ?").bind(user.id, member.id),
    db.prepare("UPDATE invitations SET claimed_at = ? WHERE id = ?").bind(now(), invitation.id),
  ]);
}

async function ownedBusiness(db: D1Database, env: Env, user: User, businessId: string, permission: string) {
  const business = await getBusiness(db, businessId);
  if (!business) throw new ApiError("Business not found.", 404);
  if (!await canManage(db, env, user, businessId, permission)) throw new ApiError("You do not have permission to change this workspace.", 403);
  return business;
}

async function publishedBusiness(db: D1Database, businessId: string) {
  const business = await getBusiness(db, businessId);
  if (!business || !bool(business.published)) throw new ApiError("This business is not available.", 404);
  return business;
}

async function ownerWorkspace(db: D1Database, env: Env, request: Request, url: URL) {
  const user = await getUser(db, env, request);
  if (!user) return json({ data: emptyData(), authenticated: false, businesses: [] });
  const invitationToken = url.searchParams.get("invite") || "";
  if (invitationToken && !user.noLogin) await claimInvitation(db, user, invitationToken);
  // The master admin runs every client's dashboard, others the ones they belong to.
  const master = await isMaster(db, env, user);
  const rows = master
    ? await all(db, "SELECT * FROM businesses ORDER BY created_at")
    : await all(db, "SELECT b.* FROM businesses b JOIN business_members m ON m.business_id = b.id WHERE m.user_id = ? ORDER BY m.created_at", user.id);
  const requested = url.searchParams.get("business") || "";
  const selected = rows.find((row) => row.id === requested) || rows[0];
  const data = selected ? await loadWorkspace(db, selected) : emptyData();
  return json({ data, authenticated: true, user: { ...user, master }, businesses: rows.map(mapBusiness) });
}

async function createBusiness(db: D1Database, env: Env, request: Request) {
  const user = await requireUser(db, env, request);
  const body = await readJson(request);
  const input = body.business || body;
  const payload = businessPayload(input);
  if (!payload.name || !payload.category || !validSlug(payload.slug)) throw new ApiError("Business name, category and a valid permanent URL are required.");
  if (await first(db, "SELECT id FROM businesses WHERE slug = ?", payload.slug)) throw new ApiError("That permanent URL is already taken.", 409);
  const businessId = text(input.id) || uid();
  const timestamp = now();
  const memberId = uid();
  const methods = Array.isArray(body.paymentMethods) ? body.paymentMethods : Array.isArray(input.paymentMethods) ? input.paymentMethods : [];
  const statements = [
    db.prepare(businessInsert).bind(businessId, ...businessParams(payload), user.id, timestamp, timestamp),
    db.prepare("INSERT INTO business_members (id, business_id, user_id, name, email, role, permissions, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(memberId, businessId, user.id, user.name, user.email, "owner", JSON.stringify(["*"]), timestamp),
  ];
  methods.forEach((method: Row, index: number) => {
    const payloadMethod = paymentPayload(method, index);
    if (bool(payloadMethod.enabled) && (!bool(payloadMethod.configured) || bool(payloadMethod.is_placeholder))) {
      throw new ApiError(`${payloadMethod.name} needs a complete payment destination, or disable it.`);
    }
    if (payloadMethod.payment_url && !/^https:\/\//i.test(payloadMethod.payment_url)) throw new ApiError("Payment links must use HTTPS.");
    statements.push(paymentInsert(db, businessId, method, index));
  });
  await db.batch(statements);
  const created = await getBusiness(db, businessId);
  const workspace = await loadWorkspace(db, created!);
  return json({ business: workspace.business }, 201);
}

async function masterWorkspace(db: D1Database, env: Env, request: Request) {
  const user = await getUser(db, env, request);
  if (!user) return json({ authenticated: false, master: false, businesses: [], templates: [] });
  if (!await isMaster(db, env, user)) return json({ authenticated: true, master: false, user, businesses: [], templates: [] });
  const [businessRows, templateRows] = await Promise.all([
    all(db, "SELECT * FROM businesses ORDER BY created_at DESC"),
    all(db, "SELECT * FROM templates ORDER BY name"),
  ]);
  return json({ authenticated: true, master: true, user, businesses: businessRows.map(mapBusiness), templates: templateRows.map(mapTemplate) });
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  if (path === "/api/health" && method === "GET") return json({ ok: true });
  if (path === "/api/session" && method === "GET") {
    const user = await getUser(env.DB, env, request);
    return json({ session: user ? { user } : null });
  }
  if (path === "/api/access/cayo-coco" && method === "GET") return cayoCocoAccessStatus(env.DB, env, request);
  if (path === "/api/access/cayo-coco" && method === "POST") return openCayoCoco(env.DB, env, request);
  if (path === "/api/auth/signup" && method === "POST") {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const name = text(body.name).trim();
    const password = text(body.password);
    if (!name) throw new ApiError("Enter your name.");
    if (password.length < 8) throw new ApiError("Use a password with at least 8 characters.");
    if (await first(env.DB, "SELECT id FROM users WHERE email = ?", email)) throw new ApiError("An account with this email already exists.", 409);
    const user: User = { id: uid(), email, name };
    await run(env.DB, "INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)", user.id, email, name, await hashPassword(password), now());
    const { token, session } = await createSession(env.DB, user);
    return json({ session }, 201, { "set-cookie": sessionCookie(request, token) });
  }
  if (path === "/api/auth/signin" && method === "POST") {
    const body = await readJson(request);
    const email = normalizeEmail(body.email);
    const account = await first(env.DB, "SELECT * FROM users WHERE email = ?", email);
    if (!account || !await verifyPassword(text(body.password), account.password_hash)) throw new ApiError("Email or password is incorrect.", 401);
    const user: User = { id: account.id, email: account.email, name: account.name };
    const { token, session } = await createSession(env.DB, user);
    return json({ session }, 200, { "set-cookie": sessionCookie(request, token) });
  }
  if (path === "/api/auth/signout" && method === "POST") {
    const token = sessionToken(request);
    if (token) await run(env.DB, "DELETE FROM sessions WHERE token_hash = ?", await sha256(token));
    return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(request) });
  }
  const linkMatch = path.match(/^\/api\/open\/(\w+)$/);
  if (linkMatch && method === "GET") {
    // A link that signs in by itself, made by scripts/load-cayo-coco.mjs. Every browser that opens it gets a session of its own, so signing out leaves the link working.
    const user = await userWithKey(env.DB, linkMatch[1]);
    const headers = new Headers({ location: "/dashboard" });
    if (user) headers.set("set-cookie", sessionCookie(request, (await createSession(env.DB, user)).token));
    return new Response(null, { status: 302, headers });
  }
  if (path === "/api/slug-available" && method === "GET") {
    const slug = validSlug(url.searchParams.get("slug"));
    const exists = slug ? await first(env.DB, "SELECT id FROM businesses WHERE slug = ?", slug) : null;
    return json({ available: Boolean(slug && !exists) });
  }
  const publicMatch = path.match(/^\/api\/public\/([^/]+)$/);
  if (publicMatch && method === "GET") {
    const publicSlug = decodeURIComponent(publicMatch[1]);
    const slug = publicSlug === "cayo-coco" || publicSlug === "cayococo" ? CAYO_COCO_SLUG : publicSlug;
    const data = await loadPublicWorkspace(env.DB, env, slug, request);
    let assistantEnabled = false;
    if (data?.business) {
      const aiRow = await first(env.DB, "SELECT * FROM ai_connections WHERE business_id = ?", data.business.id);
      assistantEnabled = publicConnection(aiRow).guestAssistantEnabled;
    }
    const guest = data?.business ? await guestPortal(env.DB, request, data.business.id) : null;
    return json({ data, assistant: { enabled: assistantEnabled }, guest });
  }
  if (path === "/api/owner" && method === "GET") return ownerWorkspace(env.DB, env, request, url);
  if (path === "/api/activity" && method === "GET") {
    // An open dashboard asks this every few seconds, so it reads one row per table and no more.
    const user = await requireUser(env.DB, env, request);
    const businessId = url.searchParams.get("business") || "";
    if (!await isTeamMember(env.DB, env, user, businessId)) throw new ApiError("You do not have access to this workspace.", 403);
    const newest = (table: string) => first(env.DB, `SELECT created_at FROM ${table} WHERE business_id = ? ORDER BY created_at DESC LIMIT 1`, businessId);
    const [orders, bookings, feedback] = await Promise.all([newest("orders"), newest("bookings"), newest("feedback")]);
    return json({ orders: orders?.created_at ?? null, bookings: bookings?.created_at ?? null, feedback: feedback?.created_at ?? null });
  }
  if (path === "/api/files" && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const businessId = url.searchParams.get("business") || "";
    if (!await isTeamMember(env.DB, env, user, businessId)) throw new ApiError("You do not have access to this workspace.", 403);
    const type = request.headers.get("content-type") || "";
    if (!photoTypes[type]) throw new ApiError("Choose a JPEG, PNG or WebP photo.");
    if (!env.FILES) throw new ApiError("Photo storage is not set up on this site.", 501);
    const photo = await request.arrayBuffer();
    if (!photo.byteLength || photo.byteLength > 5 * 1024 * 1024) throw new ApiError("Choose a photo of up to 5 MB.");
    const key = `${businessId}/${uid()}.${photoTypes[type]}`;
    await env.FILES.put(key, photo, { httpMetadata: { contentType: type } });
    return json({ url: `/api/files/${key}` }, 201);
  }
  const photoMatch = path.match(/^\/api\/files\/([\w-]+\/[\w-]+\.\w+)$/);
  if (photoMatch && method === "GET") {
    const photo = await env.FILES?.get(photoMatch[1]);
    if (!photo) throw new ApiError("Photo not found.", 404);
    // A changed photo gets a new address, so browsers may keep this one.
    return new Response(photo.body, { headers: { "content-type": photo.httpMetadata?.contentType || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
  }
  if (path === "/api/master" && method === "GET") return masterWorkspace(env.DB, env, request);
  if (path === "/api/businesses" && method === "POST") return createBusiness(env.DB, env, request);

  const businessMatch = path.match(/^\/api\/businesses\/([^/]+)$/);
  if (businessMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const id = decodeURIComponent(businessMatch[1]);
    await ownedBusiness(env.DB, env, user, id, "business:edit");
    const body = await readJson(request);
    const payload = businessPayload(body.business || body);
    if (!payload.name || !validSlug(payload.slug)) throw new ApiError("Business name and a valid permanent URL are required.");
    const duplicate = await first(env.DB, "SELECT id FROM businesses WHERE slug = ? AND id != ?", payload.slug, id);
    if (duplicate) throw new ApiError("That permanent URL is already taken.", 409);
    await run(env.DB, businessUpdate, ...businessParams(payload), now(), id);
    const workspace = await loadWorkspace(env.DB, (await getBusiness(env.DB, id))!);
    return json({ business: workspace.business });
  }
  const paymentMatch = path.match(/^\/api\/businesses\/([^/]+)\/payment-methods$/);
  if (paymentMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const id = decodeURIComponent(paymentMatch[1]);
    await ownedBusiness(env.DB, env, user, id, "payments:edit");
    const body = await readJson(request);
    const methods = Array.isArray(body.methods) ? body.methods : [];
    const statements = [env.DB.prepare("DELETE FROM payment_methods WHERE business_id = ?").bind(id)];
    methods.forEach((method: Row, index: number) => {
      const payload = paymentPayload(method, index);
      if (bool(payload.enabled) && (!bool(payload.configured) || bool(payload.is_placeholder))) throw new ApiError(`${payload.name} needs a complete payment destination, or disable it.`);
      if (payload.payment_url && !/^https:\/\//i.test(payload.payment_url)) throw new ApiError("Payment links must use HTTPS.");
      statements.push(paymentInsert(env.DB, id, method, index));
    });
    await env.DB.batch(statements);
    return json({ ok: true });
  }

  const menuMatch = path.match(/^\/api\/menu\/([^/]+)$/);
  if (menuMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const item = body.item || body;
    const businessId = text(item.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "menu:edit");
    const id = text(item.id) || uid();
    const existing = await first(env.DB, "SELECT business_id FROM menu_items WHERE id = ?", id);
    if (existing && existing.business_id !== businessId) throw new ApiError("This menu item belongs to another workspace.", 403);
    const cost = typeof item.cost === "number" && item.cost >= 0 ? item.cost : null;
    const values = [id, businessId, text(item.category), text(item.name), text(item.description), Number(item.price || 0), cost, text(item.imageUrl), bool(item.available) ? 1 : 0, bool(item.special) ? 1 : 0, Number(item.displayOrder || 0)];
    await run(env.DB, `INSERT INTO menu_items (id, business_id, category, name, description, price, cost, image_url, available, special, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET category=excluded.category, name=excluded.name, description=excluded.description, price=excluded.price, cost=excluded.cost, image_url=excluded.image_url, available=excluded.available, special=excluded.special, display_order=excluded.display_order`, ...values);
    return json({ item: mapMenu(await first(env.DB, "SELECT * FROM menu_items WHERE id = ?", id)) });
  }

  if (path === "/api/orders" && method === "POST") {
    const body = await readJson(request);
    const businessId = text(body.businessId);
    const input = body.input || body;
    await publishedBusiness(env.DB, businessId);
    const requested = Array.isArray(input.items) ? input.items : [];
    if (!requested.length || requested.some((item: Row) => !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 100)) throw new ApiError("Your order contains an invalid quantity.");
    const ids = requested.map((item: Row) => text(item.menuItemId));
    const catalogue = await all(env.DB, `SELECT * FROM menu_items WHERE business_id = ? AND id IN (${placeholders(ids.length)})`, businessId, ...ids);
    const byId = new Map(catalogue.map((item) => [item.id, item]));
    if (ids.some((id: string) => !byId.has(id))) throw new ApiError("One of the selected items is no longer available.");
    if (ids.some((id: string) => !bool((byId.get(id) as Row).available))) throw new ApiError("One of the selected items is currently unavailable.");
    const items = requested.map((item: Row) => {
      const catalogueItem = byId.get(text(item.menuItemId)) as Row;
      return { menuItemId: catalogueItem.id, name: catalogueItem.name, category: catalogueItem.category, price: Number(catalogueItem.price), quantity: Number(item.quantity) };
    });
    // The team's copy also has what each item cost. The guest's answer below does not.
    const stored = items.map((item) => ({ ...item, cost: (byId.get(item.menuItemId) as Row).cost ?? undefined }));
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const pass = await activePass(env.DB, request, businessId);
    if (pass?.settled_at) throw new ApiError("This room's tab is already settled. Ask reception before adding new charges.", 409);
    const id = uid();
    const timestamp = now();
    const reference = `MQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    const channel = input.channel === "nfc" ? "nfc" : "qr";
    await run(env.DB, "INSERT INTO orders (id, business_id, reference, customer_name, customer_phone, items, total, payment_method, payment_status, order_status, category, channel, room_number, note, guest_pass_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, businessId, reference, text(input.customerName).trim() || text(pass?.guest_name), text(input.customerPhone).trim(), JSON.stringify(stored), total, text(input.paymentMethod) || "Cash at counter", "pending", "pending", text(input.category) || null, channel, text(input.roomNumber).trim() || text(pass?.room_label) || null, text(input.note).trim() || null, pass?.id || null, timestamp, timestamp);
    return json({ order: { ...mapOrder((await first(env.DB, "SELECT * FROM orders WHERE id = ?", id))!), items } }, 201);
  }
  if (path === "/api/charges" && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const businessId = text(body.businessId);
    const input = body.input || body;
    await ownedBusiness(env.DB, env, user, businessId, "orders:manage");
    const customerName = text(input.customerName).trim();
    const customerPhone = text(input.customerPhone).trim();
    if (!customerName || !customerPhone) throw new ApiError("Add guest name and phone or room contact.");
    const requested = Array.isArray(input.items) ? input.items : [];
    if (!requested.length) throw new ApiError("Add at least one item to the charge.");
    const items = requested.map((item: Row) => {
      const name = text(item.name).trim();
      const quantity = Number(item.quantity);
      const price = Number(item.price);
      if (!name || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || !Number.isFinite(price) || price < 0) {
        throw new ApiError("Each charge line needs a description, quantity (1-100), and non-negative price.");
      }
      const line: Row = { menuItemId: text(item.menuItemId) || `custom-${uid().slice(0, 8)}`, name, price, quantity };
      if (item.cost !== undefined && item.cost !== null && Number.isFinite(Number(item.cost)) && Number(item.cost) >= 0) line.cost = Number(item.cost);
      if (text(item.category).trim()) line.category = text(item.category).trim();
      return line;
    });
    const total = items.reduce((sum: number, item: Row) => sum + item.price * item.quantity, 0);
    const id = uid();
    const timestamp = now();
    const paid = bool(input.paid);
    const reference = `CHG-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const channel = input.channel === "qr" || input.channel === "nfc" ? input.channel : "front-desk";
    await run(
      env.DB,
      "INSERT INTO orders (id, business_id, reference, customer_name, customer_phone, items, total, payment_method, payment_status, order_status, payment_reference, paid_at, category, channel, room_number, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, businessId, reference, customerName, customerPhone, JSON.stringify(items), total,
      text(input.paymentMethod) || "Cash",
      paid ? "paid" : "pending",
      paid ? "completed" : "confirmed",
      paid ? "Recorded at front desk" : null,
      paid ? timestamp : null,
      text(input.category).trim() || items[0]?.category || null,
      channel,
      text(input.roomNumber).trim() || null,
      text(input.note).trim() || null,
      timestamp,
      timestamp,
    );
    return json({ order: mapOrder(await first(env.DB, "SELECT * FROM orders WHERE id = ?", id)) }, 201);
  }
  const orderStatusMatch = path.match(/^\/api\/orders\/([^/]+)\/status$/);
  if (orderStatusMatch && method === "PATCH") {
    const user = await requireUser(env.DB, env, request);
    const order = await first(env.DB, "SELECT * FROM orders WHERE id = ?", decodeURIComponent(orderStatusMatch[1]));
    if (!order) throw new ApiError("Order not found.", 404);
    await ownedBusiness(env.DB, env, user, order.business_id, "orders:manage");
    const body = await readJson(request);
    const status = text(body.orderStatus);
    if (!["pending", "confirmed", "preparing", "ready", "completed", "cancelled"].includes(status)) throw new ApiError("Invalid order status.");
    await run(env.DB, "UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?", status, now(), order.id);
    return json({ ok: true });
  }
  const orderMarkPaidMatch = path.match(/^\/api\/orders\/([^/]+)\/mark-paid$/);
  if (orderMarkPaidMatch && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const order = await first(env.DB, "SELECT * FROM orders WHERE id = ?", decodeURIComponent(orderMarkPaidMatch[1]));
    if (!order) throw new ApiError("Order not found.", 404);
    await ownedBusiness(env.DB, env, user, order.business_id, "orders:manage");
    if (order.order_status === "cancelled") throw new ApiError("Cancelled orders cannot be marked as paid.");
    if (order.payment_status === "refunded") throw new ApiError("Refunded orders cannot be marked as paid.");
    if (order.payment_status === "paid") throw new ApiError("This order is already marked as paid.", 409);
    const body = await readJson(request);
    const timestamp = now();
    const reference = text(body.reference).trim() || order.payment_reference || null;
    await run(env.DB, "UPDATE orders SET payment_status = 'paid', paid_at = ?, payment_reference = ?, updated_at = ? WHERE id = ?", timestamp, reference, timestamp, order.id);
    return json({ ok: true });
  }
  const orderRefundMatch = path.match(/^\/api\/orders\/([^/]+)\/refund$/);
  if (orderRefundMatch && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const order = await first(env.DB, "SELECT * FROM orders WHERE id = ?", decodeURIComponent(orderRefundMatch[1]));
    if (!order) throw new ApiError("Order not found.", 404);
    await ownedBusiness(env.DB, env, user, order.business_id, "orders:manage");
    if (order.payment_status !== "paid") throw new ApiError("Only paid orders can be refunded.");
    const timestamp = now();
    await run(env.DB, "UPDATE orders SET payment_status = 'refunded', refunded_at = ?, refunded_amount = ?, order_status = 'cancelled', updated_at = ? WHERE id = ?", timestamp, Number(order.total || 0), timestamp, order.id);
    return json({ ok: true });
  }
  const paymentVerificationMatch = path.match(/^\/api\/orders\/([^/]+)\/payment-verification$/);
  if (paymentVerificationMatch && method === "POST") {
    const order = await first(env.DB, "SELECT * FROM orders WHERE id = ?", decodeURIComponent(paymentVerificationMatch[1]));
    if (!order) throw new ApiError("Order not found.", 404);
    if (order.payment_status !== "pending") throw new ApiError("This order has already been submitted or paid.", 409);
    const body = await readJson(request);
    const reference = text(body.reference).trim();
    if (!reference) throw new ApiError("Enter your payment reference.");
    const alreadyUsed = await first(env.DB, "SELECT id FROM orders WHERE business_id = ? AND payment_reference = ?", order.business_id, reference);
    if (alreadyUsed) throw new ApiError("That payment reference has already been used. Check for a double payment.", 409);
    await run(env.DB, "UPDATE orders SET payment_status = 'pending_verification', payment_reference = ?, payment_note = ?, updated_at = ? WHERE id = ?", reference, text(body.note).trim(), now(), order.id);
    return json({ ok: true });
  }

  if (path === "/api/bookings" && method === "POST") {
    const body = await readJson(request);
    const businessId = text(body.businessId);
    const input = body.input || body;
    await publishedBusiness(env.DB, businessId);
    const guests = Number(input.guests || 1);
    if (!text(input.service).trim() || !text(input.guestName).trim() || !text(input.phone).trim() || guests < 1 || guests > 44) throw new ApiError("Complete the booking details.");
    const pass = await activePass(env.DB, request, businessId);
    const id = uid();
    await run(env.DB, "INSERT INTO bookings (id, business_id, service, guest_name, phone, requested_date, requested_time, guests, notes, status, guest_pass_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, businessId, text(input.service), text(input.guestName).trim() || text(pass?.guest_name), text(input.phone), text(input.requestedDate), text(input.requestedTime), guests, text(input.notes), "pending", pass?.id || null, now());
    return json({ booking: mapBooking(await first(env.DB, "SELECT * FROM bookings WHERE id = ?", id)) }, 201);
  }
  const bookingStatusMatch = path.match(/^\/api\/bookings\/([^/]+)\/status$/);
  if (bookingStatusMatch && method === "PATCH") {
    const user = await requireUser(env.DB, env, request);
    const booking = await first(env.DB, "SELECT * FROM bookings WHERE id = ?", decodeURIComponent(bookingStatusMatch[1]));
    if (!booking) throw new ApiError("Booking not found.", 404);
    await ownedBusiness(env.DB, env, user, booking.business_id, "bookings:manage");
    const body = await readJson(request);
    const status = text(body.status);
    if (!["pending", "confirmed", "completed", "cancelled"].includes(status)) throw new ApiError("Invalid booking status.");
    await run(env.DB, "UPDATE bookings SET status = ? WHERE id = ?", status, booking.id);
    return json({ ok: true });
  }

  if (path === "/api/feedback" && method === "POST") {
    const body = await readJson(request);
    const businessId = text(body.businessId);
    const input = body.input || body;
    await publishedBusiness(env.DB, businessId);
    const rating = Number(input.rating);
    if (!text(input.name).trim() || !text(input.message).trim() || rating < 1 || rating > 5) throw new ApiError("Complete your feedback.");
    const id = uid();
    await run(env.DB, "INSERT INTO feedback (id, business_id, name, rating, message, is_private, status, created_at) VALUES (?, ?, ?, ?, ?, 1, 'new', ?)", id, businessId, text(input.name), rating, text(input.message), now());
    return json({ feedback: mapFeedback(await first(env.DB, "SELECT * FROM feedback WHERE id = ?", id)) }, 201);
  }
  const feedbackStatusMatch = path.match(/^\/api\/feedback\/([^/]+)\/status$/);
  if (feedbackStatusMatch && method === "PATCH") {
    const user = await requireUser(env.DB, env, request);
    const item = await first(env.DB, "SELECT * FROM feedback WHERE id = ?", decodeURIComponent(feedbackStatusMatch[1]));
    if (!item) throw new ApiError("Feedback not found.", 404);
    await ownedBusiness(env.DB, env, user, item.business_id, "feedback:manage");
    const body = await readJson(request);
    const status = text(body.status);
    if (!["new", "read", "replied"].includes(status)) throw new ApiError("Invalid feedback status.");
    await run(env.DB, "UPDATE feedback SET status = ? WHERE id = ?", status, item.id);
    return json({ ok: true });
  }

  if (path === "/api/scans" && method === "POST") {
    const body = await readJson(request);
    const businessId = text(body.businessId);
    const tagKey = text(body.tagKey) || null;
    const source = body.source === "nfc" ? "nfc" : "qr";
    await publishedBusiness(env.DB, businessId);
    let tag: Row | null = null;
    if (tagKey) {
      tag = await first(env.DB, "SELECT * FROM qr_tags WHERE business_id = ? AND tag_key = ?", businessId, tagKey);
      if (!tag || !bool(tag.active)) throw new ApiError("This QR/NFC display is not active.");
    }
    const id = uid();
    const timestamp = now();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO scan_events (id, business_id, tag_id, tag_key, source, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(id, businessId, tag?.id || null, tagKey, source, timestamp),
      ...(tag ? [env.DB.prepare("UPDATE qr_tags SET scan_count = scan_count + 1 WHERE id = ?").bind(tag.id)] : []),
    ]);
    return json({ scan: mapScan(await first(env.DB, "SELECT * FROM scan_events WHERE id = ?", id)) }, 201);
  }

  const promotionMatch = path.match(/^\/api\/promotions\/([^/]+)$/);
  if (promotionMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const promotion = body.promotion || body;
    const businessId = text(promotion.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "promotions:manage");
    const id = text(promotion.id) || decodeURIComponent(promotionMatch[1]) || uid();
    const existing = await first(env.DB, "SELECT business_id FROM promotions WHERE id = ?", id);
    if (existing && existing.business_id !== businessId) throw new ApiError("This promotion belongs to another workspace.", 403);
    await run(env.DB, `INSERT INTO promotions (id, business_id, title, description, image_url, active, start_date, end_date, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description, image_url=excluded.image_url, active=excluded.active, start_date=excluded.start_date, end_date=excluded.end_date, display_order=excluded.display_order`, id, businessId, text(promotion.title), text(promotion.description), text(promotion.imageUrl), bool(promotion.active) ? 1 : 0, text(promotion.startDate) || null, text(promotion.endDate) || null, Number(promotion.displayOrder || 0));
    return json({ promotion: mapPromotion(await first(env.DB, "SELECT * FROM promotions WHERE id = ?", id)) });
  }
  const tagMatch = path.match(/^\/api\/tags\/([^/]+)$/);
  if (tagMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const tag = body.tag || body;
    const businessId = text(tag.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "tags:manage");
    const id = text(tag.id) || decodeURIComponent(tagMatch[1]) || uid();
    const existing = await first(env.DB, "SELECT business_id FROM qr_tags WHERE id = ?", id);
    if (existing && existing.business_id !== businessId) throw new ApiError("This display belongs to another workspace.", 403);
    const tagKey = text(tag.tagKey).toLowerCase();
    if (!tagKey) throw new ApiError("Enter a tag key.");
    await run(env.DB, `INSERT INTO qr_tags (id, business_id, label, location, tag_key, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET label=excluded.label, location=excluded.location, tag_key=excluded.tag_key, active=excluded.active`, id, businessId, text(tag.label), text(tag.location), tagKey, bool(tag.active) ? 1 : 0, now());
    return json({ tag: mapTag(await first(env.DB, "SELECT * FROM qr_tags WHERE id = ?", id)) });
  }

  if (path === "/api/invitations" && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const member = body.member || body;
    const businessId = text(member.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "staff:invite");
    const email = normalizeEmail(member.email);
    const name = text(member.name).trim();
    const role = ["owner", "manager", "staff"].includes(text(member.role)) ? text(member.role) : "staff";
    if (!name) throw new ApiError("Enter the staff member's name.");
    const requestedPermissions = Array.isArray(member.permissions)
      ? member.permissions.filter((permission: unknown): permission is string => typeof permission === "string")
      : [];
    const inviter = await first(env.DB, "SELECT role, permissions FROM business_members WHERE business_id = ? AND user_id = ?", businessId, user.id);
    const inviterIsOwner = inviter?.role === "owner" || await isMaster(env.DB, env, user);
    if ((role === "owner" || requestedPermissions.includes("*")) && !inviterIsOwner) {
      throw new ApiError("Only a workspace owner can grant owner or unrestricted access.", 403);
    }
    if (!inviterIsOwner) {
      const inviterPermissions = parse<string[]>(inviter?.permissions, []);
      if (requestedPermissions.some((permission) => !inviterPermissions.includes(permission))) {
        throw new ApiError("You cannot grant permissions you do not have.", 403);
      }
    }
    if (await first(env.DB, "SELECT id FROM business_members WHERE business_id = ? AND email = ?", businessId, email)) throw new ApiError("This email already has a workspace membership.", 409);
    const memberId = uid();
    const invitationId = uid();
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const timestamp = now();
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO business_members (id, business_id, user_id, name, email, role, permissions, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)").bind(memberId, businessId, name, email, role, JSON.stringify(requestedPermissions), timestamp),
      env.DB.prepare("INSERT INTO invitations (id, membership_id, business_id, email, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(invitationId, memberId, businessId, email, await sha256(token), expires, timestamp),
    ]);
    return json({ member: mapStaff(await first(env.DB, "SELECT * FROM business_members WHERE id = ?", memberId)), token }, 201);
  }
  if (path === "/api/invitations/claim" && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    await claimInvitation(env.DB, user, text(body.token));
    return json({ ok: true });
  }

  const loyaltyMatch = path.match(/^\/api\/loyalty\/([^/]+)$/);
  if (loyaltyMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const member = body.member || body;
    const businessId = text(member.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "loyalty:manage");
    const id = decodeURIComponent(loyaltyMatch[1]);
    const existing = await first(env.DB, "SELECT business_id FROM loyalty_members WHERE id = ?", id);
    if (existing && existing.business_id !== businessId) throw new ApiError("This loyalty member belongs to another workspace.", 403);
    const name = text(member.name).trim();
    const phone = text(member.phone).trim();
    const rewardCode = text(member.rewardCode).trim();
    if (!name || !phone || !rewardCode) throw new ApiError("Add the guest's name and phone number.");
    if (await first(env.DB, "SELECT id FROM loyalty_members WHERE business_id = ? AND phone = ? AND id != ?", businessId, phone, id)) throw new ApiError("This phone number already has a loyalty card.", 409);
    await run(
      env.DB,
      `INSERT INTO loyalty_members (id, business_id, name, phone, stamps, reward_code, active, created_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone, active=excluded.active`,
      id, businessId, name, phone, rewardCode, bool(member.active) ? 1 : 0, now(),
    );
    return json({ member: mapLoyalty(await first(env.DB, "SELECT * FROM loyalty_members WHERE id = ?", id)) });
  }
  if (loyaltyMatch && method === "PATCH") {
    const user = await requireUser(env.DB, env, request);
    const item = await first(env.DB, "SELECT * FROM loyalty_members WHERE id = ?", decodeURIComponent(loyaltyMatch[1]));
    if (!item) throw new ApiError("Loyalty member not found.", 404);
    await ownedBusiness(env.DB, env, user, item.business_id, "loyalty:manage");
    const body = await readJson(request);
    const stamps = Number(body.stamps);
    if (!Number.isInteger(stamps) || stamps < 0) throw new ApiError("Stamps must be a non-negative whole number.");
    await run(env.DB, "UPDATE loyalty_members SET stamps = ? WHERE id = ?", stamps, item.id);
    return json({ ok: true });
  }

  const inventoryMatch = path.match(/^\/api\/inventory\/([^/]+)$/);
  if (inventoryMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const item = body.item || body;
    const businessId = text(item.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "business:edit");
    const id = text(item.id) || decodeURIComponent(inventoryMatch[1]) || uid();
    const existing = await first(env.DB, "SELECT business_id FROM inventory_items WHERE id = ?", id);
    if (existing && existing.business_id !== businessId) throw new ApiError("This stock item belongs to another workspace.", 403);
    const name = text(item.name).trim();
    const quantity = Number(item.quantity);
    const reorderLevel = Number(item.reorderLevel);
    const unitCost = Number(item.unitCost);
    if (!name) throw new ApiError("Add a name for this stock item.");
    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(reorderLevel) || reorderLevel < 0 || !Number.isFinite(unitCost) || unitCost < 0) {
      throw new ApiError("Stock quantities and costs cannot be negative.");
    }
    const timestamp = now();
    await run(
      env.DB,
      `INSERT INTO inventory_items (id, business_id, name, category, unit, quantity, reorder_level, unit_cost, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, category=excluded.category, unit=excluded.unit, quantity=excluded.quantity, reorder_level=excluded.reorder_level, unit_cost=excluded.unit_cost, updated_at=excluded.updated_at`,
      id, businessId, name, text(item.category).trim() || "General", text(item.unit).trim() || "units",
      Math.round(quantity), Math.max(0, Math.round(reorderLevel)), unitCost, timestamp, timestamp,
    );
    return json({ item: mapInventory(await first(env.DB, "SELECT * FROM inventory_items WHERE id = ?", id)) });
  }

  const roomMatch = path.match(/^\/api\/rooms\/([^/]+)$/);
  if (roomMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    const room = body.room || body;
    const businessId = text(room.businessId);
    await ownedBusiness(env.DB, env, user, businessId, "business:edit");
    const id = text(room.id) || decodeURIComponent(roomMatch[1]) || uid();
    const existing = await first(env.DB, "SELECT business_id FROM room_types WHERE id = ?", id);
    if (existing && existing.business_id !== businessId) throw new ApiError("This room type belongs to another workspace.", 403);
    const name = text(room.name).trim();
    const units = Number(room.units);
    const nightlyRate = Number(room.nightlyRate);
    const nightlyCost = Number(room.nightlyCost);
    if (!name) throw new ApiError("Add a name for this room type.");
    if (!Number.isFinite(units) || units < 1 || !Number.isFinite(nightlyRate) || nightlyRate < 0 || !Number.isFinite(nightlyCost) || nightlyCost < 0) {
      throw new ApiError("Room units must be at least 1 and rates cannot be negative.");
    }
    const timestamp = now();
    await run(
      env.DB,
      `INSERT INTO room_types (id, business_id, name, units, nightly_rate, nightly_cost, description, image_url, highlight, details, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, units=excluded.units, nightly_rate=excluded.nightly_rate, nightly_cost=excluded.nightly_cost,
         description=excluded.description, image_url=excluded.image_url, highlight=excluded.highlight, details=excluded.details, updated_at=excluded.updated_at`,
      id, businessId, name, Math.round(units), nightlyRate, nightlyCost,
      text(room.description).trim(), text(room.imageUrl), text(room.highlight).trim(), text(room.details).trim(), timestamp, timestamp,
    );
    return json({ room: mapRoomType(await first(env.DB, "SELECT * FROM room_types WHERE id = ?", id)) });
  }

  const templateMatch = path.match(/^\/api\/templates\/([^/]+)$/);
  if (templateMatch && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    if (!await isMaster(env.DB, env, user)) throw new ApiError("Master access required.", 403);
    const body = await readJson(request);
    const template = body.template || body;
    const id = text(template.id) || decodeURIComponent(templateMatch[1]);
    await run(env.DB, `INSERT INTO templates (id, slug, name, category, description, features, config, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug, name=excluded.name, category=excluded.category, description=excluded.description, features=excluded.features, config=excluded.config, active=excluded.active`, id, text(template.slug), text(template.name), text(template.category), text(template.description), JSON.stringify(Array.isArray(template.features) ? template.features : []), JSON.stringify(template.config || {}), bool(template.active) ? 1 : 0);
    return json({ template: mapTemplate(await first(env.DB, "SELECT * FROM templates WHERE id = ?", id)) });
  }
  if (path === "/api/hosting" && method === "PUT") {
    const user = await requireUser(env.DB, env, request);
    if (!await isMaster(env.DB, env, user)) throw new ApiError("Master access required.", 403);
    const body = await readJson(request);
    const id = text(body.businessId) || "platform";
    await run(env.DB, `INSERT INTO hosting_settings (id, business_id, provider, domain, config, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET provider=excluded.provider, domain=excluded.domain, config=excluded.config, updated_at=excluded.updated_at`, id, text(body.businessId) || null, text(body.provider, "cloudflare"), text(body.domain), JSON.stringify(body.config || {}), now());
    return json({ ok: true });
  }
  if (path === "/api/master/operations" && method === "GET") {
    const user = await requireUser(env.DB, env, request);
    if (!await isMaster(env.DB, env, user)) throw new ApiError("Master access required.", 403);
    const [tagRows, orderRows, supportRows] = await Promise.all([
      all(env.DB, "SELECT * FROM qr_tags ORDER BY created_at DESC"),
      all(env.DB, "SELECT * FROM orders ORDER BY created_at DESC LIMIT 100"),
      all(env.DB, "SELECT * FROM support_tickets ORDER BY created_at DESC"),
    ]);
    return json({ tags: tagRows.map(mapTag), orders: orderRows.map(mapOrder), support: supportRows.map((row) => ({ id: row.id, subject: row.subject, message: row.message, status: row.status, createdAt: row.created_at })) });
  }
  // Room-based guest passes and their settlement routes.
  const passResponse = await handlePassRoutes(env, request, method, path);
  if (passResponse) return passResponse;
  // AI connections, owner agent runs, and the guest portal assistant.
  const aiResponse = await handleAiRoutes(env, request, url, method, path);
  if (aiResponse) return aiResponse;
  if (path === "/api/support" && method === "POST") {
    const user = await requireUser(env.DB, env, request);
    const body = await readJson(request);
    if (!text(body.subject).trim() || !text(body.message).trim()) throw new ApiError("Complete the support request.");
    await run(env.DB, "INSERT INTO support_tickets (id, subject, message, created_by, created_at) VALUES (?, ?, ?, ?, ?)", uid(), text(body.subject), text(body.message), user.id, now());
    return json({ ok: true }, 201);
  }
  const supportMatch = path.match(/^\/api\/support\/([^/]+)$/);
  if (supportMatch && method === "PATCH") {
    const user = await requireUser(env.DB, env, request);
    if (!await isMaster(env.DB, env, user)) throw new ApiError("Master access required.", 403);
    const body = await readJson(request);
    const status = text(body.status);
    if (!["open", "pending", "resolved"].includes(status)) throw new ApiError("Invalid support status.");
    await run(env.DB, "UPDATE support_tickets SET status = ? WHERE id = ?", status, decodeURIComponent(supportMatch[1]));
    return json({ ok: true });
  }

  throw new ApiError("API route not found.", 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env);
    } catch (cause) {
      if (cause instanceof ApiError) return json({ error: cause.message }, cause.status);
      console.error("Worker request failed", cause);
      return json({ error: "The request could not be completed." }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
