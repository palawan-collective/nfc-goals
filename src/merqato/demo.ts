import type { BusinessTemplate, RoomSummary, StockItem, WorkspaceData } from "./types";

export const demoBusinessId = "10000000-0000-4000-8000-000000000001";

/** Mock room/stock data for the new-format overview panels (x.merqato.digital).
 * Live endpoints for rooms/inventory are planned; until then these are demo-only. */
export const demoRooms: RoomSummary[] = [
  { name: "Ocean Suite", unitsOccupied: 1, unitsTotal: 2, periodOccupancy: 38, rate: 4500 },
  { name: "Coconut Cottage", unitsOccupied: 1, unitsTotal: 2, periodOccupancy: 37, rate: 3200 },
  { name: "Mango Bungalow", unitsOccupied: 2, unitsTotal: 3, periodOccupancy: 54, rate: 3800 },
  { name: "Pitugo Village", unitsOccupied: 1, unitsTotal: 4, periodOccupancy: 25, rate: 2200 },
];

export const demoStockItems: StockItem[] = [
  { name: "Reef-safe sunscreen", unit: "bottles", onHand: 0, reorderAt: 8, unitCost: 450 },
  { name: "Granola", unit: "kg", onHand: 6, reorderAt: 8, unitCost: 380 },
  { name: "Local rum", unit: "bottles", onHand: 5, reorderAt: 6, unitCost: 650 },
  { name: "Calamansi", unit: "kg", onHand: 4, reorderAt: 6, unitCost: 120 },
  { name: "Coconut water", unit: "litres", onHand: 42, reorderAt: 10, unitCost: 90 },
  { name: "Fresh fish catch", unit: "kg", onHand: 18, reorderAt: 5, unitCost: 520 },
];

