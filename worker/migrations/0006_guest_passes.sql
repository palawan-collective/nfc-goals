-- Room-based guest accounts. One pass belongs to one stay; every order and booking made
-- while using that pass is tied to it, so the owner can settle the whole tab once.
CREATE TABLE IF NOT EXISTS guest_passes (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  pass_code TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  room_label TEXT NOT NULL DEFAULT '',
  room_type_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  settled_at TEXT,
  settlement_reference TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(business_id, code_hash)
);
CREATE INDEX IF NOT EXISTS guest_passes_business_idx ON guest_passes(business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS guest_pass_sessions (
  token_hash TEXT PRIMARY KEY,
  pass_id TEXT NOT NULL REFERENCES guest_passes(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS guest_pass_sessions_pass_idx ON guest_pass_sessions(pass_id);

-- Orders and bookings placed through a pass carry its id for the guest's own portal and tab.
ALTER TABLE orders ADD COLUMN guest_pass_id TEXT;
CREATE INDEX IF NOT EXISTS orders_guest_pass_idx ON orders(guest_pass_id);
ALTER TABLE bookings ADD COLUMN guest_pass_id TEXT;
CREATE INDEX IF NOT EXISTS bookings_guest_pass_idx ON bookings(guest_pass_id);
