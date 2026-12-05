import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  BoqLineItem,
  MaterialItem,
  PurchaseOrder,
  SavedBoq,
  SlateUser,
  SupplierOrderGroup,
} from '../types/slate.ts';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'slate.db');

let dbInstance: DatabaseSync | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function createTables(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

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
  `);
}

function seedPremadeData(db: DatabaseSync) {
  const alreadySeeded = db
    .prepare("SELECT value FROM app_meta WHERE key = 'fresh_scatalogue_seeded_v1'")
    .get() as { value: string } | undefined;

  if (!alreadySeeded) {
    const existingAccount = db
      .prepare('SELECT id FROM users WHERE lower(username) = lower(?)')
      .get('scatalogue');
    if (!existingAccount) {
      db.prepare(`
        INSERT INTO users (id, username, password_hash, full_name, organization, barangay, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        'usr-scatalogue-01',
        'scatalogue',
        hashPassword('SCAT2026'),
        'Slate Administrator',
        'SLATE Catalogue',
        'Carmen',
        new Date().toISOString()
      );
    }
    db.prepare(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fresh_scatalogue_seeded_v1', ?)"
    ).run(new Date().toISOString());
  }

  // Catalogue starts completely empty — no premade materials are seeded.
}

function migrateSchema(db: DatabaseSync) {
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (userCols.some((c) => c.name === 'email')) {
    db.exec('ALTER TABLE users RENAME COLUMN email TO username');
  }

  const orderCols = db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>;
  if (orderCols.some((c) => c.name === 'buyer_email')) {
    db.exec('ALTER TABLE orders RENAME COLUMN buyer_email TO buyer_username');
  }

  const matCols = db.prepare('PRAGMA table_info(materials)').all() as Array<{
    name: string;
    notnull: number;
  }>;
  if (!matCols.some((c) => c.name === 'tags')) {
    db.exec("ALTER TABLE materials ADD COLUMN tags TEXT NOT NULL DEFAULT ''");
  }

  const ownerCol = matCols.find((c) => c.name === 'owner_user_id');
  if (ownerCol && ownerCol.notnull === 1) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN TRANSACTION;
      CREATE TABLE materials_new (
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
      INSERT INTO materials_new (
        id, code, name, category, tags, specification, unit, supplier, barangay,
        unit_price, in_stock, owner_user_id, updated_by, updated_at
      )
      SELECT
        id, code, name, category, tags, specification, unit, supplier, barangay,
        unit_price, in_stock, owner_user_id, updated_by, updated_at
      FROM materials;
      DROP TABLE materials;
      ALTER TABLE materials_new RENAME TO materials;
      CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category);
      CREATE INDEX IF NOT EXISTS idx_materials_barangay ON materials(barangay);
      CREATE INDEX IF NOT EXISTS idx_materials_updated_name ON materials(updated_at DESC, name ASC);
      CREATE INDEX IF NOT EXISTS idx_materials_owner ON materials(owner_user_id);
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }

  // One-time complete purge of all legacy accounts, uploads, transactions, and history
  const resetDone = db
    .prepare("SELECT value FROM app_meta WHERE key = 'fresh_scatalogue_reset_v1'")
    .get() as { value: string } | undefined;

  if (!resetDone) {
    db.exec(`
      BEGIN TRANSACTION;
      DELETE FROM price_logs;
      DELETE FROM orders;
      DELETE FROM saved_boqs;
      DELETE FROM materials;
      DELETE FROM users;
      DELETE FROM app_meta WHERE key = 'fresh_scatalogue_seeded_v1';
      COMMIT;
    `);
    db.prepare(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fresh_scatalogue_reset_v1', ?)"
    ).run(new Date().toISOString());
  }

  // Purge any unowned materials
  db.exec(`
    DELETE FROM materials WHERE owner_user_id IS NULL;
  `);

  // Normalize any legacy categories in existing DB rows to the 17-category schema
  db.exec(`
    UPDATE materials SET category = 'Mortar' WHERE id = 'mat-cem-03' AND category = 'Cement & Binders';
    UPDATE materials SET category = 'Cement' WHERE category = 'Cement & Binders';
    UPDATE materials SET category = 'Fasteners' WHERE id = 'mat-tie-16' AND category = 'Deformed Bars';
    UPDATE materials SET category = 'Steel' WHERE category = 'Deformed Bars';
    UPDATE materials SET category = 'Blocks' WHERE category = 'CHB & Masonry';
    UPDATE materials SET category = 'Plywood' WHERE code LIKE 'PLY-%' AND category = 'Lumber & Formworks';
    UPDATE materials SET category = 'Fasteners' WHERE code LIKE 'HDW-%' AND category = 'Lumber & Formworks';
    UPDATE materials SET category = 'Lumber' WHERE category = 'Lumber & Formworks';
  `);
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    dbInstance = new DatabaseSync(DB_PATH);
    createTables(dbInstance);
    migrateSchema(dbInstance);
    seedPremadeData(dbInstance);
  }
  return dbInstance;
}

