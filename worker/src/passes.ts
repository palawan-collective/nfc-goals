import {
  ApiError, type Env, type Row, all, canManage, first, getBusiness, isTeamMember, json,
  now, readJson, requireUser, run, sha256, text, uid,
} from "./lib";

/** Room-based guest account. One pass per stay; charges and settlement belong to it. */
export type GuestPass = {
  id: string;
  businessId: string;
  passCode: string;
  guestName: string;
  roomLabel: string;
  roomTypeId: string | null;
  status: "active" | "checked_out";
  settledAt: string | null;
  settlementReference: string | null;
  createdAt: string;
  updatedAt: string;
  outstanding: number;
  orderCount: number;
};

const GUEST_COOKIE = "merqato_guest";
const PASS_DAYS = 30;

export const normalizePassCode = (value: unknown) => text(value).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
const hashPassCode = async (businessId: string, code: string) => sha256(`${businessId}:${normalizePassCode(code)}`);

const cleanStatus = (value: unknown): "active" | "checked_out" => value === "checked_out" ? "checked_out" : "active";

async function outstandingFor(db: D1Database, passId: string) {
  const row = await first(
    db,
    "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS total FROM orders WHERE guest_pass_id = ? AND payment_status != 'paid' AND payment_status != 'refunded' AND order_status != 'cancelled'",
    passId,
  );
  return { count: Number(row?.count || 0), outstanding: Number(row?.total || 0) };
}

export function mapPass(row: Row, totals?: { count: number; outstanding: number }): GuestPass {
  return {
    id: row.id,
    businessId: row.business_id,
    passCode: row.pass_code,
    guestName: row.guest_name,
    roomLabel: row.room_label || "",
    roomTypeId: row.room_type_id || null,
    status: cleanStatus(row.status),
    settledAt: row.settled_at || null,
    settlementReference: row.settlement_reference || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    outstanding: totals?.outstanding ?? 0,
    orderCount: totals?.count ?? 0,
  };
}

