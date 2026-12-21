import type {
  Booking, BookingStatus, Feedback, InventoryItem, LoyaltyMember, Order, OrderItem,
  OrderChannel, OrderStatus, PaymentStatus, RoomType, ScanEvent,
} from "./types";
import { addDays, businessDateKey, businessDayStart, businessWeekday, DAY_MS } from "./businessTime";

/**
 * Deterministic sample ledger for the browser-local Cayo Coco workspace.
 *
 * Everything generated here is SAMPLE data for proving the dashboard works:
 * transaction references, guests, amounts, costs, room units, stock levels and
 * feedback are illustrative. Real resort facts (room type names, services,
 * ₱300 extra breakfast, cash/PayPal payment methods) are kept in demo.ts and
 * cayoCoco.ts.
 */

export type SampleProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
};

type RoomSeed = { id: string; name: string; units: number; nightlyRate: number; nightlyCost: number };

export const SAMPLE_ROOM_SEEDS: RoomSeed[] = [
  { id: "room-ocean-suite", name: "Ocean Suite", units: 2, nightlyRate: 5200, nightlyCost: 1650 },
  { id: "room-coconut-cottage", name: "Coconut Cottage", units: 2, nightlyRate: 3600, nightlyCost: 1100 },
  { id: "room-mango-bungalow", name: "Mango Bungalow", units: 3, nightlyRate: 2800, nightlyCost: 900 },
  { id: "room-pitugo-village", name: "Pitugo Village", units: 4, nightlyRate: 1200, nightlyCost: 380 },
];

/** Illustrative unit costs and sample rates; the breakfast items keep the official ₱300 extra-breakfast price. */
export const sampleProducts: SampleProduct[] = [
  // Stays — sample nightly rates and unit counts
  ...SAMPLE_ROOM_SEEDS.map((room) => ({ id: room.id, name: room.name, category: "Stays", price: room.nightlyRate, cost: room.nightlyCost })),
  // Official breakfast menu extras (₱300 per extra breakfast)
  { id: "menu-1", name: "Tropical Smoothie Bowl", category: "Breakfast extras", price: 300, cost: 105 },
  { id: "menu-2", name: "Pancakes", category: "Breakfast extras", price: 300, cost: 90 },
  { id: "menu-3", name: "Cinnamon Porridge", category: "Breakfast extras", price: 300, cost: 80 },
  { id: "menu-4", name: "Eggcellent Morning", category: "Breakfast extras", price: 300, cost: 115 },
  { id: "menu-5", name: "Get Your Vitamins", category: "Breakfast extras", price: 300, cost: 85 },
  // Bar — real menu items are "ask at the bar"; these are sample charges
  { id: "bar-cocktail", name: "Misty's Bar cocktail", category: "Bar & drinks", price: 380, cost: 140 },
  { id: "bar-calamansi", name: "Calamansi rum sour", category: "Bar & drinks", price: 320, cost: 110 },
  { id: "bar-beer", name: "San Miguel Pale Pilsen", category: "Bar & drinks", price: 160, cost: 78 },
  { id: "bar-buko", name: "Fresh buko juice", category: "Bar & drinks", price: 150, cost: 45 },
  { id: "bar-wine", name: "House wine (glass)", category: "Bar & drinks", price: 350, cost: 160 },
  // Tours & activities — real services, sample charge amounts
  { id: "tour-island-hopping", name: "Island hopping tour", category: "Tours & activities", price: 2500, cost: 1100 },
  { id: "tour-scuba", name: "Discover Scuba Diving", category: "Tours & activities", price: 5500, cost: 3200 },
  { id: "tour-fun-dive", name: "Certified fun dives", category: "Tours & activities", price: 5000, cost: 2900 },
  { id: "tour-fishing", name: "Fishing tour with the locals", category: "Tours & activities", price: 1800, cost: 700 },
  // Spa & wellness — sample charge amount
  { id: "spa-massage", name: "Kalachuchi Spa massage", category: "Spa & wellness", price: 1200, cost: 400 },
  // Beach dining — sample charge amount
  { id: "dining-private", name: "Private dinner on the beach", category: "Beach dining", price: 3500, cost: 1300 },
  // Boutique — sample stock and prices
  { id: "shop-sarong", name: "Handwoven Palawan sarong", category: "Boutique", price: 950, cost: 420 },
  { id: "shop-pearl", name: "Freshwater pearl pendant", category: "Boutique", price: 1800, cost: 800 },
  { id: "shop-rashguard", name: "Reef-safe rash guard", category: "Boutique", price: 1250, cost: 620 },
];

export const sampleCategoryOrder = [
  "Stays",
  "Breakfast extras",
  "Bar & drinks",
  "Tours & activities",
  "Spa & wellness",
  "Beach dining",
  "Boutique",
];

const productIndex = new Map(sampleProducts.map((product) => [product.id, product]));
const productByName = new Map(sampleProducts.map((product) => [product.name.toLowerCase(), product]));