export function getPersistentSessionSecret(): string {
  const db = getDb();
  const existing = db
    .prepare("SELECT value FROM app_meta WHERE key = 'server_session_secret_v1'")
    .get() as { value: string } | undefined;
  if (existing?.value) {
    return existing.value;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT OR IGNORE INTO app_meta (key, value) VALUES ('server_session_secret_v1', ?)"
  ).run(generated);
  const stored = db
    .prepare("SELECT value FROM app_meta WHERE key = 'server_session_secret_v1'")
    .get() as { value: string } | undefined;
  return stored?.value || generated;
}

interface RawUserRow {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  organization: string;
  barangay: string;
  created_at: string;
}

function mapUser(row: RawUserRow): SlateUser {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    organization: row.organization,
    roles: ['Estimator', 'Uploader'],
    barangay: row.barangay,
    createdAt: row.created_at,
  };
}

export function usernameExists(username: string): boolean {
  const trimmed = username.trim();
  if (!trimmed) return false;
  const db = getDb();
  const row = db
    .prepare('SELECT id FROM users WHERE lower(username) = lower(?)')
    .get(trimmed);
  return Boolean(row);
}

export function findUserForLogin(username: string): { user: SlateUser; passwordHash: string } | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM users WHERE lower(username) = lower(?)')
    .get(username.trim()) as RawUserRow | undefined;
  if (!row) return null;
  return { user: mapUser(row), passwordHash: row.password_hash };
}

export function findUserById(id: string): SlateUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as RawUserRow | undefined;
  return row ? mapUser(row) : null;
}

export function createUserAccount(params: {
  username: string;
  password: string;
  fullName: string;
  organization: string;
  barangay: string;
}): SlateUser {
  const db = getDb();
  const normalizedUsername = params.username.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE lower(username) = lower(?)')
    .get(normalizedUsername);
  if (existing) {
    throw new Error('USERNAME_EXISTS');
  }
  const id = `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const createdAt = new Date().toISOString();
  const passwordHash = hashPassword(params.password);
  db.prepare(`
    INSERT INTO users (id, username, password_hash, full_name, organization, barangay, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    normalizedUsername,
    passwordHash,
    params.fullName.trim(),
    params.organization.trim() || 'Independent Practice',
    params.barangay.trim() || 'Carmen',
    createdAt
  );
  return {
    id,
    username: normalizedUsername,
    fullName: params.fullName.trim(),
    organization: params.organization.trim() || 'Independent Practice',
    roles: ['Estimator', 'Uploader'],
    barangay: params.barangay.trim() || 'Carmen',
    createdAt,
  };
}

