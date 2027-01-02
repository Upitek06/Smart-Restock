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

CREATE TABLE buyer_profiles (
  user_id       INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  phone         TEXT,
  address       TEXT NOT NULL DEFAULT '',
  home_lat      DOUBLE PRECISION,
  home_lon      DOUBLE PRECISION,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((home_lat IS NULL) = (home_lon IS NULL)),
  CHECK (home_lat IS NULL OR (home_lat BETWEEN -90 AND 90 AND home_lon BETWEEN -180 AND 180))
);
CREATE UNIQUE INDEX buyer_profiles_phone_unique ON buyer_profiles(phone) WHERE phone IS NOT NULL;

CREATE TABLE factory_profiles (
  user_id       INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  business_name TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE buyer_notification_preferences (
  user_id             INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  fridge_daily        BOOLEAN NOT NULL DEFAULT true,
  expiration_reminder BOOLEAN NOT NULL DEFAULT true,
  nearby_stock        BOOLEAN NOT NULL DEFAULT false,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE buyer_password_resets (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX buyer_password_resets_user ON buyer_password_resets(user_id, created_at DESC);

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

CREATE TABLE buyer_bottles (
  id                BIGSERIAL PRIMARY KEY,
  user_id           INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  batch_id          INT NOT NULL REFERENCES batches(id),
  storage_location  TEXT NOT NULL DEFAULT 'KULKAS' CHECK (storage_location IN ('KULKAS','FREEZER')),
  status            TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','CONSUMED','DISCARDED')),
  scanned_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX buyer_bottles_recent ON buyer_bottles(user_id, scanned_at DESC);
CREATE INDEX buyer_bottles_active ON buyer_bottles(user_id, status, scanned_at DESC);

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
  damaged_qty  INT NOT NULL DEFAULT 0 CHECK (damaged_qty >= 0 AND (received_qty IS NULL OR damaged_qty <= received_qty)),
  receiver_note TEXT,
  evidence_ref TEXT,
  report_status TEXT NOT NULL DEFAULT 'NONE' CHECK (report_status IN
    ('NONE','OPEN','ACKNOWLEDGED','RETURN_REQUESTED','RETURN_PROCESSING','RESOLVED')),
  report_action_note TEXT,
  report_updated_by INT REFERENCES users(id),
  report_updated_at TIMESTAMPTZ,
  driver_name  TEXT,
  vehicle_plate TEXT,
  eta_at       TIMESTAMPTZ,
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

CREATE TABLE product_feedback (
  id                 BIGSERIAL PRIMARY KEY,
  store_id           INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id            INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_name       TEXT NOT NULL,
  batch_code         TEXT,
  packaging_rating   SMALLINT NOT NULL CHECK (packaging_rating BETWEEN 1 AND 5),
  temperature_rating SMALLINT NOT NULL CHECK (temperature_rating BETWEEN 1 AND 5),
  freshness_rating   SMALLINT NOT NULL CHECK (freshness_rating BETWEEN 1 AND 5),
  sales_speed        TEXT NOT NULL CHECK (sales_speed IN ('FAST','NORMAL','SLOW')),
  comment            TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','FOLLOW_UP','REVIEWED')),
  review_note        TEXT,
  reviewed_by        INT REFERENCES users(id),
  reviewed_at        TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX product_feedback_recent ON product_feedback(created_at DESC);
CREATE INDEX product_feedback_status ON product_feedback(status, created_at DESC);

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
