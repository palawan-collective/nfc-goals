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
};

export type PaymentStatus = "pending" | "pending_verification" | "paid" | "failed";
export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";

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

/** Room types for the overview "Rooms tonight" panel. Demo/mock today;
 * a rooms endpoint is planned (see roadmap). Only present when available. */
export type RoomSummary = {
  name: string;
  unitsOccupied: number;
  unitsTotal: number;
  /** Occupancy across the selected period, 0-100. */
  periodOccupancy?: number;
  /** Nightly rate in PHP, used for ADR/RevPAR. */
  rate?: number;
};

/** Stock lines for the overview "Stock watch" panel. Demo/mock today. */
export type StockItem = {
  name: string;
  unit: string;
  onHand: number;
  reorderAt: number;
  unitCost?: number;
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
  /** Optional demo/mock extensions; live API does not return these yet. */
  rooms?: RoomSummary[];
  stock?: StockItem[];
};

export type NewOrder = Pick<Order, "customerName" | "customerPhone" | "items" | "total" | "paymentMethod">;
export type NewBooking = Pick<Booking, "service" | "guestName" | "phone" | "requestedDate" | "requestedTime" | "guests" | "notes">;
export type NewFeedback = Pick<Feedback, "name" | "rating" | "message" | "isPrivate">;
