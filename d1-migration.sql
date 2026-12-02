-- SLATE Catalogue D1 Schema & Initial scatalogue Administrator Seed
-- Apply to Cloudflare D1 Free Tier with:
--   npx wrangler d1 execute slate-catalogue-db --remote --file=./d1-migration.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  organization TEXT NOT NULL,
  barangay TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '',
  specification TEXT NOT NULL,
  unit TEXT NOT NULL,
  supplier TEXT NOT NULL,
  barangay TEXT NOT NULL,
  unit_price REAL NOT NULL,
  in_stock INTEGER NOT NULL DEFAULT 1,
  owner_user_id TEXT DEFAULT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS price_logs (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL,
  material_name TEXT NOT NULL,
  previous_price REAL NOT NULL,
  new_price REAL NOT NULL,
  updated_by TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_boqs (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_title TEXT NOT NULL,
  location_barangay TEXT NOT NULL,
  client_name TEXT NOT NULL,
  concrete_class TEXT NOT NULL,
  items_json TEXT NOT NULL,
  contingency_percent REAL NOT NULL,
  subtotal REAL NOT NULL,
  grand_total REAL NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  receipt_no TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buyer_name TEXT NOT NULL,
  buyer_username TEXT NOT NULL,
  project_title TEXT NOT NULL,
  boq_reference_code TEXT NOT NULL,
  delivery_barangay TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  payment_channel TEXT NOT NULL,
  bank_proxy_ref TEXT NOT NULL,
  groups_json TEXT NOT NULL,
  grand_total REAL NOT NULL,
  legal_accepted_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category);
CREATE INDEX IF NOT EXISTS idx_materials_barangay ON materials(barangay);
CREATE INDEX IF NOT EXISTS idx_materials_updated_name ON materials(updated_at DESC, name ASC);
CREATE INDEX IF NOT EXISTS idx_materials_owner ON materials(owner_user_id);

-- Seed the scatalogue administrator account (password: SCAT2026) using Web Crypto PBKDF2-SHA256
INSERT OR IGNORE INTO users (id, username, password_hash, full_name, organization, barangay, created_at)
VALUES (
  'usr-scatalogue-01',
  'scatalogue',
  'pbkdf2_sha256:100000:680357f5e8b5d4210eba1e9d84fa745a:f14aae9e007334327b795843a0c167cd86878ce28bbf9a1b110474e9ce6c139d',
  'Slate Administrator',
  'SLATE Catalogue',
  'Carmen',
  '2026-12-02T00:00:00.000Z'
);

INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fresh_scatalogue_reset_v1', '2026-12-02T00:00:00.000Z');
INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fresh_scatalogue_seeded_v1', '2026-12-02T00:00:00.000Z');
