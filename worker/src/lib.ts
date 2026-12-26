/* eslint-disable @typescript-eslint/no-explicit-any -- D1 rows are normalized at the API boundary. */

export type Env = {
  DB: D1Database;
  FILES?: R2Bucket;
  MASTER_ADMIN_EMAILS?: string;
  /** The shared team code for the dedicated Cayo Coco access page. Set as a Worker secret, never in Git. */
  CAYO_COCO_ACCESS_CODE?: string;
  /** "true" where `npm run dev:worker` runs, never on the live site: nobody signs in, and every page and business opens. */
  NO_LOGIN?: string;
  /** Encrypts AI provider keys before they are stored in D1. Set as a Worker secret, never in Git. */
  AI_ENCRYPTION_SECRET?: string;
};

/** `noLogin`: stands in for whoever is at the screen, on a site where nobody signs in. */
export type User = { id: string; email: string; name: string; noLogin?: boolean };
export type Session = { user: User };
export type Row = Record<string, any>;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const now = () => new Date().toISOString();
export const uid = () => crypto.randomUUID();
export const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
export const bool = (value: unknown) => value === true || value === 1 || value === "1";
export const parse = <T = any>(value: unknown, fallback: T): T => {
  if (value == null || value === "") return fallback;
  if (typeof value !== "string") return value as T;
  try { return JSON.parse(value) as T; } catch { return fallback; }
};

export function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

export async function readJson(request: Request): Promise<Row> {
  try {
    const value = await request.json();
    return value && typeof value === "object" ? value as Row : {};
  } catch {
    throw new ApiError("Invalid JSON body.", 400);
  }
}

export async function all(db: D1Database, sql: string, ...params: any[]): Promise<Row[]> {
  const result = await db.prepare(sql).bind(...params).all();
  return (result.results || []) as Row[];
}

export async function first(db: D1Database, sql: string, ...params: any[]): Promise<Row | null> {
  return await db.prepare(sql).bind(...params).first() as Row | null;
}

export async function run(db: D1Database, sql: string, ...params: any[]) {
  return db.prepare(sql).bind(...params).run();
}

export function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

export function mapBusiness(row: Row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    location: row.location || "",
    tagline: row.tagline || "",
    description: row.description || "",
    logoUrl: row.logo_url || undefined,
    heroImageUrl: row.hero_image_url || "/images/merqato/resort-hero.jpg",
    accentColor: row.accent_color || "#d6a83e",
    headingFont: row.heading_font || "Playfair Display",
    bodyFont: row.body_font || "DM Sans",
    published: bool(row.published),
    features: parse<string[]>(row.features, []),
    phone: row.phone || "",
    email: row.email || "",
    address: row.address || "",
    googleMapsUrl: row.google_maps_url || "",
    googleReviewUrl: row.google_review_url || "",
    wifiName: row.wifi_name || "",
    wifiPassword: row.wifi_password || "",
    facebookUrl: row.facebook_url || "",
    instagramUrl: row.instagram_url || "",
    tripadvisorUrl: row.tripadvisor_url || "",
    guestInfo: parse<Record<string, unknown> | undefined>(row.guest_info, undefined),
    paymentMethods: parse<any[]>(row.payment_methods, []),
    templateId: row.template_id || undefined,
    createdBy: row.created_by || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapPaymentMethod(row: Row) {
  const hasLink = Boolean(row.payment_url || row.qr_code_url);
  const hasWallet = Boolean(row.account_name && row.account_number);
  const configured = row.configured === undefined || row.configured === null
    ? hasLink || hasWallet
    : bool(row.configured);
  return {
    id: row.id,
    methodKey: row.method_key || undefined,
    name: row.name,
    kind: row.kind === "link" ? "link" : "manual",
    enabled: bool(row.enabled),
    instructions: row.instructions || "",
    paymentUrl: row.payment_url || "",
    qrCodeUrl: row.qr_code_url || "",
    accountName: row.account_name || "",
    accountNumber: row.account_number || "",
    bankName: row.bank_name || "",
    displayOrder: Number(row.display_order || 0),
    configured,
    isPlaceholder: bool(row.is_placeholder),
  };
}

export const mapMenu = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  category: row.category,
  name: row.name,
  description: row.description || "",
  price: Number(row.price || 0),
  cost: row.cost == null ? undefined : Number(row.cost),
  imageUrl: row.image_url || "",
  available: bool(row.available),
  special: bool(row.special),
  displayOrder: Number(row.display_order || 0),
});

