-- What an item costs the business, for gross profit. Empty means nobody has entered it yet.
ALTER TABLE menu_items ADD COLUMN cost REAL;

-- What guests read about a room.
ALTER TABLE room_types ADD COLUMN description TEXT;
ALTER TABLE room_types ADD COLUMN image_url TEXT;
ALTER TABLE room_types ADD COLUMN highlight TEXT;
ALTER TABLE room_types ADD COLUMN details TEXT;

-- What guests read besides the menu, rooms and offers, as JSON: GuestInfo in src/merqato/types.ts.
ALTER TABLE businesses ADD COLUMN guest_info TEXT;

-- Payments, Wi-Fi, offers and reviews were always on the guest page. Now they have a switch, so it starts as on.
UPDATE businesses SET features = json_insert(features, '$[#]', 'payments') WHERE features NOT LIKE '%"payments"%';
UPDATE businesses SET features = json_insert(features, '$[#]', 'wifi') WHERE features NOT LIKE '%"wifi"%';
UPDATE businesses SET features = json_insert(features, '$[#]', 'promotions') WHERE features NOT LIKE '%"promotions"%';
UPDATE businesses SET features = json_insert(features, '$[#]', 'feedback') WHERE features NOT LIKE '%"feedback"%';
UPDATE templates SET features = json_insert(features, '$[#]', 'payments') WHERE features NOT LIKE '%"payments"%';
UPDATE templates SET features = json_insert(features, '$[#]', 'wifi') WHERE features NOT LIKE '%"wifi"%';
UPDATE templates SET features = json_insert(features, '$[#]', 'promotions') WHERE features NOT LIKE '%"promotions"%';
UPDATE templates SET features = json_insert(features, '$[#]', 'feedback') WHERE features NOT LIKE '%"feedback"%';
UPDATE templates SET features = json_insert(features, '$[#]', 'tours') WHERE id = 'tours' AND features NOT LIKE '%"tours"%';
UPDATE businesses SET features = json_insert(features, '$[#]', 'tours') WHERE template_id = 'tours' AND features NOT LIKE '%"tours"%';
