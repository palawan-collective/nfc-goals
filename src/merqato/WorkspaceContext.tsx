/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createDemoData, demoBusinessId } from "./demo";
import * as live from "./live";
import type {
  Booking, Business, Feedback, LoyaltyMember, MenuItem, NewBooking, NewFeedback,
  NewOrder, Order, Promotion, QrTag, StaffInvitation, StaffMember, WorkspaceData,
} from "./types";
import { makeId, slugify, uuid } from "./utils";

const STORAGE_KEY = "merqato-one-demo-v1";
type Mode = "demo" | "live";
type LoadState = "loading" | "ready" | "unauthenticated" | "onboarding" | "not-found" | "error";

type WorkspaceContextValue = {
  mode: Mode;
  data: WorkspaceData;
  ownerBusinesses: Business[];
  state: LoadState;
  error: string;
  authenticated: boolean;
  startDemo: () => void;
  startLive: () => void;
  resetDemo: () => void;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateBusiness: (patch: Partial<Business>) => Promise<void>;
  saveMenuItem: (item: MenuItem) => Promise<void>;
  createOrder: (input: NewOrder) => Promise<Order>;
  updateOrderStatus: (id: string, status: string) => Promise<void>;
  requestPaymentVerification: (id: string, reference: string, note: string) => Promise<void>;
  createBooking: (input: NewBooking) => Promise<Booking>;
  updateBookingStatus: (id: string, status: string) => Promise<void>;
  submitFeedback: (input: NewFeedback) => Promise<Feedback>;
  updateFeedbackStatus: (id: string, status: string) => Promise<void>;
  recordScan: (tagKey?: string, source?: "qr" | "nfc") => Promise<void>;
  savePromotion: (promotion: Promotion) => Promise<void>;
  saveTag: (tag: QrTag) => Promise<void>;
  inviteStaff: (member: StaffMember) => Promise<StaffInvitation>;
  updateLoyaltyStamps: (id: string, stamps: number) => Promise<void>;
  createBusiness: (input: Partial<Business> & { name: string; slug: string; category: string }) => Promise<Business>;
  selectBusiness: (businessId: string) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function readDemo(): WorkspaceData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as WorkspaceData;
      if (parsed.business && Array.isArray(parsed.menu)) return parsed;
    }
  } catch { /* Use a fresh sample if storage is unavailable or malformed. */ }
  return createDemoData();
}

function initialDemoRequested() {
  return new URLSearchParams(window.location.search).get("demo") === "1" || sessionStorage.getItem("merqato-mode") === "demo";
}

function emptyWorkspaceData(): WorkspaceData {
  return { business: null, menu: [], orders: [], bookings: [], feedback: [], tags: [], scans: [], promotions: [], staff: [], loyalty: [], metrics: { scans: 0, orders: 0, bookings: 0, reviews: 0 } };
}