function guestCookie(request: Request, token: string) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${GUEST_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PASS_DAYS * 24 * 60 * 60}${secure}`;
}

function clearGuestCookie(request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${GUEST_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function guestToken(request: Request) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === GUEST_COOKIE) return value.join("=");
  }
  return "";
}

/** The pass behind this browser's guest cookie, only while it is active. */
export async function activePass(db: D1Database, request: Request, businessId?: string): Promise<Row | null> {
  const token = guestToken(request);
  if (!token) return null;
  const row = await first(
    db,
    `SELECT p.* FROM guest_pass_sessions s JOIN guest_passes p ON p.id = s.pass_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND p.status = 'active' ${businessId ? "AND p.business_id = ?" : ""}`,
    await sha256(token), now(), ...(businessId ? [businessId] : []),
  );
  return row || null;
}

function readableCode(slug: string) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  const suffix = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  const prefix = (text(slug).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || "STAY");
  return `${prefix}-${suffix}`;
}

async function issuePassSession(db: D1Database, pass: Row) {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const expires = new Date(Date.now() + PASS_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await run(db, "INSERT INTO guest_pass_sessions (token_hash, pass_id, expires_at, created_at) VALUES (?, ?, ?, ?)", await sha256(token), pass.id, expires, now());
  return token;
}

/** Public guest portal: their pass, their tab, and whether it is settled. */
export async function guestPortal(db: D1Database, request: Request, businessId: string) {
  const row = await activePass(db, request, businessId);
  if (!row) return { pass: null, orders: [] as Row[], outstanding: 0, settled: false };
  const orders = await all(db, "SELECT * FROM orders WHERE guest_pass_id = ? ORDER BY created_at DESC", row.id);
  const totals = await outstandingFor(db, row.id);
  return {
    pass: mapPass(row, totals),
    orders: orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      customerName: order.customer_name,
      items: JSON.parse(order.items || "[]"),
      total: Number(order.total || 0),
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      orderStatus: order.order_status,
      paymentReference: order.payment_reference || null,
      createdAt: order.created_at,
    })),
    outstanding: totals.outstanding,
    settled: Boolean(row.settled_at),
  };
}

async function publicPassRoutes(db: D1Database, request: Request, method: string, slug: string, tail: string) {
  const business = await first(db, "SELECT id, slug, published FROM businesses WHERE slug = ?", slug);
  if (!business) throw new ApiError("This guest page is not available.", 404);
  if (tail === "" && method === "GET") {
    return json(await guestPortal(db, request, business.id));
  }
  if (tail === "enter" && method === "POST") {
    if (!business.published) throw new ApiError("This guest page is not published yet.", 404);
    const body = await readJson(request);
    const code = normalizePassCode(text(body.code));
    if (code.length < 4) throw new ApiError("Enter your room pass code.");
    const pass = await first(db, "SELECT * FROM guest_passes WHERE business_id = ? AND code_hash = ?", business.id, await hashPassCode(business.id, code));
    if (!pass) throw new ApiError("That pass code is not recognised. Check the code on your room card or ask reception.", 404);
    if (pass.status === "checked_out") throw new ApiError("This pass has been checked out. Ask reception for a new one.", 403);
    const token = await issuePassSession(db, pass);
    return json({ ok: true, pass: mapPass(pass) }, 200, { "set-cookie": guestCookie(request, token) });
  }
  if (tail === "leave" && method === "POST") {
    const token = guestToken(request);
    if (token) await run(db, "DELETE FROM guest_pass_sessions WHERE token_hash = ?", await sha256(token));
    return json({ ok: true }, 200, { "set-cookie": clearGuestCookie(request) });
  }
  return null;
}

async function ownerPassRoutes(db: D1Database, env: Env, request: Request, method: string, businessId: string, parts: string[]) {
  // parts: ["passes"] | ["passes", passId] | ["passes", passId, "settle" | "checkout"]
  const tail = parts.slice(1);
  const business = await getBusiness(db, businessId);
  if (!business) throw new ApiError("Business not found.", 404);
  await canManage(db, env, await requireUser(db, env, request), businessId, "orders:manage");

  const listPasses = async () => {
    const rows = await all(db, "SELECT * FROM guest_passes WHERE business_id = ? ORDER BY created_at DESC", businessId);
    return Promise.all(rows.map(async (row) => mapPass(row, await outstandingFor(db, row.id))));
  };

  if (tail.length === 0 && method === "GET") return json({ passes: await listPasses() });

  if (tail.length === 0 && method === "POST") {
    const body = await readJson(request);
    const guestName = text(body.guestName).trim();
    if (!guestName) throw new ApiError("Enter the guest's name.");
    const roomLabel = text(body.roomLabel).trim().slice(0, 120);
    if (!roomLabel) throw new ApiError("Enter the room or unit for this pass.");
    let code = normalizePassCode(body.passCode) || readableCode(business.slug);
    if (code.length < 4 || code.length > 24) throw new ApiError("Pass codes must be 4 to 24 letters or numbers.");
    if (await first(db, "SELECT id FROM guest_passes WHERE business_id = ? AND code_hash = ?", businessId, await hashPassCode(businessId, code))) {
      throw new ApiError("That pass code is already in use here.", 409);
    }
    const id = uid();
    const stamp = now();
    await run(
      db,
      `INSERT INTO guest_passes (id, business_id, pass_code, code_hash, guest_name, room_label, room_type_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
      id, businessId, code, await hashPassCode(businessId, code), guestName, roomLabel,
      text(body.roomTypeId) || null, stamp, stamp,
    );
    const saved = await first(db, "SELECT * FROM guest_passes WHERE id = ?", id);
    return json({ pass: mapPass(saved!, await outstandingFor(db, id)) }, 201);
  }

  const passId = tail[0] || "";
  const pass = await first(db, "SELECT * FROM guest_passes WHERE id = ? AND business_id = ?", passId, businessId);
  if (!pass) throw new ApiError("Guest pass not found.", 404);

  if (tail.length === 1 && method === "PUT") {
    const body = await readJson(request);
    const guestName = text(body.guestName, pass.guest_name).trim();
    const roomLabel = text(body.roomLabel, pass.room_label).trim();
    const status = body.status !== undefined ? cleanStatus(body.status) : cleanStatus(pass.status);
    if (!guestName || !roomLabel) throw new ApiError("Enter the guest's name and room.");
    await run(db, "UPDATE guest_passes SET guest_name = ?, room_label = ?, status = ?, updated_at = ? WHERE id = ?", guestName, roomLabel, status, now(), pass.id);
    if (status === "checked_out") await run(db, "DELETE FROM guest_pass_sessions WHERE pass_id = ?", pass.id);
    const saved = await first(db, "SELECT * FROM guest_passes WHERE id = ?", pass.id);
    return json({ pass: mapPass(saved!, await outstandingFor(db, pass.id)) });
  }

  if (tail.length === 2 && tail[1] === "settle" && method === "POST") {
    if (pass.settled_at) throw new ApiError("This guest's tab is already settled.", 409);
    const body = await readJson(request);
    const reference = text(body.reference).trim().slice(0, 120);
    if (!reference) throw new ApiError("Enter the payment reference before settling this tab.");
    // One transaction reference can settle only one tab in this business.
    const duplicate = await first(
      db,
      "SELECT id FROM guest_passes WHERE business_id = ? AND settlement_reference = ?",
      businessId, reference,
    );
    const duplicateOrder = await first(db, "SELECT id FROM orders WHERE business_id = ? AND payment_reference = ?", businessId, reference);
    if (duplicate || duplicateOrder) throw new ApiError("That payment reference has already been used. Check for a double payment.", 409);
    const stamp = now();
    const updated = await run(
      db,
      "UPDATE guest_passes SET settled_at = ?, settlement_reference = ?, updated_at = ? WHERE id = ? AND settled_at IS NULL",
      stamp, reference, stamp, pass.id,
    );
    if (!updated.meta.changes) throw new ApiError("This guest's tab was already settled.", 409);
    await run(
      db,
      `UPDATE orders SET payment_status = 'paid', paid_at = ?, payment_reference = ?, updated_at = ?
       WHERE guest_pass_id = ? AND payment_status NOT IN ('paid', 'refunded') AND order_status != 'cancelled'`,
      stamp, reference, stamp, pass.id,
    );
    const saved = await first(db, "SELECT * FROM guest_passes WHERE id = ?", pass.id);
    return json({ pass: mapPass(saved!, await outstandingFor(db, pass.id)) });
  }

  if (tail.length === 2 && tail[1] === "checkout" && method === "POST") {
    const totals = await outstandingFor(db, pass.id);
    if (totals.outstanding > 0 && !pass.settled_at) throw new ApiError("Settle this guest's tab before checking them out.", 409);
    await run(db, "UPDATE guest_passes SET status = 'checked_out', updated_at = ? WHERE id = ?", now(), pass.id);
    await run(db, "DELETE FROM guest_pass_sessions WHERE pass_id = ?", pass.id);
    const saved = await first(db, "SELECT * FROM guest_passes WHERE id = ?", pass.id);
    return json({ pass: mapPass(saved!, await outstandingFor(db, pass.id)) });
  }

  return null;
}

/** Guest pass routes. Returns null when the path is not a pass route. */
export async function handlePassRoutes(env: Env, request: Request, method: string, path: string): Promise<Response | null> {
  const publicMatch = path.match(/^\/api\/public\/([^/]+)\/guest(?:\/(enter|leave))?$/);
  if (publicMatch) {
    const response = await publicPassRoutes(env.DB, request, method, decodeURIComponent(publicMatch[1]), publicMatch[2] || "");
    if (response) return response;
  }
  const ownerMatch = path.match(/^\/api\/businesses\/([^/]+)\/passes(?:\/([^/]+)(?:\/(settle|checkout))?)?$/);
  if (ownerMatch) {
    const parts = ["passes", ...(ownerMatch[2] ? [decodeURIComponent(ownerMatch[2])] : []), ...(ownerMatch[3] ? [ownerMatch[3]] : [])];
    const response = await ownerPassRoutes(env.DB, env, request, method, decodeURIComponent(ownerMatch[1]), parts);
    if (response) return response;
  }
  return null;
}
