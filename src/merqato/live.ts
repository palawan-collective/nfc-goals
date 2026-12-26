import type {
  Booking, Business, BusinessTemplate, Feedback, InventoryItem, LoyaltyMember, MenuItem,
  NewBooking, NewCharge, NewFeedback, NewOrder, Order, PaymentMethod, Promotion,
  GuestPass, GuestPortal, QrTag, RoomType, StaffInvitation, StaffMember, WorkspaceData,
} from "./types";
import { paymentMethodErrors } from "./payments";

/** `master`: runs the platform, so can open every business. `noLogin`: stands in for whoever is at the screen, on a site where nobody signs in. */
export type LiveUser = { id: string; email: string; name: string; master?: boolean; noLogin?: boolean };
export type LiveSession = { user: LiveUser };
export type OwnerWorkspace = { data: WorkspaceData; authenticated: boolean; user?: LiveUser; businesses: Business[] };
export type ClientAccessStatus = { authenticated: boolean; businessId?: string; slug?: string; name?: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(`/api${path}`, { ...init, headers, credentials: "same-origin" });
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(payload.error || "The request could not be completed.");
  return payload as T;
}

function send<T>(path: string, method: string, body?: unknown): Promise<T> {
  return request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

function emptyData(): WorkspaceData {
  return { business: null, menu: [], orders: [], bookings: [], feedback: [], tags: [], scans: [], promotions: [], staff: [], loyalty: [], inventory: [], rooms: [], metrics: { scans: 0, orders: 0, bookings: 0, reviews: 0 } };
}

export async function getPublicWorkspace(slug: string): Promise<WorkspaceData | null> {
  const result = await request<{ data: WorkspaceData | null; assistant?: { enabled?: boolean }; guest?: GuestPortal }>(`/public/${encodeURIComponent(slug)}`);
  if (result.data) {
    result.data.guestAssistantEnabled = Boolean(result.assistant?.enabled);
    result.data.guest = result.guest ?? null;
  }
  return result.data;
}

export async function getOwnerWorkspace(requestedBusinessId?: string, invitationToken?: string): Promise<OwnerWorkspace> {
  const params = new URLSearchParams();
  if (requestedBusinessId) params.set("business", requestedBusinessId);
  if (invitationToken) params.set("invite", invitationToken);
  const query = params.toString();
  return request<OwnerWorkspace>(`/owner${query ? `?${query}` : ""}`);
}

/** When the newest order, booking and feedback came in. Null for none. */
export async function getActivity(businessId: string) {
  return request<Record<"orders" | "bookings" | "feedback", string | null>>(`/activity?business=${encodeURIComponent(businessId)}`);
}

export async function uploadPhoto(businessId: string, photo: Blob) {
  const result = await request<{ url: string }>(`/files?business=${encodeURIComponent(businessId)}`, { method: "POST", body: photo, headers: { "content-type": photo.type } });
  return result.url;
}

export async function getMasterWorkspace() {
  return request<{ authenticated: boolean; master: boolean; user?: LiveUser; businesses: Business[]; templates: BusinessTemplate[] }>("/master");
}

export async function saveBusiness(business: Business) {
  const result = await send<{ business: Business }>(`/businesses/${encodeURIComponent(business.id)}`, "PUT", { business });
  return result.business;
}

export async function savePaymentMethods(businessId: string, methods: PaymentMethod[]) {
  const errors = paymentMethodErrors(methods);
  if (errors.length) throw new Error(errors.join(" "));
  await send(`/businesses/${encodeURIComponent(businessId)}/payment-methods`, "PUT", { methods });
}

export async function saveMenuItem(item: MenuItem) {
  const result = await send<{ item: MenuItem }>(`/menu/${encodeURIComponent(item.id)}`, "PUT", { item });
  return result.item;
}

export async function createOrder(input: NewOrder, businessId: string) {
  if (!input.items.length || input.items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100)) throw new Error("Your order contains an invalid quantity.");
  const result = await send<{ order: Order }>("/orders", "POST", { businessId, input });
  return result.order;
}

export async function updateOrderStatus(id: string, orderStatus: string) {
  await send(`/orders/${encodeURIComponent(id)}/status`, "PATCH", { orderStatus });
}

export async function requestPaymentVerification(id: string, reference: string, note: string) {
  await send(`/orders/${encodeURIComponent(id)}/payment-verification`, "POST", { reference, note });
}

export async function markOrderPaid(id: string, reference?: string) {
  await send(`/orders/${encodeURIComponent(id)}/mark-paid`, "POST", { reference });
}