function isGuestHost() {
  const hostname = window.location.hostname;
  return hostname === "go.merqato.digital" || hostname.endsWith(".go.merqato.digital");
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(() => initialDemoRequested() ? "demo" : "live");
  const [data, setData] = useState<WorkspaceData>(() => readDemo());
  const [ownerBusinesses, setOwnerBusinesses] = useState<Business[]>([]);
  const [state, setState] = useState<LoadState>(mode === "demo" ? "ready" : "loading");
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(mode === "demo");
  const requestRef = useRef(0);
  const demoWorkspacesRef = useRef<Record<string, WorkspaceData>>({});
  const ownerArea = location.pathname.startsWith("/dashboard");
  const slug = location.pathname.match(/^\/g\/([^/]+)/)?.[1] || (isGuestHost() ? location.pathname.match(/^\/([^/]+)/)?.[1] : undefined);
  const requestedBusinessId = new URLSearchParams(location.search).get("business") || undefined;
  const invitationToken = new URLSearchParams(location.search).get("invite") || undefined;
  const demoParam = new URLSearchParams(location.search).get("demo") === "1";

  const loadLive = useCallback(async () => {
    const request = ++requestRef.current;
    setState("loading");
    setError("");
    try {
      if (ownerArea) {
        const result = await live.getOwnerWorkspace(requestedBusinessId, invitationToken);
        if (request !== requestRef.current) return;
        setAuthenticated(result.authenticated);
        setOwnerBusinesses(result.businesses);
        setData(result.data);
        setState(!result.authenticated ? "unauthenticated" : result.data.business ? "ready" : "onboarding");
      } else if (slug) {
        const result = await live.getPublicWorkspace(slug);
        if (request !== requestRef.current) return;
        setAuthenticated(false);
        setOwnerBusinesses([]);
        setData(result || emptyWorkspaceData());
        setState(result ? "ready" : "not-found");
      } else {
        setOwnerBusinesses([]);
        setState("ready");
      }
    } catch (cause) {
      if (request !== requestRef.current) return;
      setError(cause instanceof Error ? cause.message : "Unable to load this workspace.");
      setState("error");
    }
  }, [ownerArea, slug, requestedBusinessId, invitationToken]);

  useEffect(() => {
    if (demoParam && mode !== "demo") {
      setData(createDemoData());
      setAuthenticated(true);
      setMode("demo");
      setState("ready");
    }
  }, [demoParam, mode]);

  useEffect(() => {
    if (mode !== "demo") {
      void loadLive();
      return;
    }
    setAuthenticated(true);
    setState("ready");
    setError("");
  }, [mode, loadLive]);

  useEffect(() => {
    if (mode !== "demo") return;
    const business = data.business;
    setOwnerBusinesses((current) => business
      ? [business, ...current.filter((item) => item.id !== business.id)]
      : []);
  }, [mode, data.business]);

  useEffect(() => {
    if (mode === "demo" && data.business) demoWorkspacesRef.current[data.business.id] = data;
  }, [mode, data]);

  useEffect(() => {
    if (mode !== "demo" || !requestedBusinessId || data.business?.id === requestedBusinessId) return;
    const target = demoWorkspacesRef.current[requestedBusinessId];
    if (target) setData(target);
  }, [mode, requestedBusinessId, data.business?.id]);

  useEffect(() => {
    if (mode === "demo") localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, mode]);

  const refresh = useCallback(async () => {
    if (mode === "demo") return;
    await loadLive();
  }, [loadLive, mode]);

  const startDemo = useCallback(() => {
    sessionStorage.setItem("merqato-mode", "demo");
    const demoData = createDemoData();
    demoWorkspacesRef.current = demoData.business ? { [demoData.business.id]: demoData } : {};
    setData(demoData);
    setOwnerBusinesses(demoData.business ? [demoData.business] : []);
    setAuthenticated(true);
    setMode("demo");
    setState("ready");
  }, []);

  const startLive = useCallback(() => {
    sessionStorage.removeItem("merqato-mode");
    const params = new URLSearchParams(location.search);
    params.delete("demo");
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
    setMode("live");
  }, [location.pathname, location.search, navigate]);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    const demoData = createDemoData();
    demoWorkspacesRef.current = demoData.business ? { [demoData.business.id]: demoData } : {};
    setData(demoData);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await live.signIn(email, password);
    await loadLive();
  }, [loadLive]);

  const signOut = useCallback(async () => {
    await live.signOut();
    setAuthenticated(false);
    setData((current) => ({ ...current, business: null }));
  }, []);

  const updateBusiness = useCallback(async (patch: Partial<Business>) => {
    if (!data.business) throw new Error("No business selected.");
    if (mode === "demo") {
      setData((current) => ({ ...current, business: { ...current.business!, ...patch }, metrics: { ...current.metrics } }));
      return;
    }
    const updated = { ...data.business, ...patch };
    await live.saveBusiness(updated);
    if (patch.paymentMethods) await live.savePaymentMethods(updated.id, patch.paymentMethods);
    await loadLive();
  }, [data.business, loadLive, mode]);

  const saveMenuItem = useCallback(async (item: MenuItem) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, menu: current.menu.some((entry) => entry.id === item.id) ? current.menu.map((entry) => entry.id === item.id ? item : entry) : [...current.menu, item] }));
      return;
    }
    await live.saveMenuItem(item);
    await loadLive();
  }, [loadLive, mode]);

  const createOrder = useCallback(async (input: NewOrder) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") return live.createOrder(input, data.business.id);
    const items = input.items.map((item) => {
      const catalogueItem = data.menu?.find((menuItem) => menuItem.id === item.menuItemId && menuItem.businessId === data.business?.id);
      if (!catalogueItem?.available || !Number.isInteger(item.quantity) || item.quantity < 1) throw new Error("One of the selected items is unavailable.");
      return { menuItemId: item.menuItemId, name: catalogueItem.name, price: catalogueItem.price, quantity: item.quantity };
    });
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order: Order = { id: makeId("order"), businessId: data.business.id, reference: `MQ-${Date.now().toString().slice(-8)}`, ...input, items, total, paymentStatus: "pending", orderStatus: "pending", createdAt: new Date().toISOString() };
    setData((current) => ({ ...current, orders: [order, ...current.orders], metrics: { ...current.metrics, orders: current.metrics.orders + 1 } }));
    return order;
  }, [data.business, data.menu, mode]);

  const updateOrderStatus = useCallback(async (id: string, status: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? { ...order, orderStatus: status as Order["orderStatus"] } : order) }));
      return;
    }
    await live.updateOrderStatus(id, status);
    await loadLive();
  }, [loadLive, mode]);

  const requestPaymentVerification = useCallback(async (id: string, reference: string, note: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? { ...order, paymentStatus: "pending_verification", paymentReference: reference, paymentNote: note } : order) }));
      return;
    }
    await live.requestPaymentVerification(id, reference, note);
    await loadLive();
  }, [loadLive, mode]);

  const createBooking = useCallback(async (input: NewBooking) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") return live.createBooking(input, data.business.id);
    const booking: Booking = { id: makeId("booking"), businessId: data.business.id, ...input, status: "pending", createdAt: new Date().toISOString() };
    setData((current) => ({ ...current, bookings: [booking, ...current.bookings], metrics: { ...current.metrics, bookings: current.metrics.bookings + 1 } }));
    return booking;
  }, [data.business, mode]);

  const updateBookingStatus = useCallback(async (id: string, status: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, bookings: current.bookings.map((booking) => booking.id === id ? { ...booking, status: status as Booking["status"] } : booking) }));
      return;
    }
    await live.updateBookingStatus(id, status);
    await loadLive();
  }, [loadLive, mode]);

  const submitFeedback = useCallback(async (input: NewFeedback) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") return live.submitFeedback(input, data.business.id);
    const feedback: Feedback = { id: makeId("feedback"), businessId: data.business.id, ...input, status: "new", createdAt: new Date().toISOString() };
    setData((current) => ({ ...current, feedback: [feedback, ...current.feedback], metrics: { ...current.metrics, reviews: current.metrics.reviews + 1 } }));
    return feedback;
  }, [data.business, mode]);

  const updateFeedbackStatus = useCallback(async (id: string, status: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, feedback: current.feedback.map((item) => item.id === id ? { ...item, status: status as Feedback["status"] } : item) }));
      return;
    }
    await live.updateFeedbackStatus(id, status);
    await loadLive();
  }, [loadLive, mode]);

  const recordScan = useCallback(async (tagKey?: string, source: "qr" | "nfc" = "qr") => {
    if (!data.business) return;
    if (mode === "live") {
      await live.recordScan(data.business.id, tagKey, source);
      return;
    }
    const event = { id: makeId("scan"), businessId: data.business.id, tagKey, source, createdAt: new Date().toISOString() };
    setData((current) => ({
      ...current,
      scans: [event, ...current.scans].slice(0, 100),
      tags: current.tags.map((tag) => tag.tagKey === tagKey ? { ...tag, scanCount: tag.scanCount + 1 } : tag),
      metrics: { ...current.metrics, scans: current.metrics.scans + 1 },
    }));
  }, [data.business, mode]);

  const savePromotion = useCallback(async (promotion: Promotion) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, promotions: current.promotions.some((item) => item.id === promotion.id) ? current.promotions.map((item) => item.id === promotion.id ? promotion : item) : [...current.promotions, promotion] }));
      return;
    }
    await live.savePromotion(promotion);
    await loadLive();
  }, [loadLive, mode]);

  const saveTag = useCallback(async (tag: QrTag) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, tags: current.tags.some((item) => item.id === tag.id) ? current.tags.map((item) => item.id === tag.id ? tag : item) : [...current.tags, tag] }));
      return;
    }
    await live.saveTag(tag);
    await loadLive();
  }, [loadLive, mode]);

  const inviteStaff = useCallback(async (member: StaffMember) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, staff: [...current.staff, member] }));
      return { member };
    }
    const invitation = await live.inviteStaff(member);
    setData((current) => ({ ...current, staff: [...current.staff, invitation.member] }));
    return invitation;
  }, [mode]);

  const updateLoyaltyStamps = useCallback(async (id: string, stamps: number) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, loyalty: current.loyalty.map((member: LoyaltyMember) => member.id === id ? { ...member, stamps } : member) }));
      return;
    }
    await live.updateLoyaltyStamps(id, stamps);
    await loadLive();
  }, [loadLive, mode]);

  const selectBusiness = useCallback((businessId: string) => {
    if (mode === "live") {
      const params = new URLSearchParams(location.search);
      params.set("business", businessId);
      navigate({ pathname: location.pathname, search: params.toString() });
      return;
    }
    if (mode !== "demo") return;
    if (data.business) demoWorkspacesRef.current[data.business.id] = data;
    const target = demoWorkspacesRef.current[businessId];
    if (!target) return;
    setData(target);
    const params = new URLSearchParams(location.search);
    params.set("business", businessId);
    navigate({ pathname: location.pathname, search: params.toString() });
  }, [mode, data, location.pathname, location.search, navigate]);

  const createBusiness = useCallback(async (input: Partial<Business> & { name: string; slug: string; category: string }) => {
    const slug = slugify(input.slug || input.name);
    const business: Business = {
      id: uuid(), slug, name: input.name, category: input.category, location: input.location || "",
      tagline: input.tagline || "Everything your business needs, in one place.", description: input.description || "",
      heroImageUrl: input.heroImageUrl || "/images/merqato/resort-hero.jpg", accentColor: input.accentColor || "#d6a83e",
      headingFont: input.headingFont || "Playfair Display", bodyFont: input.bodyFont || "DM Sans", published: false,
      features: input.features || ["menu", "contact"], phone: input.phone || "", email: input.email || "", address: input.address || "",
      googleMapsUrl: input.googleMapsUrl || "", googleReviewUrl: input.googleReviewUrl || "", wifiName: input.wifiName || "",
      wifiPassword: input.wifiPassword || "", facebookUrl: input.facebookUrl || "", instagramUrl: input.instagramUrl || "",
      tripadvisorUrl: input.tripadvisorUrl || "", paymentMethods: input.paymentMethods || [], templateId: input.templateId,
    };
    if (mode === "live") {
      const created = await live.createBusiness(business);
      setOwnerBusinesses((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      return created;
    }
    if (data.business) demoWorkspacesRef.current[data.business.id] = data;
    const workspace = { business, menu: [], orders: [], bookings: [], feedback: [], tags: [], scans: [], promotions: [], staff: [{ id: makeId("staff"), businessId: business.id, name: "Business owner", email: input.email || "owner@example.com", role: "owner" as const, permissions: ["*"] }], loyalty: [], metrics: { scans: 0, orders: 0, bookings: 0, reviews: 0 } };
    demoWorkspacesRef.current[business.id] = workspace;
    setData(workspace);
    setOwnerBusinesses((current) => [business, ...current.filter((item) => item.id !== business.id)]);
    return business;
  }, [mode, data]);

  const value = useMemo<WorkspaceContextValue>(() => ({
    mode, data, ownerBusinesses, state, error, authenticated, startDemo, startLive, resetDemo, refresh, signIn, signOut,
    updateBusiness, saveMenuItem, createOrder, updateOrderStatus, requestPaymentVerification, createBooking,
    updateBookingStatus, submitFeedback, updateFeedbackStatus, recordScan, savePromotion, saveTag, inviteStaff,
    updateLoyaltyStamps, createBusiness, selectBusiness,
  }), [mode, data, ownerBusinesses, state, error, authenticated, startDemo, startLive, resetDemo, refresh, signIn, signOut, updateBusiness, saveMenuItem, createOrder, updateOrderStatus, requestPaymentVerification, createBooking, updateBookingStatus, submitFeedback, updateFeedbackStatus, recordScan, savePromotion, saveTag, inviteStaff, updateLoyaltyStamps, createBusiness, selectBusiness]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}

export function isDemoBusiness(data: WorkspaceData) {
  return data.business?.id === demoBusinessId;
}
