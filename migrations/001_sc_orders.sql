CREATE TABLE IF NOT EXISTS sc_orders (
  id TEXT PRIMARY KEY,
  request_key TEXT NOT NULL UNIQUE,
  request_hash TEXT NOT NULL,
  email TEXT NOT NULL,
  items_json TEXT NOT NULL,
  total_cents INTEGER NOT NULL CHECK (total_cents > 0),
  currency TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('awaiting_confirmation','confirmed_unpaid','paid','submitted_to_supplier','shipped','cancelled')),
  created_at TEXT NOT NULL,
  payment_ref TEXT,
  shipping_address_json TEXT,
  supplier_order_id TEXT,
  tracking_number TEXT
);
CREATE INDEX IF NOT EXISTS sc_orders_status_created ON sc_orders(status,created_at);