export function sampleProductById(id: string) {
  return productIndex.get(id);
}

export function sampleProductByName(name: string) {
  return productByName.get(name.trim().toLowerCase());
}

export function sampleProductsInCategory(category: string) {
  return sampleProducts.filter((product) => product.category === category);
}

export function buildSampleRooms(businessId: string): RoomType[] {
  return SAMPLE_ROOM_SEEDS.map((room) => ({
    id: room.id,
    businessId,
    name: room.name,
    units: room.units,
    nightlyRate: room.nightlyRate,
    nightlyCost: room.nightlyCost,
    sample: true,
  }));
}

export function buildSampleInventory(businessId: string): InventoryItem[] {
  const stock: Array<[string, string, string, string, number, number, number]> = [
    ["inv-eggs", "Eggs (tray of 30)", "Breakfast", "trays", 18, 12, 280],
    ["inv-fruit", "Seasonal fruit", "Breakfast", "kg", 26, 15, 120],
    ["inv-granola", "Granola", "Breakfast", "kg", 6, 8, 380],
    ["inv-coconut", "Coconut milk", "Breakfast", "litres", 14, 10, 110],
    ["inv-coffee", "Local coffee beans", "Breakfast", "kg", 9, 6, 650],
    ["inv-beer", "San Miguel Pale Pilsen", "Bar", "bottles", 96, 72, 62],
    ["inv-rum", "Local rum", "Bar", "bottles", 5, 6, 420],
    ["inv-wine", "House wine", "Bar", "bottles", 18, 12, 520],
    ["inv-calamansi", "Calamansi", "Bar", "kg", 4, 6, 90],
    ["inv-water", "Purified drinking water", "Operations", "5-gal containers", 20, 12, 60],
    ["inv-sunscreen", "Reef-safe sunscreen", "Boutique", "bottles", 0, 8, 340],
    ["inv-snorkel", "Snorkelling masks (guest use)", "Guest gear", "sets", 9, 5, 650],
    ["inv-vest", "Life vests (guest use)", "Guest gear", "vests", 14, 8, 900],
    ["inv-paddles", "Kayak paddles", "Guest gear", "paddles", 6, 4, 550],
  ];
  return stock.map(([id, name, category, unit, quantity, reorderLevel, unitCost]) => ({
    id, businessId, name, category, unit, quantity, reorderLevel, unitCost, sample: true,
  }));
}

const CASH = "Cash at the resort";
const PAYPAL = "PayPal";

type Guest = { name: string; phone: string };

const FIXED_GUESTS: Guest[] = [
  { name: "Maya Villanueva", phone: "+63 917 555 0142" },
  { name: "Liam Foster", phone: "+63 918 555 0188" },
  { name: "Sofia Mendes", phone: "+63 920 555 0119" },
  { name: "Nina Reyes", phone: "+63 917 555 0101" },
  { name: "Marco Diaz", phone: "+63 918 555 0102" },
  { name: "Sara Lim", phone: "+63 920 555 0103" },
  { name: "Anna Weber", phone: "+63 915 555 0104" },
  { name: "Paolo Garcia", phone: "+63 917 555 0105" },
  { name: "Ava Thompson", phone: "+63 917 555 0143" },
  { name: "Lukas Meyer", phone: "+63 918 555 0189" },
  { name: "Priya Nair", phone: "+63 920 555 0121" },
  { name: "Tom Becker", phone: "+63 917 555 0122" },
  { name: "Elena Rossi", phone: "+63 918 555 0123" },
  { name: "Jonas Weber", phone: "+63 915 555 0124" },
  { name: "Aiko Tanaka", phone: "+63 917 555 0125" },
  { name: "Hannah Kim", phone: "+63 920 555 0126" },
  { name: "Daniel Okafor", phone: "+63 918 555 0127" },
  { name: "Chloe Martin", phone: "+63 917 555 0128" },
  { name: "Rafael Santos", phone: "+63 915 555 0129" },
  { name: "Ingrid Larsen", phone: "+63 920 555 0130" },
  { name: "Diego Morales", phone: "+63 917 555 0131" },
  { name: "Leila Karim", phone: "+63 918 555 0132" },
  { name: "Ben Carter", phone: "+63 915 555 0133" },
  { name: "Yuki Sato", phone: "+63 917 555 0134" },
  { name: "Clara Jensen", phone: "+63 920 555 0135" },
  { name: "Mateo Cruz", phone: "+63 918 555 0136" },
  { name: "Zoe Bennett", phone: "+63 917 555 0137" },
  { name: "Omar Farouk", phone: "+63 915 555 0138" },
];