export async function refundOrder(id: string) {
  await send(`/orders/${encodeURIComponent(id)}/refund`, "POST");
}

export async function recordCharge(input: NewCharge & { paid: boolean; roomNumber?: string }, businessId: string) {
  const result = await send<{ order: Order }>("/charges", "POST", { businessId, input });
  return result.order;
}

export async function createBooking(input: NewBooking, businessId: string) {
  const result = await send<{ booking: Booking }>("/bookings", "POST", { businessId, input });
  return result.booking;
}

export async function updateBookingStatus(id: string, status: string) {
  await send(`/bookings/${encodeURIComponent(id)}/status`, "PATCH", { status });
}

export async function submitFeedback(input: NewFeedback, businessId: string) {
  const result = await send<{ feedback: Feedback }>("/feedback", "POST", { businessId, input });
  return result.feedback;
}

export async function updateFeedbackStatus(id: string, status: string) {
  await send(`/feedback/${encodeURIComponent(id)}/status`, "PATCH", { status });
}

export async function recordScan(businessId: string, tagKey: string | undefined, source: "qr" | "nfc") {
  await send("/scans", "POST", { businessId, tagKey, source });
}

export async function savePromotion(promotion: Promotion) {
  const result = await send<{ promotion: Promotion }>(`/promotions/${encodeURIComponent(promotion.id)}`, "PUT", { promotion });
  return result.promotion;
}

export async function saveTag(tag: QrTag) {
  const result = await send<{ tag: QrTag }>(`/tags/${encodeURIComponent(tag.id)}`, "PUT", { tag });
  return result.tag;
}

export async function inviteStaff(member: StaffMember): Promise<StaffInvitation> {
  const result = await send<{ member: StaffMember; token: string }>("/invitations", "POST", { member });
  return { member: result.member, invitationUrl: `${window.location.origin}/dashboard?invite=${encodeURIComponent(result.token)}` };
}

export async function saveLoyaltyMember(member: LoyaltyMember) {
  await send(`/loyalty/${encodeURIComponent(member.id)}`, "PUT", { member });
}

export async function updateLoyaltyStamps(id: string, stamps: number) {
  await send(`/loyalty/${encodeURIComponent(id)}`, "PATCH", { stamps });
}

export async function saveInventoryItem(item: InventoryItem) {
  const result = await send<{ item: InventoryItem }>(`/inventory/${encodeURIComponent(item.id)}`, "PUT", { item });
  return result.item;
}

export async function saveRoomType(room: RoomType) {
  const result = await send<{ room: RoomType }>(`/rooms/${encodeURIComponent(room.id)}`, "PUT", { room });
  return result.room;
}

export async function createBusiness(business: Business) {
  const errors = paymentMethodErrors(business.paymentMethods);
  if (errors.length) throw new Error(errors.join(" "));
  const result = await send<{ business: Business }>("/businesses", "POST", { business, paymentMethods: business.paymentMethods });
  return result.business;
}

export async function getSession(): Promise<LiveSession | null> {
  const result = await request<{ session: LiveSession | null }>("/session");
  return result.session;
}

/** Whether this device already has a session that can open Cayo Coco. */
export function getCayoCocoAccessStatus() {
  return request<ClientAccessStatus>("/access/cayo-coco");
}

/** Signs in to the Cayo Coco owner workspace with the shared team access code. */
export function openCayoCoco(code: string) {
  return send<{ ok: true; businessId: string; slug: string; name: string }>("/access/cayo-coco", "POST", { code });
}

export async function isSlugAvailable(slug: string) {
  const result = await request<{ available: boolean }>(`/slug-available?slug=${encodeURIComponent(slug)}`);
  return Boolean(result.available);
}

export async function signUp(name: string, email: string, password: string) {
  const result = await send<{ session: LiveSession }>("/auth/signup", "POST", { name, email, password });
  return result.session;
}

export async function signIn(email: string, password: string) {
  const result = await send<{ session: LiveSession }>("/auth/signin", "POST", { email, password });
  return result.session;
}

export async function signOut() {
  await send("/auth/signout", "POST");
}

export async function saveTemplate(template: BusinessTemplate) {
  const result = await send<{ template: BusinessTemplate }>(`/templates/${encodeURIComponent(template.id)}`, "PUT", { template });
  return result.template;
}

export async function saveHostingSettings(businessId: string | null, provider: string, domain: string, config: Record<string, unknown>) {
  await send("/hosting", "PUT", { businessId, provider, domain, config });
}

