CREATE TABLE stores (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  address     TEXT NOT NULL DEFAULT '',
  opening_hours TEXT NOT NULL DEFAULT '',
  supplier    TEXT NOT NULL DEFAULT '',
  lat         DOUBLE PRECISION NOT NULL,
  lon         DOUBLE PRECISION NOT NULL,
  status_pin  TEXT NOT NULL DEFAULT 'HIJAU_AMAN' CHECK (status_pin IN
    ('ABU_TUTUP_TERJADWAL','ABU_PERLU_VERIFIKASI','MERAH_KRITIS',
     'MERAH_OVERSTOCK_NEAR_EXP','KUNING_MENIPIS','HIJAU_AMAN')),
  burn_rate   NUMERIC(8,2) NOT NULL DEFAULT 0,
  dos_days    NUMERIC(8,2),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('PABRIK','TOKO','PEMBELI')),
  store_id       INT REFERENCES stores(id),
  full_name      TEXT NOT NULL DEFAULT '',
  organization   TEXT NOT NULL DEFAULT '',
  phone          TEXT,
  address        TEXT NOT NULL DEFAULT '',
  notification_preferences JSONB NOT NULL DEFAULT '{"fridge":true,"expiry":true,"nearby":false}'::jsonb,
  CHECK ((role = 'TOKO') = (store_id IS NOT NULL))
);
CREATE UNIQUE INDEX users_phone_unique ON users(phone) WHERE phone IS NOT NULL;

CREATE TABLE products (
  id                SERIAL PRIMARY KEY,
  sku               TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  unit_price_cost   INT NOT NULL CHECK (unit_price_cost > 0),
  shelf_life_days   INT NOT NULL CHECK (shelf_life_days > 0),
  min_dos_critical  NUMERIC(4,1) NOT NULL DEFAULT 1.5,
  min_dos_warning   NUMERIC(4,1) NOT NULL DEFAULT 3.5
);

CREATE TABLE batches (
  id           SERIAL PRIMARY KEY,
  batch_code   TEXT NOT NULL UNIQUE,
  product_id   INT NOT NULL REFERENCES products(id),
  produced_at  DATE NOT NULL,
  expired_at   DATE NOT NULL,
  qr_token     TEXT NOT NULL UNIQUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  total_qty    INT NOT NULL CHECK (total_qty > 0),
  CHECK (expired_at > produced_at)
);

CREATE TABLE store_inventory_batches (
  id             SERIAL PRIMARY KEY,
  store_id       INT NOT NULL REFERENCES stores(id),
  batch_id       INT NOT NULL REFERENCES batches(id),
  qty_remaining  INT NOT NULL DEFAULT 0,
  reserved_qty   INT NOT NULL DEFAULT 0,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (store_id, batch_id),
  CHECK (reserved_qty >= 0 AND qty_remaining >= reserved_qty)
);

CREATE TABLE stock_events (
  id          BIGSERIAL PRIMARY KEY,
  event_id    UUID NOT NULL,
  line_no     INT NOT NULL DEFAULT 1,
  event_type  TEXT NOT NULL CHECK (event_type IN
    ('DITERIMA','TERJUAL','RUSAK','RETUR','REKONSILIASI',
     'TRANSFER_KELUAR','TRANSFER_MASUK')),
  store_id    INT NOT NULL REFERENCES stores(id),
  batch_id    INT NOT NULL REFERENCES batches(id),
  qty         INT NOT NULL,
  actor_id    INT REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_id, line_no),
  CHECK (event_type = 'REKONSILIASI' OR qty > 0)
);
CREATE INDEX stock_events_sales ON stock_events (store_id, event_type, created_at);

CREATE TABLE shipments (
  id           SERIAL PRIMARY KEY,
  batch_id     INT NOT NULL REFERENCES batches(id),
  store_id     INT NOT NULL REFERENCES stores(id),
  qty          INT NOT NULL CHECK (qty > 0),
  status       TEXT NOT NULL DEFAULT 'SHIPPED' CHECK (status IN ('SHIPPED','RECEIVED')),
  received_qty INT CHECK (received_qty IS NULL OR (received_qty > 0 AND received_qty <= qty)),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  received_at  TIMESTAMPTZ
);

CREATE TABLE redistributions (
  id                 SERIAL PRIMARY KEY,
  from_store_id      INT NOT NULL REFERENCES stores(id),
  to_store_id        INT NOT NULL REFERENCES stores(id),
  batch_id           INT NOT NULL REFERENCES batches(id),
  qty                INT NOT NULL CHECK (qty > 0),
  road_km            NUMERIC(5,1) NOT NULL,
  cost               INT NOT NULL,
  saved_value        INT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'PROPOSED' CHECK (status IN
    ('PROPOSED','APPROVED','SHIPPED','RECEIVED','REJECTED','CANCELLED')),
  ai_reason          TEXT,
  needs_human_check  BOOLEAN NOT NULL DEFAULT false,
  human_note         TEXT,
  decided_by         INT REFERENCES users(id),
  decided_at         TIMESTAMPTZ,
  shipped_at         TIMESTAMPTZ,
  received_at        TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (from_store_id <> to_store_id)
);
CREATE UNIQUE INDEX one_running_transfer ON redistributions (from_store_id, batch_id)
  WHERE status IN ('PROPOSED','APPROVED','SHIPPED');

CREATE TABLE store_context_memory (
  id            SERIAL PRIMARY KEY,
  store_id      INT NOT NULL REFERENCES stores(id),
  status        TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED')),
  status_tag    TEXT NOT NULL CHECK (status_tag IN ('TEMPORARY_CLOSED','EQUIPMENT_ISSUE','OTHER')),
  note          TEXT,
  valid_from    DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until   DATE NOT NULL,
  source_text   TEXT NOT NULL,
  confirmed_by  INT REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (valid_until >= valid_from)
);

CREATE TABLE agent_actions_log (
  id                 SERIAL PRIMARY KEY,
  trigger_event      TEXT NOT NULL,
  redistribution_id  INT REFERENCES redistributions(id),
  tool_calls_json    JSONB NOT NULL DEFAULT '[]',
  reasoning          TEXT,
  proposed_payload   JSONB,
  used_fallback      BOOLEAN NOT NULL DEFAULT false,
  decision           TEXT CHECK (decision IN ('APPROVED','MODIFIED','REJECTED')),
  decided_by         INT REFERENCES users(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE buyer_scans (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  batch_id    INT NOT NULL REFERENCES batches(id),
  scanned_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX buyer_scans_recent ON buyer_scans(user_id, scanned_at DESC);

CREATE TABLE buyer_messages (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message     TEXT NOT NULL,
  reply       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX buyer_messages_recent ON buyer_messages(user_id, created_at);

CREATE TABLE restock_orders (
  id          BIGSERIAL PRIMARY KEY,
  store_id    INT NOT NULL REFERENCES stores(id),
  user_id     INT NOT NULL REFERENCES users(id),
  items       JSONB NOT NULL,
  total_crates INT NOT NULL CHECK (total_crates > 0),
  status      TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED','APPROVED','REJECTED','SHIPPED','RECEIVED')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX restock_orders_status ON restock_orders(status, created_at DESC);