const FIRST_NAMES = [
  "Isla", "Tessa", "Kwame", "Rina", "Felix", "Nadia", "Sam", "Hugo", "Mei", "Arjun",
  "Freya", "Tobias", "Camila", "Idris", "Lotte", "Kenji", "Amara", "Victor", "Noor", "Elias",
  "Mira", "Theo", "Anika", "Ruben", "Sanne", "Kofi", "Lucia", "Marek", "Yara", "Finn",
  "Dara", "Oskar", "Naomi", "Pablo", "Ines", "Kiran", "Alba", "Nils", "Zara", "Emil",
];
const LAST_NAMES = [
  "Navarro", "Silva", "Kowalski", "Andersen", "Tran", "Ramos", "Bautista", "Hoffmann", "Haddad", "Larsen",
  "Osei", "Vargas", "Lindqvist", "Mensah", "Duarte", "Suzuki", "Kaur", "Moreau", "Petersen", "Castillo",
  "Ibrahim", "Novak", "Ferreira", "Ohara", "Sandoval", "Berger", "Yilmaz", "Quinto", "Mahoney", "Rahman",
];

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SampleLedger = {
  orders: Order[];
  bookings: Booking[];
  feedback: Feedback[];
  loyalty: LoyaltyMember[];
  scans: ScanEvent[];
  inventory: InventoryItem[];
  rooms: RoomType[];
};

const HISTORY_DAYS = 89; // 90 business days including today