export const mapOrder = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  reference: row.reference,
  customerName: row.customer_name,
  customerPhone: row.customer_phone,
  items: parse<any[]>(row.items, []),
  total: Number(row.total || 0),
  paymentMethod: row.payment_method,
  paymentStatus: row.payment_status,
  orderStatus: row.order_status,
  paymentReference: row.payment_reference || undefined,
  paymentNote: row.payment_note || undefined,
  category: row.category || undefined,
  channel: row.channel || undefined,
  roomNumber: row.room_number || undefined,
  paidAt: row.paid_at || undefined,
  refundedAt: row.refunded_at || undefined,
  refundedAmount: row.refunded_amount != null ? Number(row.refunded_amount) : undefined,
  note: row.note || undefined,
  createdAt: row.created_at,
  updatedAt: row.updated_at || undefined,
});

export const mapInventory = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  name: row.name,
  category: row.category || "General",
  unit: row.unit || "units",
  quantity: Number(row.quantity || 0),
  reorderLevel: Number(row.reorder_level || 0),
  unitCost: Number(row.unit_cost || 0),
});

export const mapRoomType = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  name: row.name,
  units: Number(row.units || 1),
  nightlyRate: Number(row.nightly_rate || 0),
  nightlyCost: Number(row.nightly_cost || 0),
  description: row.description || "",
  imageUrl: row.image_url || "",
  highlight: row.highlight || "",
  details: row.details || "",
});

export const mapBooking = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  service: row.service,
  guestName: row.guest_name,
  phone: row.phone,
  requestedDate: row.requested_date,
  requestedTime: row.requested_time,
  guests: Number(row.guests || 1),
  notes: row.notes || "",
  status: row.status,
  createdAt: row.created_at,
});

export const mapFeedback = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  name: row.name,
  rating: Number(row.rating || 0),
  message: row.message,
  isPrivate: bool(row.is_private),
  status: row.status,
  createdAt: row.created_at,
});

export const mapTag = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  label: row.label,
  location: row.location || "",
  tagKey: row.tag_key,
  active: bool(row.active),
  scanCount: Number(row.scan_count || 0),
  createdAt: row.created_at,
});

export const mapScan = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  tagId: row.tag_id || undefined,
  tagKey: row.tag_key || undefined,
  source: row.source,
  createdAt: row.created_at,
});

export const mapPromotion = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  title: row.title,
  description: row.description || "",
  imageUrl: row.image_url || "",
  active: bool(row.active),
  startDate: row.start_date || undefined,
  endDate: row.end_date || undefined,
  displayOrder: Number(row.display_order || 0),
});

export const mapStaff = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  userId: row.user_id || undefined,
  name: row.name,
  email: row.email,
  role: row.role,
  permissions: parse<string[]>(row.permissions, []),
  createdAt: row.created_at,
});

export const mapLoyalty = (row: Row) => ({
  id: row.id,
  businessId: row.business_id,
  name: row.name,
  phone: row.phone,
  stamps: Number(row.stamps || 0),
  rewardCode: row.reward_code,
  active: bool(row.active),
  createdAt: row.created_at,
});

export const mapTemplate = (row: Row) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  category: row.category,
  description: row.description || "",
  features: parse<string[]>(row.features, []),
  config: parse<Record<string, unknown>>(row.config, {}),
  active: bool(row.active),
});

export function emptyData() {
  return {
    business: null,
    menu: [] as any[],
    orders: [] as any[],
    bookings: [] as any[],
    feedback: [] as any[],
    tags: [] as any[],
    scans: [] as any[],
    promotions: [] as any[],
    staff: [] as any[],
    loyalty: [] as any[],
    inventory: [] as any[],
    rooms: [] as any[],
    metrics: { scans: 0, orders: 0, bookings: 0, reviews: 0 },
  };
}

export async function getBusiness(db: D1Database, businessId: string) {
  return first(db, "SELECT * FROM businesses WHERE id = ?", businessId);
}