export async function getMasterOperations() {
  return request<{ tags: QrTag[]; orders: Order[]; support: Array<{ id: string; subject: string; message: string; status: string; createdAt: string }> }>("/master/operations");
}

export async function createSupportTicket(subject: string, message: string) {
  await send("/support", "POST", { subject, message });
}

export async function updateSupportTicket(id: string, status: string) {
  await send(`/support/${encodeURIComponent(id)}`, "PATCH", { status });
}

export type AiProviderKey = "openrouter" | "gemini" | "openai" | "anthropic" | "nvidia" | "ollama";
export type AiModelOption = { id: string; label: string; free?: boolean; context?: number };
export type AiConnection = {
  provider: AiProviderKey | "";
  providerLabel: string;
  hasKey: boolean;
  keyHint: string;
  baseUrl: string;
  model: string;
  models: AiModelOption[];
  modelsFetchedAt: string | null;
  modelsStale: boolean;
  status: "unconfigured" | "untested" | "connected" | "failed";
  lastError: string;
  lastTestedAt: string | null;
  updatedAt: string | null;
  guestAssistantEnabled: boolean;
};
export type AiAuditItem = { id: string; label: string; hint: string; done: boolean; path: string };
export type AiAgentMode = "overview" | "onboarding" | "guest_relations";
export type AiRun = {
  id: string; mode: AiAgentMode; provider: string; model: string; status: string;
  summary: string; report: string; createdAt: string;
};
export type AiAgentState = { connection: AiConnection; audit: AiAuditItem[]; runs: AiRun[] };

export async function getAiAgent(businessId: string) {
  return request<AiAgentState>(`/businesses/${encodeURIComponent(businessId)}/ai`);
}

export async function saveAiConnection(businessId: string, patch: { provider: AiProviderKey; apiKey?: string; baseUrl?: string; model?: string }) {
  return send<{ connection: AiConnection }>(`/businesses/${encodeURIComponent(businessId)}/ai`, "PUT", patch);
}

export async function refreshAiModels(businessId: string) {
  return send<{ connection: AiConnection; modelsLoaded: number; reply: string }>(`/businesses/${encodeURIComponent(businessId)}/ai/refresh`, "POST");
}

export async function testAiConnection(businessId: string) {
  return send<{ ok: boolean; reply: string; connection: AiConnection }>(`/businesses/${encodeURIComponent(businessId)}/ai/test`, "POST");
}

export async function runAiAgent(businessId: string, mode: AiAgentMode) {
  return send<{ run: AiRun; connection: AiConnection }>(`/businesses/${encodeURIComponent(businessId)}/ai/run`, "POST", { mode });
}

export async function askGuestAssistant(slug: string, payload: { message: string; page: string; history: Array<{ role: "user" | "assistant"; content: string }> }) {
  return send<{ reply: string }>(`/public/${encodeURIComponent(slug)}/assistant`, "POST", payload);
}

/** Room-based guest accounts. */
export async function getGuestPortal(slug: string) {
  return request<GuestPortal>(`/public/${encodeURIComponent(slug)}/guest`);
}

export function enterGuestPass(slug: string, code: string) {
  return send<{ ok: true; pass: GuestPass }>(`/public/${encodeURIComponent(slug)}/guest/enter`, "POST", { code });
}

export async function leaveGuestPass(slug: string) {
  await send(`/public/${encodeURIComponent(slug)}/guest/leave`, "POST");
}

export async function getGuestPasses(businessId: string) {
  const result = await send<{ passes: GuestPass[] }>(`/businesses/${encodeURIComponent(businessId)}/passes`, "GET");
  return result.passes;
}

export async function createGuestPass(businessId: string, input: { guestName: string; roomLabel: string; roomTypeId?: string | null; passCode?: string }) {
  const result = await send<{ pass: GuestPass }>(`/businesses/${encodeURIComponent(businessId)}/passes`, "POST", input);
  return result.pass;
}

export async function settleGuestPass(businessId: string, passId: string, reference: string) {
  const result = await send<{ pass: GuestPass }>(`/businesses/${encodeURIComponent(businessId)}/passes/${encodeURIComponent(passId)}/settle`, "POST", { reference });
  return result.pass;
}

export async function checkoutGuestPass(businessId: string, passId: string) {
  const result = await send<{ pass: GuestPass }>(`/businesses/${encodeURIComponent(businessId)}/passes/${encodeURIComponent(passId)}/checkout`, "POST");
  return result.pass;
}

export const liveAvailable = true;

export { emptyData };