export function buildSampleLedger(businessId: string, now: Date = new Date()): SampleLedger {
  const rng = mulberry32(20261221);
  const int = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
  const chance = (p: number) => rng() < p;
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rng() * list.length)];
  const todayStart = businessDayStart(now);
  const nowMs = now.getTime();
  const nowHour = Math.floor((nowMs - todayStart.getTime()) / 3_600_000);

  const guests: Guest[] = [...FIXED_GUESTS];
  for (let index = 0; guests.length < 220; index += 1) {
    const first = FIRST_NAMES[index % FIRST_NAMES.length];
    const last = LAST_NAMES[(index * 7 + Math.floor(index / FIRST_NAMES.length) * 3) % LAST_NAMES.length];
    const prefix = ["917", "918", "920", "915", "916", "905", "906", "907"][index % 8];
    guests.push({ name: `${first} ${last}`, phone: `+63 ${prefix} 555 ${String(4000 + index).slice(-4)}` });
  }
  const pickGuest = (): Guest => (chance(0.3) ? guests[int(0, FIXED_GUESTS.length - 1)] : guests[int(FIXED_GUESTS.length, guests.length - 1)]);

  const dayStart = (daysAgo: number) => new Date(todayStart.getTime() - daysAgo * DAY_MS);
  const stamp = (daysAgo: number, hour: number, minute: number) =>
    new Date(dayStart(daysAgo).getTime() + hour * 3_600_000 + minute * 60_000).toISOString();
  /** Timestamp for today that is never later than `now`. */
  const todayStamp = (hour: number, minute: number) => {
    const candidate = todayStart.getTime() + hour * 3_600_000 + minute * 60_000;
    const safe = Math.min(candidate, nowMs - 12 * 60_000);
    return new Date(Math.max(todayStart.getTime() + 60_000, safe)).toISOString();
  };
  const minutesAgo = (minutes: number) => new Date(Math.max(todayStart.getTime() + 60_000, nowMs - minutes * 60_000)).toISOString();
  const seasonFor = (daysAgo: number) => (daysAgo <= 14 ? 1.18 : daysAgo <= 30 ? 1.08 : 1);

  const orders: Order[] = [];
  const bookings: Booking[] = [];
  const product = (id: string) => {
    const found = productIndex.get(id);
    if (!found) throw new Error(`Unknown sample product ${id}`);
    return found;
  };
  const line = (id: string, quantity: number): OrderItem => {
    const item = product(id);
    return { menuItemId: item.id, name: item.name, price: item.price, quantity, cost: item.cost, category: item.category };
  };
  const BREAKFAST_IDS = ["menu-1", "menu-2", "menu-3", "menu-4", "menu-5"];
  const BAR_IDS = ["bar-cocktail", "bar-calamansi", "bar-beer", "bar-buko", "bar-wine"];
  const BOUTIQUE_IDS = ["shop-sarong", "shop-pearl", "shop-rashguard"];

  type Draft = {
    guest: Guest;
    items: OrderItem[];
    channel: OrderChannel;
    createdAt: string;
    daysAgo: number;
    kind: "stay" | "service" | "food";
    roomNumber?: string;
    note?: string;
    force?: { orderStatus: OrderStatus; paymentStatus: PaymentStatus; paymentMethod?: string; paymentReference?: string };
  };

  const drafts: Draft[] = [];

  // ---------- Stays: simulate room occupancy per unit so nights never exceed capacity ----------
  const rooms = buildSampleRooms(businessId);
  const roomPrefixes: Record<string, string> = {
    "room-ocean-suite": "OS",
    "room-coconut-cottage": "CC",
    "room-mango-bungalow": "MB",
    "room-pitugo-village": "PV",
  };
  for (const room of rooms) {
    for (let unit = 0; unit < room.units; unit += 1) {
      let dayIndex = 0;
      while (dayIndex <= HISTORY_DAYS) {
        const daysAgo = HISTORY_DAYS - dayIndex;
        const date = dayStart(daysAgo);
        const weekday = businessWeekday(date);
        const weekend = weekday === 5 || weekday === 6 || weekday === 0 ? 1.25 : 1;
        const pStart = Math.min(0.42, 0.2 * weekend * seasonFor(daysAgo));
        if (rng() < pStart) {
          const nights = int(1, 4);
          const createdAt = daysAgo === 0
            ? todayStamp(int(Math.max(6, nowHour - 4), Math.max(6, nowHour)), int(0, 55))
            : stamp(daysAgo, int(9, 15), int(0, 55));
          drafts.push({
            guest: pickGuest(),
            items: [line(room.id, nights)],
            channel: "front-desk",
            createdAt,
            daysAgo,
            kind: "stay",
            roomNumber: `${roomPrefixes[room.id] || "RM"}-${unit + 1}`,
            note: `Sample stay · ${nights} ${nights === 1 ? "night" : "nights"} in ${room.name}`,
          });
          dayIndex += nights;
        } else {
          dayIndex += 1;
        }
      }
    }
  }

  // ---------- Daily activity for the last 89 days ----------
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 1; daysAgo -= 1) {
    const date = dayStart(daysAgo);
    const weekday = businessWeekday(date);
    const weekend = weekday === 5 || weekday === 6 || weekday === 0;
    const season = seasonFor(daysAgo);
    const guest = () => pickGuest();

    // Breakfast extras
    const breakfastCount = Math.max(1, Math.round((1.5 + (weekend ? 0.7 : 0) + rng() * 1.2) * season));
    for (let index = 0; index < breakfastCount; index += 1) {
      const items: OrderItem[] = [];
      const itemKinds = int(1, 2);
      for (let k = 0; k < itemKinds; k += 1) items.push(line(pick(BREAKFAST_IDS), int(1, 3)));
      drafts.push({
        guest: guest(),
        items,
        channel: chance(0.55) ? "qr" : chance(0.65) ? "nfc" : "front-desk",
        createdAt: stamp(daysAgo, int(6, 9), int(0, 59)),
        daysAgo,
        kind: "food",
      });
    }

    // Bar tabs
    const barCount = Math.max(1, Math.round((1.4 + (weekend ? 0.8 : 0) + rng() * 1.2) * season));
    for (let index = 0; index < barCount; index += 1) {
      const items: OrderItem[] = [];
      const drinks = int(1, 3);
      for (let k = 0; k < drinks; k += 1) items.push(line(pick(BAR_IDS), 1));
      drafts.push({
        guest: guest(),
        items,
        channel: chance(0.5) ? "qr" : chance(0.6) ? "nfc" : "front-desk",
        createdAt: stamp(daysAgo, int(15, 21), int(0, 59)),
        daysAgo,
        kind: "food",
      });
    }

    // Tours
    const tourRoll = rng();
    if (tourRoll < 0.58 * Math.min(season, 1.15)) {
      const tourPick = rng();
      const items = tourPick < 0.42 ? [line("tour-island-hopping", 1)]
        : tourPick < 0.68 ? [line("tour-scuba", int(1, 3))]
          : tourPick < 0.84 ? [line("tour-fun-dive", int(1, 2))]
            : [line("tour-fishing", int(1, 2))];
      drafts.push({
        guest: guest(),
        items,
        channel: chance(0.45) ? "qr" : "nfc",
        createdAt: stamp(daysAgo, int(7, 11), int(0, 59)),
        daysAgo,
        kind: "service",
      });
    }

    // Spa (one masseuse on the island, so single treatments)
    if (chance(0.4 * Math.min(season, 1.15))) {
      drafts.push({
        guest: guest(),
        items: [line("spa-massage", 1)],
        channel: chance(0.6) ? "qr" : "nfc",
        createdAt: stamp(daysAgo, int(9, 16), int(0, 59)),
        daysAgo,
        kind: "service",
      });
    }

    // Private beach dinner
    if (chance(0.24 * Math.min(season, 1.2))) {
      drafts.push({
        guest: guest(),
        items: [line("dining-private", 1)],
        channel: "nfc",
        createdAt: stamp(daysAgo, int(8, 15), int(0, 59)),
        daysAgo,
        kind: "service",
      });
    }

    // Boutique
    if (chance(0.28 * Math.min(season, 1.15))) {
      drafts.push({
        guest: guest(),
        items: [line(pick(BOUTIQUE_IDS), 1)],
        channel: "qr",
        createdAt: stamp(daysAgo, int(9, 18), int(0, 59)),
        daysAgo,
        kind: "food",
      });
    }
  }

  // ---------- Today ----------
  const todayDrafts = (): Draft[] => {
    const list: Draft[] = [];
    const safeHour = (offsetMax: number) => int(Math.max(0, nowHour - offsetMax), Math.max(0, nowHour));
    const breakfastCount = int(2, 3);
    for (let index = 0; index < breakfastCount; index += 1) {
      const items: OrderItem[] = [];
      const kinds = int(1, 2);
      for (let k = 0; k < kinds; k += 1) items.push(line(pick(BREAKFAST_IDS), int(1, 2)));
      list.push({ guest: pickGuest(), items, channel: chance(0.55) ? "qr" : "nfc", createdAt: todayStamp(safeHour(7), int(0, 55)), daysAgo: 0, kind: "food" });
    }
    const barCount = int(1, 2);
    for (let index = 0; index < barCount; index += 1) {
      const items: OrderItem[] = [];
      const drinks = int(1, 2);
      for (let k = 0; k < drinks; k += 1) items.push(line(pick(BAR_IDS), 1));
      list.push({ guest: pickGuest(), items, channel: chance(0.5) ? "qr" : "nfc", createdAt: todayStamp(safeHour(4), int(0, 55)), daysAgo: 0, kind: "food" });
    }
    if (chance(0.8)) list.push({ guest: pickGuest(), items: [line("tour-island-hopping", 1)], channel: "nfc", createdAt: todayStamp(safeHour(5), int(5, 50)), daysAgo: 0, kind: "service" });
    if (chance(0.55)) list.push({ guest: pickGuest(), items: [line("spa-massage", 1)], channel: "qr", createdAt: todayStamp(safeHour(5), int(5, 50)), daysAgo: 0, kind: "service" });
    if (chance(0.5)) list.push({ guest: pickGuest(), items: [line(pick(BOUTIQUE_IDS), 1)], channel: "qr", createdAt: todayStamp(safeHour(6), int(5, 50)), daysAgo: 0, kind: "food" });
    if (chance(0.35)) list.push({ guest: pickGuest(), items: [line("dining-private", 1)], channel: "nfc", createdAt: todayStamp(safeHour(6), int(5, 50)), daysAgo: 0, kind: "service" });

    // The three most recent orders stay close to the earlier demo states.
    list.push({
      guest: FIXED_GUESTS[0],
      items: [line("menu-4", 2), line("menu-1", 2)],
      channel: "qr",
      createdAt: minutesAgo(32),
      daysAgo: 0,
      kind: "food",
      force: { orderStatus: "ready", paymentStatus: "pending", paymentMethod: CASH },
    });
    list.push({
      guest: FIXED_GUESTS[1],
      items: [line("menu-2", 1), line("menu-3", 2)],
      channel: "nfc",
      createdAt: minutesAgo(19),
      daysAgo: 0,
      kind: "food",
      force: { orderStatus: "preparing", paymentStatus: "pending", paymentMethod: CASH },
    });
    list.push({
      guest: FIXED_GUESTS[2],
      items: [line("menu-5", 2)],
      channel: "qr",
      createdAt: minutesAgo(8),
      daysAgo: 0,
      kind: "food",
      force: { orderStatus: "confirmed", paymentStatus: "pending_verification", paymentMethod: PAYPAL, paymentReference: "PP-4821" },
    });
    return list;
  };
  drafts.push(...todayDrafts());

  // ---------- Resolve order statuses and payments ----------
  const resolved: Array<Omit<Order, "reference" | "id">> = [];
  for (const draft of drafts) {
    const total = draft.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const createdAt = draft.createdAt;
    const createdMs = new Date(createdAt).getTime();
    const category = draft.items[0]?.category || "Other";
    const paymentMethod = draft.force?.paymentMethod ?? (chance(draft.kind === "stay" ? 0.48 : 0.56) ? CASH : PAYPAL);
    let paymentStatus: PaymentStatus = "pending";
    let orderStatus: OrderStatus = "completed";
    let paymentReference: string | undefined;
    let paymentNote: string | undefined;
    let paidAt: string | undefined;
    let refundedAt: string | undefined;
    let refundedAmount: number | undefined;

    const paypalRef = () => `PP-${int(1000, 9999)}`;
    const isPaypal = () => paymentMethod === PAYPAL;

    const cancel = () => {
      orderStatus = "cancelled";
      if (chance(0.55)) {
        paymentStatus = "refunded";
        refundedAmount = total;
        refundedAt = new Date(createdMs + int(6, 30) * 3_600_000).toISOString();
      } else {
        paymentStatus = "pending";
      }
    };

    if (draft.force) {
      orderStatus = draft.force.orderStatus;
      paymentStatus = draft.force.paymentStatus;
      paymentReference = draft.force.paymentReference;
      if (paymentStatus === "paid") paidAt = new Date(Math.min(nowMs, createdMs + 20 * 60_000)).toISOString();
    } else if (draft.daysAgo >= 2) {
      if (chance(0.055)) cancel();
      else {
        orderStatus = "completed";
        if (chance(draft.kind === "stay" ? 0.93 : 0.92)) {
          paymentStatus = "paid";
          paidAt = new Date(createdMs + (draft.kind === "stay" ? int(2, 5) : int(1, 8)) * 3_600_000).toISOString();
          if (isPaypal()) paymentReference = paypalRef();
        } else if (chance(0.4)) {
          paymentStatus = "pending_verification";
          paymentReference = isPaypal() ? paypalRef() : undefined;
          paymentNote = "Sample: reference recorded, awaiting verification.";
        } else paymentStatus = "pending";
      }
    } else if (draft.daysAgo === 1) {
      const roll = rng();
      if (roll < 0.055) cancel();
      else if (roll < 0.15) {
        orderStatus = chance(0.5) ? "preparing" : "ready";
        paymentStatus = chance(0.45) ? "paid" : chance(0.4) ? "pending_verification" : "pending";
        if (paymentStatus === "paid") paidAt = new Date(createdMs + 25 * 60_000).toISOString();
        if (paymentStatus === "pending_verification" && isPaypal()) paymentReference = paypalRef();
      } else {
        orderStatus = "completed";
        paymentStatus = chance(0.9) ? "paid" : chance(0.5) ? "pending_verification" : "pending";
        if (paymentStatus === "paid") paidAt = new Date(createdMs + int(1, 6) * 3_600_000).toISOString();
        if (paymentStatus !== "pending" && isPaypal()) paymentReference = paypalRef();
      }
    } else if (draft.kind === "stay" || draft.kind === "service") {
      orderStatus = "confirmed";
      paymentStatus = chance(0.3) ? "paid" : chance(0.25) ? "pending_verification" : "pending";
      if (paymentStatus === "paid") paidAt = new Date(Math.min(nowMs, createdMs + 60 * 60_000)).toISOString();
      if (paymentStatus === "pending_verification" && isPaypal()) paymentReference = paypalRef();
    } else {
      const roll = rng();
      if (roll < 0.3) {
        orderStatus = "completed";
        paymentStatus = "paid";
        paidAt = new Date(Math.min(nowMs, createdMs + 15 * 60_000)).toISOString();
        if (isPaypal()) paymentReference = paypalRef();
      } else if (roll < 0.5) {
        orderStatus = "preparing";
        paymentStatus = chance(0.35) ? "paid" : "pending";
        if (paymentStatus === "paid") paidAt = new Date(Math.min(nowMs, createdMs + 10 * 60_000)).toISOString();
      } else if (roll < 0.68) {
        orderStatus = "ready";
        paymentStatus = chance(0.3) ? "paid" : "pending";
        if (paymentStatus === "paid") paidAt = new Date(Math.min(nowMs, createdMs + 10 * 60_000)).toISOString();
      } else if (roll < 0.84) {
        orderStatus = "confirmed";
        paymentStatus = chance(0.25) ? "pending_verification" : "pending";
        if (paymentStatus === "pending_verification" && isPaypal()) paymentReference = paypalRef();
      } else {
        orderStatus = "pending";
        paymentStatus = chance(0.2) ? "pending_verification" : "pending";
        if (paymentStatus === "pending_verification" && isPaypal()) paymentReference = paypalRef();
      }
    }

    if (paymentStatus === "paid" && isPaypal() && !paymentReference) paymentReference = paypalRef();

    resolved.push({
      businessId,
      customerName: draft.guest.name,
      customerPhone: draft.guest.phone,
      items: draft.items,
      total,
      paymentMethod,
      paymentStatus,
      orderStatus,
      paymentReference,
      paymentNote,
      createdAt,
      category,
      channel: draft.channel,
      roomNumber: draft.roomNumber,
      paidAt,
      refundedAt,
      refundedAmount,
      note: draft.note,
      sample: true,
      updatedAt: paidAt || refundedAt || createdAt,
    });
  }

  resolved.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const START_REFERENCE = 2031;
  resolved.forEach((order, index) => {
    const fromEnd = resolved.length - 1 - index;
    orders.push({ ...order, id: `order-${index + 1}`, reference: `ORD-${START_REFERENCE - fromEnd}` });
  });
  orders.reverse();

  // ---------- Bookings ----------
  const bookingServices: Array<{ service: string; category: string; guests: [number, number]; note: string }> = [
    { service: "Island hopping tour — from ₱2,500 / 12 pax", category: "Tours", guests: [2, 8], note: "Full-day island hopping; snorkelling gear for the group." },
    { service: "Discover Scuba Diving — from ₱5,500 / person", category: "Tours", guests: [1, 3], note: "First-time divers joining the Discover Scuba trip." },
    { service: "Certified fun dives — from ₱5,000 / person", category: "Tours", guests: [1, 2], note: "Certified divers hoping to join the next fun dive." },
    { service: "Kalachuchi Spa massage", category: "Spa", guests: [1, 1], note: "One guest, afternoon slot if possible." },
    { service: "Fishing tour with the locals", category: "Tours", guests: [1, 3], note: "Catch-and-cook fishing tour with the local fishermen." },
    { service: "Private dinner on the beach", category: "Dining", guests: [2, 2], note: "Private dinner on the beach at sunset." },
    { service: "Laundry service", category: "Guest services", guests: [1, 2], note: "A small bag of laundry, please." },
    { service: "The Golden Pearl Boutique", category: "Boutique", guests: [1, 2], note: "Asking about the pearl pendants and sarongs." },
    { service: "Boat transfer / arrival question", category: "Transfer", guests: [1, 4], note: "Arriving on the 10:30 pickup from El Nido TownSquare." },
    { service: "Room or guest request", category: "Rooms", guests: [1, 2], note: "Extra pillows and a fan for the room, please." },
  ];
  const times = ["06:00", "08:00", "09:00", "10:30", "14:00", "16:00", "18:30"];
  const bookingDrafts: Array<Omit<Booking, "id" | "businessId">> = [];
  const todayKey = businessDateKey(now);
  for (let daysAgo = 35; daysAgo >= 1; daysAgo -= 1) {
    const count = (chance(0.68) ? 1 : 0) + (chance(0.18) ? 1 : 0);
    for (let index = 0; index < count; index += 1) {
      const choice = bookingServices[int(0, bookingServices.length - 1)];
      const createdAt = stamp(daysAgo, int(7, 20), int(0, 59));
      const requestedDate = businessDateKey(now, daysAgo >= 4 ? -int(2, 10) : int(1, 5));
      const status: BookingStatus = requestedDate < todayKey
        ? (chance(0.84) ? "completed" : "cancelled")
        : (chance(0.45) ? "pending" : chance(0.88) ? "confirmed" : "cancelled");
      const guest = pickGuest();
      bookingDrafts.push({
        service: choice.service,
        guestName: guest.name,
        phone: guest.phone,
        requestedDate,
        requestedTime: pick(times),
        guests: int(choice.guests[0], choice.guests[1]),
        notes: choice.note,
        status,
        createdAt,
        category: choice.category,
        sample: true,
      });
    }
  }
  for (let index = 0; index < 8; index += 1) {
    const choice = bookingServices[int(0, bookingServices.length - 1)];
    const guest = pickGuest();
    const statusRoll = rng();
    bookingDrafts.push({
      service: choice.service,
      guestName: guest.name,
      phone: guest.phone,
      requestedDate: businessDateKey(now, int(0, 8)),
      requestedTime: pick(times),
      guests: int(choice.guests[0], choice.guests[1]),
      notes: choice.note,
      status: statusRoll < 0.5 ? "pending" : statusRoll < 0.94 ? "confirmed" : "cancelled",
      createdAt: minutesAgo(int(60, 60 * 30)),
      category: choice.category,
      sample: true,
    });
  }
  bookingDrafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  bookingDrafts.forEach((booking, index) => bookings.push({ ...booking, id: `booking-${index + 1}`, businessId }));

  // ---------- Feedback (sample) ----------
  const feedbackSeeds: Array<[string, number, string, boolean, Feedback["status"], number]> = [
    ["Ava Thompson", 5, "Sample feedback: Falling asleep to the waves on the home beach was the highlight of our trip.", false, "new", 2],
    ["Lukas Meyer", 4, "Sample feedback: Wonderful team and a beautiful beachfront. Breakfast selection could be a little wider.", true, "read", 26],
    ["Priya Nair", 5, "Sample feedback: The daily-changing meals at The Kingfisher and the island hopping tour were unforgettable.", false, "replied", 52],
    ["Tom Becker", 4, "Sample feedback: A hidden island gem. Bring reef-safe sunscreen and allow extra time for the boat transfer.", false, "new", 78],
    ["Elena Rossi", 5, "Sample feedback: Staff went out of their way to arrange a snorkelling trip at short notice.", false, "replied", 120],
    ["Jonas Weber", 3, "Sample feedback: Beautiful place, but the shared restrooms were a longer walk than we expected at night.", true, "read", 150],
    ["Aiko Tanaka", 4, "Sample feedback: Starlink Wi-Fi worked surprisingly well on the island. The massage was excellent.", false, "replied", 190],
    ["Sofia Mendes", 5, "Sample feedback: The private dinner on the beach was the most romantic evening of our honeymoon.", false, "replied", 240],
    ["Liam Foster", 4, "Sample feedback: Loved the kayaking and the home reef. Bring aqua shoes for the rocky patches.", false, "read", 290],
    ["Hannah Kim", 5, "Sample feedback: The full-board meals were fresh and varied, with great vegetarian options.", false, "replied", 330],
    ["Chloe Martin", 3, "Sample feedback: Our bungalow fan could have been stronger on a still night.", true, "read", 380],
    ["Daniel Okafor", 5, "Sample feedback: Watching the stars from the beach with no light pollution was magical.", false, "replied", 470],
    ["Ingrid Larsen", 4, "Sample feedback: Friendly team, smooth boat transfer and beautiful sunsets.", false, "read", 540],
    ["Omar Farouk", 2, "Sample feedback: The boat transfer was delayed by weather and we lost most of our first day.", true, "replied", 620],
    ["Yuki Sato", 5, "Sample feedback: The island hopping tour and snorkelling at the home reef were amazing.", false, "replied", 700],
    ["Clara Jensen", 4, "Sample feedback: Great value for a full-board island stay. Book the spa early — there is one masseuse.", false, "new", 20],
  ];
  const feedback: Feedback[] = feedbackSeeds.map(([name, rating, message, isPrivate, status, hoursAgo], index) => ({
    id: `feedback-${index + 1}`,
    businessId,
    name,
    rating,
    message,
    isPrivate,
    status,
    createdAt: new Date(nowMs - hoursAgo * 3_600_000).toISOString(),
    sample: true,
  }));

  // ---------- Loyalty (sample) ----------
  const loyaltySeeds: Array<[string, string, number, boolean]> = [
    ["Ava Thompson", "+63 917 555 0143", 6, true],
    ["Lukas Meyer", "+63 918 555 0189", 3, true],
    ["Priya Nair", "+63 920 555 0121", 8, true],
    ["Tom Becker", "+63 917 555 0122", 2, true],
    ["Elena Rossi", "+63 918 555 0123", 5, true],
    ["Marco Diaz", "+63 918 555 0102", 4, true],
    ["Jonas Weber", "+63 915 555 0124", 1, true],
    ["Aiko Tanaka", "+63 917 555 0125", 9, true],
    ["Hannah Kim", "+63 920 555 0126", 0, true],
    ["Daniel Okafor", "+63 918 555 0127", 7, true],
    ["Ingrid Larsen", "+63 920 555 0130", 3, false],
    ["Omar Farouk", "+63 915 555 0138", 1, true],
  ];
  const loyalty: LoyaltyMember[] = loyaltySeeds.map(([name, phone, stamps, active], index) => ({
    id: `loyalty-${index + 1}`,
    businessId,
    name,
    phone,
    stamps,
    rewardCode: `COCO-${stamps}${name.slice(0, 1)}${String(1000 + index * 37).slice(-2)}${phone.slice(-1)}`,
    active,
    createdAt: new Date(todayStart.getTime() - (90 - index * 5) * DAY_MS).toISOString(),
  }));

  // ---------- QR / NFC scan events ----------
  const tags: Array<[string, string, number]> = [
    ["tag-1", "reception", 0.34],
    ["tag-2", "kingfisher", 0.3],
    ["tag-3", "mistys-bar", 0.23],
    ["tag-4", "boutique", 0.13],
  ];
  const pickTag = () => {
    const roll = rng();
    let acc = 0;
    for (const tag of tags) {
      acc += tag[2];
      if (roll <= acc) return tag;
    }
    return tags[tags.length - 1];
  };
  const scanDrafts: Array<Omit<ScanEvent, "id" | "businessId">> = [];
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 1; daysAgo -= 1) {
    const date = dayStart(daysAgo);
    const weekday = businessWeekday(date);
    const weekend = weekday === 5 || weekday === 6 || weekday === 0;
    const count = Math.round((5.2 + (weekend ? 1.8 : 0) + rng() * 2.4) * seasonFor(daysAgo));
    for (let index = 0; index < count; index += 1) {
      const [tagId, tagKey] = pickTag();
      scanDrafts.push({
        tagId,
        tagKey,
        source: chance(0.62) ? "qr" : "nfc",
        createdAt: stamp(daysAgo, int(7, 21), int(0, 59)),
      });
    }
  }
  const todayScanCount = int(3, 6);
  for (let index = 0; index < todayScanCount; index += 1) {
    const [tagId, tagKey] = pickTag();
    scanDrafts.push({ tagId, tagKey, source: chance(0.62) ? "qr" : "nfc", createdAt: todayStamp(int(Math.max(0, nowHour - 5), Math.max(0, nowHour)), int(0, 59)) });
  }
  scanDrafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const scanEvents: ScanEvent[] = scanDrafts.map((scan, index) => ({ ...scan, id: `scan-${index + 1}`, businessId }));

  return {
    orders,
    bookings,
    feedback,
    loyalty,
    scans: scanEvents,
    inventory: buildSampleInventory(businessId),
    rooms,
  };
}

/** Real Cayo Coco tag scan counts are derived from the generated sample events. */
export function sampleTagScanCounts(scans: ScanEvent[]) {
  const counts: Record<string, number> = {};
  for (const scan of scans) {
    if (!scan.tagId) continue;
    counts[scan.tagId] = (counts[scan.tagId] || 0) + 1;
  }
  return counts;
}

export { addDays as addBusinessDays };