export async function loadWorkspace(db: D1Database, businessRow: Row) {
  const businessId = businessRow.id;
  const [menuRows, orderRows, bookingRows, feedbackRows, tagRows, scanRows, promotionRows, staffRows, loyaltyRows, paymentRows, inventoryRows, roomRows, scanCountRow] = await Promise.all([
    all(db, "SELECT * FROM menu_items WHERE business_id = ? ORDER BY display_order", businessId),
    all(db, "SELECT * FROM orders WHERE business_id = ? ORDER BY created_at DESC", businessId),
    all(db, "SELECT * FROM bookings WHERE business_id = ? ORDER BY created_at DESC", businessId),
    all(db, "SELECT * FROM feedback WHERE business_id = ? ORDER BY created_at DESC", businessId),
    all(db, "SELECT * FROM qr_tags WHERE business_id = ? ORDER BY created_at", businessId),
    all(db, "SELECT * FROM scan_events WHERE business_id = ? ORDER BY created_at DESC LIMIT 100", businessId),
    all(db, "SELECT * FROM promotions WHERE business_id = ? ORDER BY display_order", businessId),
    all(db, "SELECT * FROM business_members WHERE business_id = ? ORDER BY created_at", businessId),
    all(db, "SELECT * FROM loyalty_members WHERE business_id = ? ORDER BY created_at", businessId),
    all(db, "SELECT * FROM payment_methods WHERE business_id = ? ORDER BY display_order", businessId),
    all(db, "SELECT * FROM inventory_items WHERE business_id = ? ORDER BY name", businessId),
    all(db, "SELECT * FROM room_types WHERE business_id = ? ORDER BY created_at", businessId),
    first(db, "SELECT COUNT(*) AS count FROM scan_events WHERE business_id = ?", businessId),
  ]);
  const business = mapBusiness(businessRow);
  const paymentMethods = paymentRows.map(mapPaymentMethod);
  business.paymentMethods = paymentMethods.length ? paymentMethods : business.paymentMethods;
  const menu = menuRows.map(mapMenu);
  // An order keeps the cost and category its items had. Where nobody had entered them yet, the menu fills them in.
  const orders = orderRows.map(mapOrder).map((order) => ({
    ...order,
    items: order.items.map((line) => {
      const item = menu.find((entry) => entry.id === line.menuItemId);
      return { ...line, cost: line.cost ?? item?.cost, category: line.category ?? item?.category };
    }),
  }));
  const bookings = bookingRows.map(mapBooking);
  const feedback = feedbackRows.map(mapFeedback);
  const scans = scanRows.map(mapScan);
  return {
    business,
    menu,
    orders,
    bookings,
    feedback,
    tags: tagRows.map(mapTag),
    scans,
    promotions: promotionRows.map(mapPromotion),
    staff: staffRows.map(mapStaff),
    loyalty: loyaltyRows.map(mapLoyalty),
    inventory: inventoryRows.map(mapInventory),
    rooms: roomRows.map(mapRoomType),
    metrics: {
      scans: Number(scanCountRow?.count || scans.length),
      orders: orders.length,
      bookings: bookings.length,
      reviews: feedback.length,
    },
  };
}

/** A published hub opens for everyone. A draft opens only for the people who run it, so they can check it first. */
export async function loadPublicWorkspace(db: D1Database, env: Env, slug: string, request: Request) {
  const businessRow = await first(db, "SELECT * FROM businesses WHERE slug = ?", slug);
  if (!businessRow) return null;
  const businessId = businessRow.id;
  if (!bool(businessRow.published) && !await isTeamMember(db, env, await getUser(db, env, request), businessId)) return null;
  const [menuRows, promotionRows, roomRows, paymentRows] = await Promise.all([
    all(db, "SELECT * FROM menu_items WHERE business_id = ? ORDER BY display_order", businessId),
    all(db, "SELECT * FROM promotions WHERE business_id = ? ORDER BY display_order", businessId),
    all(db, "SELECT * FROM room_types WHERE business_id = ? ORDER BY created_at", businessId),
    all(db, "SELECT * FROM payment_methods WHERE business_id = ? AND enabled = 1 AND is_placeholder = 0 AND configured = 1 ORDER BY display_order", businessId),
  ]);
  const business = mapBusiness(businessRow);
  business.paymentMethods = paymentRows.map(mapPaymentMethod);
  // What an item costs, and a room's units, rate and cost, are for the team only.
  const menu = menuRows.map(mapMenu).map((item) => ({ ...item, cost: undefined }));
  const rooms = roomRows.map(mapRoomType).map((room) => ({ ...room, units: 0, nightlyRate: 0, nightlyCost: 0 }));
  return { ...emptyData(), business, menu, rooms, promotions: promotionRows.map(mapPromotion) };
}

function cookies(request: Request) {
  const result: Record<string, string> = {};
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0) result[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return result;
}

const anyone: User = { id: "no-login", email: "", name: "Owner", noLogin: true };

export async function getUser(db: D1Database, env: Env, request: Request): Promise<User | null> {
  if (env.NO_LOGIN !== "true") return userWithKey(db, cookies(request).merqato_session);
  // Businesses and support tickets belong to a user, so the stand-in has to be one.
  if (!await first(db, "SELECT id FROM users WHERE id = ?", anyone.id)) {
    await run(db, "INSERT OR IGNORE INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, '', ?)", anyone.id, anyone.email, anyone.name, now());
  }
  return anyone;
}