export function createDemoData(): WorkspaceData {
  return {
    business: {
      id: demoBusinessId,
      slug: "island-escape",
      name: "The Island Escape",
      category: "Resort & Restaurant",
      location: "San Vicente, Palawan",
      tagline: "Your stay, dining and island experience — all in one place.",
      description: "A tropical hideaway with thoughtful dining, restful rooms, island adventures and attentive guest care.",
      heroImageUrl: "/images/merqato/resort-hero.jpg",
      accentColor: "#d6a83e",
      headingFont: "Playfair Display",
      bodyFont: "DM Sans",
      published: true,
      features: ["menu", "orders", "bookings", "payments", "wifi", "promotions", "rewards", "reviews", "feedback", "contact", "tours", "spa"],
      phone: "+63 915 000 0000",
      email: "hello@islandescape.demo",
      address: "San Vicente, Palawan, Philippines",
      googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=San+Vicente+Palawan",
      googleReviewUrl: "https://www.google.com/maps/search/?api=1&query=San+Vicente+Palawan",
      wifiName: "IslandEscape_Guest",
      wifiPassword: "islandguest2026",
      facebookUrl: "https://www.facebook.com/",
      instagramUrl: "https://www.instagram.com/",
      tripadvisorUrl: "https://www.tripadvisor.com/",
      paymentMethods: [
        { id: "gcash", methodKey: "gcash", name: "GCash", kind: "manual", enabled: true, instructions: "DEMO PLACEHOLDER: send to the placeholder GCash number, then share the transaction reference with reception. Replace this before accepting payments.", accountName: "Demo Business — GCash", accountNumber: "+63 900 000 0000", qrCodeUrl: "", paymentUrl: "", displayOrder: 0, configured: true, isPlaceholder: true },
        { id: "maya", methodKey: "maya", name: "Maya", kind: "manual", enabled: true, instructions: "DEMO PLACEHOLDER: pay with the placeholder Maya number and present the confirmation screen to reception. Replace this before accepting payments.", accountName: "Demo Business — Maya", accountNumber: "+63 900 000 0001", qrCodeUrl: "", paymentUrl: "", displayOrder: 2, configured: true, isPlaceholder: true },
        { id: "qrph", methodKey: "qrph", name: "QR Ph", kind: "manual", enabled: true, instructions: "DEMO PLACEHOLDER: upload the business QR Ph image before accepting payments. No real QR code is configured in this demo.", accountName: "Demo Business — QR Ph", accountNumber: "", bankName: "", qrCodeUrl: "", paymentUrl: "", displayOrder: 1, configured: true, isPlaceholder: true },
        { id: "bank", methodKey: "bank", name: "Bank transfer", kind: "manual", enabled: true, instructions: "DEMO PLACEHOLDER: use the placeholder bank details and keep your transfer reference. Replace these details before accepting payments.", accountName: "Demo Business — Bank", accountNumber: "0000 0000 0000", bankName: "Demo Bank", qrCodeUrl: "", paymentUrl: "", displayOrder: 3, configured: true, isPlaceholder: true },
      ],
      templateId: "resort",
      createdAt: "2026-11-01T08:00:00.000Z",
      updatedAt: "2026-12-18T08:00:00.000Z",
    },
    menu: [
      { id: "menu-1", businessId: demoBusinessId, category: "From the Grill", name: "Grilled Island Lobster", description: "Charred lobster, garlic butter, calamansi and fresh herbs.", price: 1850, imageUrl: "/images/merqato/menu-lobster.jpg", available: true, special: true, displayOrder: 1 },
      { id: "menu-2", businessId: demoBusinessId, category: "From the Grill", name: "Palawan Catch", description: "Grilled local fish, coconut rice and garden vegetables.", price: 780, imageUrl: "/images/merqato/resort-hero.jpg", available: true, special: false, displayOrder: 2 },
      { id: "menu-3", businessId: demoBusinessId, category: "Island Favourites", name: "Tropical Garden Bowl", description: "Seasonal vegetables, grains, avocado and citrus dressing.", price: 420, imageUrl: "/images/merqato/guest-services.jpg", available: true, special: false, displayOrder: 3 },
      { id: "menu-4", businessId: demoBusinessId, category: "Island Favourites", name: "Sunset Cocktail", description: "Calamansi, pineapple, coconut and a touch of spice.", price: 280, imageUrl: "/images/merqato/tours-lagoon.jpg", available: true, special: false, displayOrder: 4 },
      { id: "menu-5", businessId: demoBusinessId, category: "From the Grill", name: "Chef’s Tasting Plate", description: "A rotating selection of island ingredients prepared by our kitchen team.", price: 1250, imageUrl: "/images/merqato/menu-lobster.jpg", available: false, special: false, displayOrder: 5 },
    ],
    orders: [
      { id: "order-1", businessId: demoBusinessId, reference: "ORD-1247", customerName: "Angel Cruz", customerPhone: "+63 917 555 0142", items: [{ menuItemId: "menu-1", name: "Grilled Island Lobster", price: 1850, quantity: 1 }, { menuItemId: "menu-4", name: "Sunset Cocktail", price: 280, quantity: 2 }], total: 2410, paymentMethod: "GCash", paymentStatus: "pending_verification", orderStatus: "confirmed", paymentReference: "GC-884210", createdAt: "2026-12-18T07:52:00.000Z" },
      { id: "order-2", businessId: demoBusinessId, reference: "ORD-1246", customerName: "Marco Diaz", customerPhone: "+63 918 555 0188", items: [{ menuItemId: "menu-2", name: "Palawan Catch", price: 780, quantity: 2 }], total: 1560, paymentMethod: "Cash at counter", paymentStatus: "pending", orderStatus: "preparing", createdAt: "2026-12-18T07:41:00.000Z" },
      { id: "order-3", businessId: demoBusinessId, reference: "ORD-1245", customerName: "Lisa Tan", customerPhone: "+63 920 555 0119", items: [{ menuItemId: "menu-3", name: "Tropical Garden Bowl", price: 420, quantity: 1 }], total: 420, paymentMethod: "Cash at counter", paymentStatus: "pending", orderStatus: "ready", createdAt: "2026-12-18T07:18:00.000Z" },
    ],
    bookings: [
      { id: "booking-1", businessId: demoBusinessId, service: "Island tour", guestName: "Nina Reyes", phone: "+63 917 555 0101", requestedDate: "2026-12-21", requestedTime: "09:00", guests: 4, notes: "Please include snorkelling equipment.", status: "pending", createdAt: "2026-12-18T07:55:00.000Z" },
      { id: "booking-2", businessId: demoBusinessId, service: "Spa treatment", guestName: "Paolo Garcia", phone: "+63 918 555 0102", requestedDate: "2026-12-20", requestedTime: "15:30", guests: 2, notes: " poolside treatment preferred", status: "confirmed", createdAt: "2026-12-18T07:45:00.000Z" },
      { id: "booking-3", businessId: demoBusinessId, service: "Dinner reservation", guestName: "Sara Lim", phone: "+63 920 555 0103", requestedDate: "2026-12-19", requestedTime: "18:30", guests: 2, notes: "Window table if available.", status: "pending", createdAt: "2026-12-18T07:30:00.000Z" },
    ],
    feedback: [
      { id: "feedback-1", businessId: demoBusinessId, name: "Karen Uy", rating: 5, message: "The team made our anniversary feel special. The sunset dinner was wonderful.", isPrivate: false, status: "new", createdAt: "2026-12-18T07:58:00.000Z" },
      { id: "feedback-2", businessId: demoBusinessId, name: "Daniel Roa", rating: 4, message: "Lovely pool area. Please have more shade available near the loungers.", isPrivate: true, status: "read", createdAt: "2026-12-18T07:36:00.000Z" },
      { id: "feedback-3", businessId: demoBusinessId, name: "Mika Sollano", rating: 5, message: "The island tour guide was knowledgeable and very friendly.", isPrivate: false, status: "replied", createdAt: "2026-12-18T07:12:00.000Z" },
    ],
    tags: [
      { id: "tag-1", businessId: demoBusinessId, label: "Reception", location: "Main reception desk", tagKey: "reception", active: true, scanCount: 4821 },
      { id: "tag-2", businessId: demoBusinessId, label: "Table 01", location: "Pool restaurant", tagKey: "table-01", active: true, scanCount: 3264 },
      { id: "tag-3", businessId: demoBusinessId, label: "Room 101", location: "Ocean view room", tagKey: "room-101", active: true, scanCount: 2418 },
      { id: "tag-4", businessId: demoBusinessId, label: "Pool Bar", location: "Poolside bar", tagKey: "pool-bar", active: true, scanCount: 1984 },
    ],
    scans: [
      { id: "scan-1", businessId: demoBusinessId, tagId: "tag-1", source: "qr", createdAt: "2026-12-18T07:59:00.000Z" },
      { id: "scan-2", businessId: demoBusinessId, tagId: "tag-2", source: "nfc", createdAt: "2026-12-18T07:54:00.000Z" },
    ],
    promotions: [
      { id: "promo-1", businessId: demoBusinessId, title: "20% OFF on Island Tours", description: "Book this week and enjoy 20% off selected island adventures.", imageUrl: "/images/merqato/tours-lagoon.jpg", active: true, displayOrder: 1 },
      { id: "promo-2", businessId: demoBusinessId, title: "A slower kind of luxury", description: "Enjoy a complementary spa consultation with any two-night stay.", imageUrl: "/images/merqato/spa-service.jpg", active: true, displayOrder: 2 },
    ],
    staff: [
      { id: "staff-1", businessId: demoBusinessId, name: "Maria Santos", email: "owner@islandescape.demo", role: "owner", permissions: ["*"] },
      { id: "staff-2", businessId: demoBusinessId, name: "Jose Reyes", email: "jose@islandescape.demo", role: "manager", permissions: ["menu:edit", "orders:manage", "bookings:manage"] },
    ],
    loyalty: [
      { id: "loyalty-1", businessId: demoBusinessId, name: "Karen Uy", phone: "+63 917 555 0142", stamps: 7, rewardCode: "ISLE-7K2P", active: true },
      { id: "loyalty-2", businessId: demoBusinessId, name: "Daniel Roa", phone: "+63 918 555 0188", stamps: 3, rewardCode: "ISLE-3M9Q", active: true },
    ],
    metrics: { scans: 12487, orders: 892, bookings: 124, reviews: 648 },
    rooms: demoRooms,
    stock: demoStockItems,
  };
}

