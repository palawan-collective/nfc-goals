export type PaymentMethodKey = "gcash" | "qrph" | "maya" | "bank" | "custom";

export type PaymentMethod = {
  id: string;
  methodKey?: PaymentMethodKey;
  name: string;
  kind: "manual" | "link";
  enabled: boolean;
  instructions: string;
  paymentUrl?: string;
  qrCodeUrl?: string;
  accountName?: string;
  accountNumber?: string;
  bankName?: string;
  displayOrder?: number;
  /** False keeps an incomplete live method out of the guest payment page. */
  configured?: boolean;
  /** Demo placeholders are never treated as real payment destinations. */
  isPlaceholder?: boolean;
};

/** What guests read besides the menu, rooms and offers. Edited in My Digital Hub. A part left empty is not on the guest page. */
export type GuestInfo = {
  stayTitle: string;
  /** Under the rooms: check-in times, extra beds, house rules. */
  stayNotes: string;
  experiencesTitle: string;
  experiences: Array<{ title: string; description: string; imageUrl: string }>;
  /** What a guest can ask for on the booking page. */
  services: Array<{ name: string }>;
  bookingNote: string;
  arrivalIntro: string;
  arrival: Array<{ title: string; description: string }>;
  included: string;
  websiteUrl: string;
  googleScore: string;
  googleCount: string;
  bookingScore: string;
  bookingCount: string;
  bookingCategories: Array<{ label: string; score: string }>;
};

export type Business = {
  id: string;
  slug: string;
  name: string;
  category: string;
  location: string;
  tagline: string;
  description: string;
  logoUrl?: string;
  heroImageUrl: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  published: boolean;
  features: string[];
  phone: string;
  email: string;
  address: string;
  googleMapsUrl: string;
  googleReviewUrl: string;
  wifiName: string;
  wifiPassword: string;
  facebookUrl: string;
  instagramUrl: string;
  tripadvisorUrl: string;
  guestInfo?: Partial<GuestInfo>;
  paymentMethods: PaymentMethod[];
  templateId?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type MenuItem = {
  id: string;
  businessId: string;
  category: string;
  name: string;
  description: string;
  price: number;
  /** What it costs the business. Only the team sees it. Missing until someone enters it. */
  cost?: number;
  imageUrl: string;
  available: boolean;
  special: boolean;
  displayOrder: number;
};

export type OrderItem = {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  /** What one cost the business. Missing when nobody had entered it. */
  cost?: number;
  /** Revenue group such as "Stays", "Breakfast extras" or "Bar & drinks". */
  category?: string;
};

export type PaymentStatus = "pending" | "pending_verification" | "paid" | "failed" | "refunded";
export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
export type OrderChannel = "qr" | "nfc" | "front-desk";

export type Order = {
  id: string;
  businessId: string;
  reference: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentReference?: string;
  paymentNote?: string;
  createdAt: string;
  /** High-level revenue group for single-category charges. */
  category?: string;
  channel?: OrderChannel;
  roomNumber?: string;
  paidAt?: string;
  refundedAt?: string;
  refundedAmount?: number;
  note?: string;
  /** True for seeded sample transactions in the browser-local build workspace. */
  sample?: boolean;
  updatedAt?: string;
};

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type Booking = {
  id: string;
  businessId: string;
  service: string;
  guestName: string;
  phone: string;
  requestedDate: string;
  requestedTime: string;
  guests: number;
  notes: string;
  status: BookingStatus;
  createdAt: string;
  category?: string;
  sample?: boolean;
};

export type Feedback = {
  id: string;
  businessId: string;
  name: string;
  rating: number;
  message: string;
  isPrivate: boolean;
  status: "new" | "read" | "replied";
  createdAt: string;
  sample?: boolean;
};

export type QrTag = {
  id: string;
  businessId: string;
  label: string;
  location: string;
  tagKey: string;
  active: boolean;
  scanCount: number;
  createdAt?: string;
};

export type ScanEvent = {
  id: string;
  businessId: string;
  tagId?: string;
  tagKey?: string;
  source: "qr" | "nfc";
  createdAt: string;
};

export type Promotion = {
  id: string;
  businessId: string;
  title: string;
  description: string;
  imageUrl: string;
  active: boolean;
  startDate?: string;
  endDate?: string;
  displayOrder: number;
};

export type StaffMember = {
  id: string;
  businessId: string;
  userId?: string;
  name: string;
  email: string;
  role: "owner" | "manager" | "staff";
  permissions: string[];
  createdAt?: string;
};

export type StaffInvitation = {
  member: StaffMember;
  /** Present for live invitations; demo invitations stay browser-local. */
  invitationUrl?: string;
};

export type LoyaltyMember = {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  stamps: number;
  rewardCode: string;
  active: boolean;
  createdAt?: string;
};

export type BusinessTemplate = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  config: Record<string, unknown>;
  active: boolean;
};

export type WorkspaceMetrics = {
  scans: number;
  orders: number;
  bookings: number;
  reviews: number;
};

/** Sample stock item for the browser-local workspace (bar, breakfast, boutique, guest gear). */
export type InventoryItem = {
  id: string;
  businessId: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  sample?: boolean;
};

/** Sample room inventory with illustrative nightly rate and cost. */
export type RoomType = {
  id: string;
  businessId: string;
  name: string;
  units: number;
  nightlyRate: number;
  nightlyCost: number;
  /** What guests read about it, with the name and the rate. */
  description?: string;
  imageUrl?: string;
  highlight?: string;
  details?: string;
  /** Made-up units and rates, for the demo only. Guests do not see them. */
  sample?: boolean;
};

export type WorkspaceData = {
  business: Business | null;
  menu: MenuItem[];
  orders: Order[];
  bookings: Booking[];
  feedback: Feedback[];
  tags: QrTag[];
  scans: ScanEvent[];
  promotions: Promotion[];
  staff: StaffMember[];
  loyalty: LoyaltyMember[];
  metrics: WorkspaceMetrics;
  /** Optional so live API responses and older stored workspaces keep working. */
  inventory?: InventoryItem[];
  rooms?: RoomType[];
  /** Public workspace only: true when the owner's AI connection is tested and the guest assistant is live. */
  guestAssistantEnabled?: boolean;
  /** Owner workspace only: room-based guest accounts. */
  passes?: GuestPass[];
  /** Public workspace only: the pass for this browser, when the guest has entered their room code. */
  guest?: GuestPortal | null;
};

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

export type GuestPortalOrder = {
  id: string;
  reference: string;
  customerName: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  paymentReference: string | null;
  createdAt: string;
};

export type GuestPortal = {
  pass: GuestPass | null;
  orders: GuestPortalOrder[];
  outstanding: number;
  settled: boolean;
};

export type NewOrder = Pick<Order, "customerName" | "customerPhone" | "items" | "total" | "paymentMethod" | "paymentReference" | "note" | "channel" | "category" | "roomNumber">;
export type NewBooking = Pick<Booking, "service" | "guestName" | "phone" | "requestedDate" | "requestedTime" | "guests" | "notes">;
export type NewFeedback = Pick<Feedback, "name" | "rating" | "message" | "isPrivate">;

/** Manual charge recorded from the owner workspace (browser-local build workspace). */
export type NewCharge = {
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  paymentMethod: string;
  category?: string;
  channel?: OrderChannel;
  note?: string;
};