export function updateUserProfile(
  userId: string,
  params: {
    fullName: string;
    organization: string;
    username: string;
    password?: string;
  }
): SlateUser {
  const db = getDb();
  const normalizedUsername = params.username.trim().toLowerCase();
  const fullName = params.fullName.trim();
  const organization = params.organization.trim();

  const existing = db
    .prepare('SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?')
    .get(normalizedUsername, userId);
  if (existing) {
    throw new Error('USERNAME_EXISTS');
  }

  if (params.password && params.password.length > 0) {
    const newHash = hashPassword(params.password);
    db.prepare(`
      UPDATE users
      SET full_name = ?, organization = ?, username = ?, password_hash = ?
      WHERE id = ?
    `).run(fullName, organization, normalizedUsername, newHash, userId);
  } else {
    db.prepare(`
      UPDATE users
      SET full_name = ?, organization = ?, username = ?
      WHERE id = ?
    `).run(fullName, organization, normalizedUsername, userId);
  }

  db.prepare(`
    UPDATE materials
    SET updated_by = ?
    WHERE owner_user_id = ?
  `).run(fullName, userId);

  const updated = findUserById(userId);
  if (!updated) {
    throw new Error('USER_NOT_FOUND');
  }
  return updated;
}

export function deleteUserAccount(userId: string): boolean {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!existing) return false;

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM materials WHERE owner_user_id = ?').run(userId);
    db.prepare('DELETE FROM price_logs WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM saved_boqs WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM orders WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    db.exec('COMMIT');
    return true;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

interface RawMaterialRow {
  id: string;
  code: string;
  name: string;
  category: MaterialItem['category'];
  tags: string;
  specification: string;
  unit: string;
  supplier: string;
  barangay: string;
  unit_price: number;
  in_stock: number;
  owner_user_id: string | null;
  updated_by: string;
  updated_at: string;
}

function mapMaterial(row: RawMaterialRow): MaterialItem {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    tags: row.tags || '',
    specification: row.specification,
    unit: row.unit,
    supplier: row.supplier,
    barangay: row.barangay,
    unitPrice: Number(row.unit_price),
    inStock: Boolean(row.in_stock),
    ownerUserId: row.owner_user_id ?? null,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

export function listMaterials(): MaterialItem[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM materials ORDER BY updated_at DESC, name ASC')
    .all() as unknown as RawMaterialRow[];
  return rows.map(mapMaterial);
}

export interface PaginatedMaterialsResult {
  items: MaterialItem[];
  total: number;
  filteredTotal: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function queryMaterialsPaginated(params: {
  search?: string;
  categories?: MaterialItem['category'][];
  barangay?: string;
  page?: number;
  limit?: number;
}): PaginatedMaterialsResult {
  const db = getDb();
  const limit = Math.min(100, Math.max(1, Math.floor(params.limit || 20)));
  const requestedPage = Math.max(1, Math.floor(params.page || 1));

  const whereParts: string[] = [];
  const sqlArgs: (string | number)[] = [];

  if (params.categories && params.categories.length > 0) {
    const placeholders = params.categories.map(() => '?').join(', ');
    whereParts.push(`category IN (${placeholders})`);
    sqlArgs.push(...params.categories);
  }

  if (params.barangay && params.barangay !== 'All Barangays') {
    whereParts.push('barangay = ?');
    sqlArgs.push(params.barangay.trim());
  }

  const q = (params.search || '').trim().toLowerCase();
  if (q) {
    whereParts.push(
      `(instr(lower(name), ?) > 0 OR instr(lower(code), ?) > 0 OR instr(lower(category), ?) > 0 OR instr(lower(tags), ?) > 0 OR instr(lower(supplier), ?) > 0 OR instr(lower(barangay), ?) > 0 OR instr(lower(specification), ?) > 0)`
    );
    sqlArgs.push(q, q, q, q, q, q, q);
  }

  const whereSql = whereParts.length > 0 ? `WHERE ${whereParts.join(' AND ')}` : '';

  const totalRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM materials')
    .get() as { cnt: number };
  const total = Number(totalRow.cnt) || 0;

  const filteredRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM materials ${whereSql}`)
    .get(...sqlArgs) as { cnt: number };
  const filteredTotal = Number(filteredRow.cnt) || 0;

  const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(
      `SELECT * FROM materials ${whereSql} ORDER BY updated_at DESC, name ASC LIMIT ? OFFSET ?`
    )
    .all(...sqlArgs, limit, offset) as unknown as RawMaterialRow[];

  return {
    items: rows.map(mapMaterial),
    total,
    filteredTotal,
    page,
    limit,
    totalPages,
  };
}

const CATEGORY_CODE_PREFIX: Record<MaterialItem['category'], string> = {
  Cement: 'CEM',
  Steel: 'STL',
  Aggregates: 'AGG',
  Blocks: 'BLK',
  Lumber: 'LUM',
  Plywood: 'PLY',
  Bricks: 'BRK',
  Mortar: 'MRT',
  Tiles: 'TIL',
  Roofing: 'ROF',
  Glass: 'GLS',
  Insulation: 'INS',
  Drywall: 'DRW',
  Pipes: 'PIP',
  Wiring: 'WIR',
  Paint: 'PNT',
  Fasteners: 'FST',
};

function generateUniqueMaterialCode(db: DatabaseSync, category: MaterialItem['category']): string {
  const prefix = CATEGORY_CODE_PREFIX[category] || 'MAT';
  for (let i = 0; i < 20; i++) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const candidate = `${prefix}-${suffix}`;
    const existing = db
      .prepare('SELECT id FROM materials WHERE upper(code) = upper(?)')
      .get(candidate);
    if (!existing) return candidate;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export function createMaterialUpload(
  owner: SlateUser,
  entry: {
    code?: string;
    name: string;
    category: MaterialItem['category'];
    tags?: string;
    specification: string;
    unit: string;
    supplier: string;
    barangay: string;
    unitPrice: number;
  }
): MaterialItem {
  const db = getDb();
  const providedCode = (entry.code || '').trim().toUpperCase();
  const code = providedCode || generateUniqueMaterialCode(db, entry.category);
  const dup = db.prepare('SELECT id FROM materials WHERE upper(code) = upper(?)').get(code);
  if (dup) {
    throw new Error('CODE_EXISTS');
  }
  const id = `mat-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();
  const price = Number(Number(entry.unitPrice).toFixed(2));
  db.prepare(`
    INSERT INTO materials (
      id, code, name, category, tags, specification, unit, supplier, barangay,
      unit_price, in_stock, owner_user_id, updated_by, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `).run(
    id,
    code,
    entry.name.trim(),
    entry.category,
    (entry.tags || '').trim(),
    entry.specification.trim() || 'Standard DPWH Compliant',
    entry.unit.trim() || 'pc',
    entry.supplier.trim() || owner.organization,
    entry.barangay.trim() || owner.barangay,
    price,
    owner.id,
    owner.fullName,
    now
  );
  const created = db.prepare('SELECT * FROM materials WHERE id = ?').get(id) as unknown as RawMaterialRow;
  return mapMaterial(created);
}

export function updateOwnedMaterial(
  materialId: string,
  owner: SlateUser,
  patch: { unitPrice: number; inStock: boolean }
): { status: 'ok'; item: MaterialItem } | { status: 'not_found' } | { status: 'forbidden' } {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM materials WHERE id = ?')
    .get(materialId) as unknown as RawMaterialRow | undefined;
  if (!existing) return { status: 'not_found' };
  if (!existing.owner_user_id || existing.owner_user_id !== owner.id) {
    return { status: 'forbidden' };
  }

  const now = new Date().toISOString();
  const newPrice = Number(Number(patch.unitPrice).toFixed(2));
  const inStockInt = patch.inStock ? 1 : 0;

  db.prepare(`
    UPDATE materials
    SET unit_price = ?, in_stock = ?, updated_by = ?, updated_at = ?
    WHERE id = ? AND owner_user_id = ?
  `).run(newPrice, inStockInt, owner.fullName, now, materialId, owner.id);

  db.prepare(`
    INSERT INTO price_logs (
      id, material_id, material_name, previous_price, new_price, updated_by, user_id, timestamp
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `log-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    materialId,
    existing.name,
    existing.unit_price,
    newPrice,
    owner.fullName,
    owner.id,
    now
  );

  const updated = db
    .prepare('SELECT * FROM materials WHERE id = ?')
    .get(materialId) as unknown as RawMaterialRow;
  return { status: 'ok', item: mapMaterial(updated) };
}

export function deleteOwnedMaterial(
  materialId: string,
  ownerId: string
): { status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' } {
  const db = getDb();
  const existing = db
    .prepare('SELECT id, owner_user_id FROM materials WHERE id = ?')
    .get(materialId) as { id: string; owner_user_id: string | null } | undefined;
  if (!existing) return { status: 'not_found' };
  if (!existing.owner_user_id || existing.owner_user_id !== ownerId) {
    return { status: 'forbidden' };
  }

  db.prepare('DELETE FROM materials WHERE id = ? AND owner_user_id = ?').run(
    materialId,
    ownerId
  );
  return { status: 'ok' };
}

interface RawBoqRow {
  id: string;
  reference_code: string;
  user_id: string;
  project_title: string;
  location_barangay: string;
  client_name: string;
  concrete_class: 'AA' | 'A' | 'B' | 'C';
  items_json: string;
  contingency_percent: number;
  subtotal: number;
  grand_total: number;
  created_at: string;
  updated_at: string;
}

function mapBoq(row: RawBoqRow): SavedBoq {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    userId: row.user_id,
    projectTitle: row.project_title,
    locationBarangay: row.location_barangay,
    clientName: row.client_name,
    concreteClass: row.concrete_class,
    items: JSON.parse(row.items_json) as BoqLineItem[],
    contingencyPercent: Number(row.contingency_percent),
    subtotal: Number(row.subtotal),
    grandTotal: Number(row.grand_total),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listSavedBoqsByUser(userId: string): SavedBoq[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM saved_boqs WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as unknown as RawBoqRow[];
  return rows.map(mapBoq);
}

export function saveUserBoq(
  userId: string,
  payload: Omit<SavedBoq, 'userId' | 'createdAt' | 'updatedAt'>
): { status: 'ok'; boq: SavedBoq } | { status: 'forbidden' } {
  const db = getDb();
  const now = new Date().toISOString();

  if (payload.id) {
    const existing = db
      .prepare('SELECT id, user_id FROM saved_boqs WHERE id = ?')
      .get(payload.id) as { id: string; user_id: string } | undefined;
    if (existing) {
      if (existing.user_id !== userId) return { status: 'forbidden' };
      db.prepare(`
        UPDATE saved_boqs
        SET reference_code = ?, project_title = ?, location_barangay = ?, client_name = ?,
            concrete_class = ?, items_json = ?, contingency_percent = ?, subtotal = ?,
            grand_total = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
      `).run(
        payload.referenceCode,
        payload.projectTitle,
        payload.locationBarangay,
        payload.clientName,
        payload.concreteClass,
        JSON.stringify(payload.items),
        payload.contingencyPercent,
        payload.subtotal,
        payload.grandTotal,
        now,
        payload.id,
        userId
      );
      const updated = db
        .prepare('SELECT * FROM saved_boqs WHERE id = ?')
        .get(payload.id) as unknown as RawBoqRow;
      return { status: 'ok', boq: mapBoq(updated) };
    }
  }

  const id = `boq-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const refCode =
    payload.referenceCode ||
    `SLATE-CDO-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;

  db.prepare(`
    INSERT INTO saved_boqs (
      id, reference_code, user_id, project_title, location_barangay, client_name,
      concrete_class, items_json, contingency_percent, subtotal, grand_total, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    refCode,
    userId,
    payload.projectTitle,
    payload.locationBarangay,
    payload.clientName,
    payload.concreteClass,
    JSON.stringify(payload.items),
    payload.contingencyPercent,
    payload.subtotal,
    payload.grandTotal,
    now,
    now
  );

  const created = db
    .prepare('SELECT * FROM saved_boqs WHERE id = ?')
    .get(id) as unknown as RawBoqRow;
  return { status: 'ok', boq: mapBoq(created) };
}

export function deleteUserBoq(
  boqId: string,
  userId: string
): { status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' } {
  const db = getDb();
  const existing = db
    .prepare('SELECT id, user_id FROM saved_boqs WHERE id = ?')
    .get(boqId) as { id: string; user_id: string } | undefined;
  if (!existing) return { status: 'not_found' };
  if (existing.user_id !== userId) return { status: 'forbidden' };
  db.prepare('DELETE FROM saved_boqs WHERE id = ? AND user_id = ?').run(boqId, userId);
  return { status: 'ok' };
}

interface RawOrderRow {
  id: string;
  receipt_no: string;
  user_id: string;
  buyer_name: string;
  buyer_username: string;
  project_title: string;
  boq_reference_code: string;
  delivery_barangay: string;
  delivery_address: string;
  payment_channel: string;
  bank_proxy_ref: string;
  groups_json: string;
  grand_total: number;
  legal_accepted_at: string;
  created_at: string;
  status: 'Confirmed' | 'Dispatched';
}

function mapOrder(row: RawOrderRow): PurchaseOrder {
  return {
    id: row.id,
    receiptNo: row.receipt_no,
    userId: row.user_id,
    buyerName: row.buyer_name,
    buyerUsername: row.buyer_username,
    projectTitle: row.project_title,
    boqReferenceCode: row.boq_reference_code,
    deliveryBarangay: row.delivery_barangay,
    deliveryAddress: row.delivery_address,
    paymentChannel: row.payment_channel,
    bankProxyRef: row.bank_proxy_ref,
    groups: JSON.parse(row.groups_json) as SupplierOrderGroup[],
    grandTotal: Number(row.grand_total),
    legalAcceptedAt: row.legal_accepted_at,
    createdAt: row.created_at,
    status: row.status,
  };
}

export function listOrdersByUser(userId: string): PurchaseOrder[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as unknown as RawOrderRow[];
  return rows.map(mapOrder);
}

export function createUserOrder(
  user: SlateUser,
  payload: {
    projectTitle: string;
    boqReferenceCode: string;
    deliveryBarangay: string;
    deliveryAddress: string;
    paymentChannel: string;
    bankProxyRef: string;
    groups: SupplierOrderGroup[];
    grandTotal: number;
    legalAcceptedAt: string;
  }
): PurchaseOrder {
  const db = getDb();
  const now = new Date();
  const dateToken = `${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const seq = String(Math.floor(100 + Math.random() * 899));
  const id = `ord-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const receiptNo = `RCT-CDO-${dateToken}-${seq}`;
  const bankProxyRef = payload.bankProxyRef || `CDO-PROXY-${Date.now().toString().slice(-7)}`;
  const createdAt = now.toISOString();

  db.prepare(`
    INSERT INTO orders (
      id, receipt_no, user_id, buyer_name, buyer_username, project_title,
      boq_reference_code, delivery_barangay, delivery_address, payment_channel,
      bank_proxy_ref, groups_json, grand_total, legal_accepted_at, created_at, status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')
  `).run(
    id,
    receiptNo,
    user.id,
    user.fullName,
    user.username,
    payload.projectTitle,
    payload.boqReferenceCode,
    payload.deliveryBarangay,
    payload.deliveryAddress,
    payload.paymentChannel,
    bankProxyRef,
    JSON.stringify(payload.groups),
    Number(Number(payload.grandTotal).toFixed(2)),
    payload.legalAcceptedAt,
    createdAt
  );

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as unknown as RawOrderRow;
  return mapOrder(created);
}

export function deleteUserOrder(
  orderId: string,
  userId: string
): { status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' } {
  const db = getDb();
  const existing = db
    .prepare('SELECT id, user_id FROM orders WHERE id = ?')
    .get(orderId) as { id: string; user_id: string } | undefined;
  if (!existing) return { status: 'not_found' };
  if (existing.user_id !== userId) return { status: 'forbidden' };
  db.prepare('DELETE FROM orders WHERE id = ? AND user_id = ?').run(orderId, userId);
  return { status: 'ok' };
}