/** Whose session this is. The key comes from the sign-in cookie, or from a link that signs in by itself. */
export async function userWithKey(db: D1Database, key?: string): Promise<User | null> {
  if (!key) return null;
  const row = await first(
    db,
    "SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
    await sha256(key), now(),
  );
  return row ? { id: row.id, email: row.email, name: row.name } : null;
}

/** Long, so that a phone or computer has to sign in only once. */
const SESSION_DAYS = 365;

export async function createSession(db: D1Database, user: User) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await run(db, "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", await sha256(token), user.id, expires, now());
  return { token, session: { user } as Session };
}

export function sessionCookie(request: Request, token: string) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `merqato_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}${secure}`;
}

export function clearSessionCookie(request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `merqato_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function requireUser(db: D1Database, env: Env, request: Request) {
  const user = await getUser(db, env, request);
  if (!user) throw new ApiError("Sign in required.", 401);
  return user;
}

export async function isMaster(db: D1Database, env: Env, user: User) {
  if (user.noLogin) return true;
  const admin = await first(db, "SELECT user_id FROM master_admins WHERE user_id = ?", user.id);
  if (admin) return true;
  const allowed = (env.MASTER_ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(user.email.toLowerCase());
}

export async function isTeamMember(db: D1Database, env: Env, user: User | null, businessId: string) {
  if (!user) return false;
  return Boolean(await first(db, "SELECT id FROM business_members WHERE business_id = ? AND user_id = ?", businessId, user.id)) || await isMaster(db, env, user);
}

export async function canManage(db: D1Database, env: Env, user: User, businessId: string, permission: string) {
  if (await isMaster(db, env, user)) return true;
  const member = await first(db, "SELECT * FROM business_members WHERE business_id = ? AND user_id = ?", businessId, user.id);
  if (!member) return false;
  if (member.role === "owner") return true;
  const permissions = parse<string[]>(member.permissions, []);
  return permissions.includes("*") || permissions.includes(permission);
}

export function businessPayload(business: any) {
  return {
    slug: text(business.slug).toLowerCase(),
    name: text(business.name).trim(),
    category: text(business.category).trim(),
    location: text(business.location),
    tagline: text(business.tagline),
    description: text(business.description),
    logo_url: text(business.logoUrl) || null,
    hero_image_url: text(business.heroImageUrl, "/images/merqato/resort-hero.jpg"),
    accent_color: text(business.accentColor, "#d6a83e"),
    heading_font: text(business.headingFont, "Playfair Display"),
    body_font: text(business.bodyFont, "DM Sans"),
    published: bool(business.published) ? 1 : 0,
    features: JSON.stringify(Array.isArray(business.features) ? business.features : []),
    phone: text(business.phone),
    email: text(business.email),
    address: text(business.address),
    google_maps_url: text(business.googleMapsUrl),
    google_review_url: text(business.googleReviewUrl),
    wifi_name: text(business.wifiName),
    wifi_password: text(business.wifiPassword),
    facebook_url: text(business.facebookUrl),
    instagram_url: text(business.instagramUrl),
    tripadvisor_url: text(business.tripadvisorUrl),
    guest_info: business.guestInfo ? JSON.stringify(business.guestInfo) : null,
    template_id: text(business.templateId) || null,
  };
}

export function paymentPayload(method: any, index: number) {
  const hasLink = Boolean(text(method.paymentUrl).trim() || text(method.qrCodeUrl).trim());
  const hasWallet = Boolean(text(method.accountName).trim() && text(method.accountNumber).trim());
  const configured = typeof method.configured === "boolean" ? method.configured : hasLink || hasWallet;
  return {
    id: text(method.id) || uid(),
    method_key: text(method.methodKey) || null,
    name: text(method.name).trim() || "Custom payment",
    kind: method.kind === "link" ? "link" : "manual",
    enabled: bool(method.enabled) ? 1 : 0,
    instructions: text(method.instructions).trim(),
    payment_url: text(method.paymentUrl).trim(),
    qr_code_url: text(method.qrCodeUrl).trim(),
    account_name: text(method.accountName).trim(),
    account_number: text(method.accountNumber).trim(),
    bank_name: text(method.bankName).trim(),
    display_order: index,
    configured: configured ? 1 : 0,
    is_placeholder: bool(method.isPlaceholder) ? 1 : 0,
  };
}