export const businessTemplates: BusinessTemplate[] = [
  { id: "resort", slug: "resort", name: "Resorts", category: "Hospitality", description: "Dining, rooms, spa, tours and guest services together.", features: ["menu", "orders", "bookings", "tours", "spa", "wifi", "promotions", "feedback", "contact"], config: { accentColor: "#d6a83e" }, active: true },
  { id: "hotel", slug: "hotel", name: "Hotels", category: "Hospitality", description: "Rooms, amenities, dining and everything guests need.", features: ["bookings", "menu", "wifi", "contact", "feedback"], config: { accentColor: "#287c78" }, active: true },
  { id: "restaurant", slug: "restaurant", name: "Restaurants", category: "Food & Drink", description: "Menus, ordering, reservations and guest feedback.", features: ["menu", "orders", "bookings", "promotions", "feedback"], config: { accentColor: "#c64b3c" }, active: true },
  { id: "cafe", slug: "cafe", name: "Cafés", category: "Food & Drink", description: "A digital menu, ordering, loyalty and customer feedback.", features: ["menu", "orders", "rewards", "feedback"], config: { accentColor: "#8a5a3c" }, active: true },
  { id: "tours", slug: "tours", name: "Tours & Activities", category: "Travel", description: "Packages and booking requests.", features: ["bookings", "promotions", "contact", "feedback"], config: { accentColor: "#1683a0" }, active: true },
  { id: "services", slug: "services", name: "Service Businesses", category: "Services", description: "Service catalogues, appointments and rewards.", features: ["bookings", "menu", "rewards", "feedback"], config: { accentColor: "#6c5b9e" }, active: true },
  { id: "retail", slug: "retail", name: "Retail", category: "Retail", description: "Products, prices, ordering, promotions and loyalty.", features: ["menu", "orders", "promotions", "rewards"], config: { accentColor: "#287a4b" }, active: true },
];
