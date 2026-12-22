-- What an item costs the business, for gross profit. Empty means nobody has entered it yet.
ALTER TABLE menu_items ADD COLUMN cost REAL;

-- What guests see about a room.
ALTER TABLE room_types ADD COLUMN description TEXT;
ALTER TABLE room_types ADD COLUMN image_url TEXT;
ALTER TABLE room_types ADD COLUMN highlight TEXT;
ALTER TABLE room_types ADD COLUMN details TEXT;
