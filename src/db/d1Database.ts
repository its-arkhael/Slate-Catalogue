import type {
  BoqLineItem,
  MaterialItem,
  PurchaseOrder,
  SavedBoq,
  SlateUser,
  SupplierOrderGroup,
} from '../types/slate.ts';

export interface D1Meta {
  changes?: number;
  duration?: number;
  last_row_id?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: D1Meta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

const PBKDF2_ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return new Uint8Array(0);
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

async function derivePbkdf2Bits(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBuffer = new Uint8Array(salt).buffer;
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations,
      hash: 'SHA-256',
    },
    key,
    256
  );
  return new Uint8Array(bits);
}

export async function hashPasswordD1(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const derived = await derivePbkdf2Bits(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256:${PBKDF2_ITERATIONS}:${toHex(salt)}:${toHex(derived)}`;
}

export async function verifyPasswordD1(
  password: string,
  storedHash: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.startsWith('pbkdf2_sha256:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 4) return { valid: false, needsRehash: false };
    const iterations = Number(parts[1]);
    const salt = fromHex(parts[2]);
    const expected = fromHex(parts[3]);
    if (!Number.isFinite(iterations) || iterations < 1000 || salt.length === 0 || expected.length === 0) {
      return { valid: false, needsRehash: false };
    }
    const actual = await derivePbkdf2Bits(password, salt, iterations);
    return {
      valid: timingSafeEqualBytes(expected, actual),
      needsRehash: iterations !== PBKDF2_ITERATIONS,
    };
  }

  // Fallback for legacy Node scrypt hashes (`salt:hexHash`) imported from local slate.db
  const legacyParts = storedHash.split(':');
  if (legacyParts.length === 2) {
    const [salt, hexHash] = legacyParts;
    const expected = fromHex(hexHash);
    if (expected.length === 0) return { valid: false, needsRehash: false };
    try {
      const nodeCrypto = await import('node:crypto');
      const actual = new Uint8Array(nodeCrypto.scryptSync(password, salt, 64));
      const valid = timingSafeEqualBytes(expected, actual);
      return { valid, needsRehash: valid };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  return { valid: false, needsRehash: false };
}

let d1InitializedInIsolate = false;
const SCATALOGUE_SEED_HASH =
  'pbkdf2_sha256:100000:680357f5e8b5d4210eba1e9d84fa745a:f14aae9e007334327b795843a0c167cd86878ce28bbf9a1b110474e9ce6c139d';

export async function ensureD1Initialized(db: D1Database): Promise<void> {
  if (d1InitializedInIsolate) return;

  try {
    const marker = await db
      .prepare("SELECT value FROM app_meta WHERE key = 'fresh_scatalogue_seeded_v1'")
      .first<{ value: string }>();
    if (marker?.value) {
      d1InitializedInIsolate = true;
      return;
    }
  } catch {
    // Table does not exist yet on a fresh D1 database; initialize below.
  }

  const nowIso = new Date().toISOString();
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        organization TEXT NOT NULL,
        barangay TEXT NOT NULL,
        created_at TEXT NOT NULL
      )
    `),
    db.prepare(`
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
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS price_logs (
        id TEXT PRIMARY KEY,
        material_id TEXT NOT NULL,
        material_name TEXT NOT NULL,
        previous_price REAL NOT NULL,
        new_price REAL NOT NULL,
        updated_by TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        timestamp TEXT NOT NULL
      )
    `),
    db.prepare(`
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
      )
    `),
    db.prepare(`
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
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `),
  ]);

  await db.batch([
    db.prepare('CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_materials_barangay ON materials(barangay)'),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_materials_updated_name ON materials(updated_at DESC, name ASC)'
    ),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_materials_owner ON materials(owner_user_id)'),
    db
      .prepare(
        `INSERT OR IGNORE INTO users (id, username, password_hash, full_name, organization, barangay, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        'usr-scatalogue-01',
        'scatalogue',
        SCATALOGUE_SEED_HASH,
        'Slate Administrator',
        'SLATE Catalogue',
        'Carmen',
        nowIso
      ),
    db
      .prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fresh_scatalogue_reset_v1', ?)")
      .bind(nowIso),
    db
      .prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fresh_scatalogue_seeded_v1', ?)")
      .bind(nowIso),
  ]);

  d1InitializedInIsolate = true;
}

export async function getPersistentSessionSecretD1(db: D1Database): Promise<string> {
  await ensureD1Initialized(db);
  const existing = await db
    .prepare("SELECT value FROM app_meta WHERE key = 'server_session_secret_v1'")
    .first<{ value: string }>();
  if (existing?.value) {
    return existing.value;
  }
  const generated = randomHex(32);
  await db
    .prepare("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('server_session_secret_v1', ?)")
    .bind(generated)
    .run();
  const stored = await db
    .prepare("SELECT value FROM app_meta WHERE key = 'server_session_secret_v1'")
    .first<{ value: string }>();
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

export async function usernameExistsD1(db: D1Database, username: string): Promise<boolean> {
  const trimmed = username.trim();
  if (!trimmed) return false;
  const row = await db
    .prepare('SELECT id FROM users WHERE lower(username) = lower(?)')
    .bind(trimmed)
    .first<{ id: string }>();
  return Boolean(row);
}

export async function findUserForLoginD1(
  db: D1Database,
  username: string
): Promise<{ user: SlateUser; passwordHash: string } | null> {
  const row = await db
    .prepare('SELECT * FROM users WHERE lower(username) = lower(?)')
    .bind(username.trim())
    .first<RawUserRow>();
  if (!row) return null;
  return { user: mapUser(row), passwordHash: row.password_hash };
}

export async function upgradeUserPasswordHashD1(
  db: D1Database,
  userId: string,
  plainPassword: string
): Promise<void> {
  const newHash = await hashPasswordD1(plainPassword);
  await db
    .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .bind(newHash, userId)
    .run();
}

export async function findUserByIdD1(db: D1Database, id: string): Promise<SlateUser | null> {
  const row = await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(id)
    .first<RawUserRow>();
  return row ? mapUser(row) : null;
}

export async function createUserAccountD1(
  db: D1Database,
  params: {
    username: string;
    password: string;
    fullName: string;
    organization: string;
    barangay: string;
  }
): Promise<SlateUser> {
  const normalizedUsername = params.username.trim().toLowerCase();
  const existing = await db
    .prepare('SELECT id FROM users WHERE lower(username) = lower(?)')
    .bind(normalizedUsername)
    .first<{ id: string }>();
  if (existing) {
    throw new Error('USERNAME_EXISTS');
  }

  const id = `usr-${Date.now()}-${randomHex(3)}`;
  const createdAt = new Date().toISOString();
  const passwordHash = await hashPasswordD1(params.password);
  const fullName = params.fullName.trim();
  const organization = params.organization.trim() || 'Independent Practice';
  const barangay = params.barangay.trim() || 'Carmen';

  await db
    .prepare(
      `INSERT INTO users (id, username, password_hash, full_name, organization, barangay, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, normalizedUsername, passwordHash, fullName, organization, barangay, createdAt)
    .run();

  return {
    id,
    username: normalizedUsername,
    fullName,
    organization,
    roles: ['Estimator', 'Uploader'],
    barangay,
    createdAt,
  };
}

export async function updateUserProfileD1(
  db: D1Database,
  userId: string,
  params: {
    fullName: string;
    organization: string;
    username: string;
    password?: string;
  }
): Promise<SlateUser> {
  const normalizedUsername = params.username.trim().toLowerCase();
  const fullName = params.fullName.trim();
  const organization = params.organization.trim();

  const existing = await db
    .prepare('SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?')
    .bind(normalizedUsername, userId)
    .first<{ id: string }>();
  if (existing) {
    throw new Error('USERNAME_EXISTS');
  }

  if (params.password && params.password.length > 0) {
    const newHash = await hashPasswordD1(params.password);
    await db
      .prepare(
        `UPDATE users
         SET full_name = ?, organization = ?, username = ?, password_hash = ?
         WHERE id = ?`
      )
      .bind(fullName, organization, normalizedUsername, newHash, userId)
      .run();
  } else {
    await db
      .prepare(
        `UPDATE users
         SET full_name = ?, organization = ?, username = ?
         WHERE id = ?`
      )
      .bind(fullName, organization, normalizedUsername, userId)
      .run();
  }

  await db
    .prepare(
      `UPDATE materials
       SET updated_by = ?
       WHERE owner_user_id = ?`
    )
    .bind(fullName, userId)
    .run();

  const updated = await findUserByIdD1(db, userId);
  if (!updated) {
    throw new Error('USER_NOT_FOUND');
  }
  return updated;
}

export async function deleteUserAccountD1(db: D1Database, userId: string): Promise<boolean> {
  const existing = await db
    .prepare('SELECT id FROM users WHERE id = ?')
    .bind(userId)
    .first<{ id: string }>();
  if (!existing) return false;

  await db.batch([
    db.prepare('DELETE FROM materials WHERE owner_user_id = ?').bind(userId),
    db.prepare('DELETE FROM price_logs WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM saved_boqs WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM orders WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
  return true;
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

export async function listMaterialsD1(db: D1Database): Promise<MaterialItem[]> {
  const { results } = await db
    .prepare('SELECT * FROM materials ORDER BY updated_at DESC, name ASC')
    .all<RawMaterialRow>();
  return results.map(mapMaterial);
}

export interface PaginatedMaterialsResult {
  items: MaterialItem[];
  total: number;
  filteredTotal: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function queryMaterialsPaginatedD1(
  db: D1Database,
  params: {
    search?: string;
    categories?: MaterialItem['category'][];
    barangay?: string;
    page?: number;
    limit?: number;
  }
): Promise<PaginatedMaterialsResult> {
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

  const totalRow = await db
    .prepare('SELECT COUNT(*) AS cnt FROM materials')
    .first<{ cnt: number }>();
  const total = Number(totalRow?.cnt) || 0;

  const filteredRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM materials ${whereSql}`)
    .bind(...sqlArgs)
    .first<{ cnt: number }>();
  const filteredTotal = Number(filteredRow?.cnt) || 0;

  const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * limit;

  const { results } = await db
    .prepare(
      `SELECT * FROM materials ${whereSql} ORDER BY updated_at DESC, name ASC LIMIT ? OFFSET ?`
    )
    .bind(...sqlArgs, limit, offset)
    .all<RawMaterialRow>();

  return {
    items: results.map(mapMaterial),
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

async function generateUniqueMaterialCodeD1(
  db: D1Database,
  category: MaterialItem['category']
): Promise<string> {
  const prefix = CATEGORY_CODE_PREFIX[category] || 'MAT';
  for (let i = 0; i < 20; i++) {
    const suffix = randomHex(2).toUpperCase();
    const candidate = `${prefix}-${suffix}`;
    const existing = await db
      .prepare('SELECT id FROM materials WHERE upper(code) = upper(?)')
      .bind(candidate)
      .first<{ id: string }>();
    if (!existing) return candidate;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export async function createMaterialUploadD1(
  db: D1Database,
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
): Promise<MaterialItem> {
  const providedCode = (entry.code || '').trim().toUpperCase();
  const code = providedCode || (await generateUniqueMaterialCodeD1(db, entry.category));
  const dup = await db
    .prepare('SELECT id FROM materials WHERE upper(code) = upper(?)')
    .bind(code)
    .first<{ id: string }>();
  if (dup) {
    throw new Error('CODE_EXISTS');
  }

  const id = `mat-${Date.now()}-${randomHex(2)}`;
  const now = new Date().toISOString();
  const price = Number(Number(entry.unitPrice).toFixed(2));

  await db
    .prepare(
      `INSERT INTO materials (
        id, code, name, category, tags, specification, unit, supplier, barangay,
        unit_price, in_stock, owner_user_id, updated_by, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    )
    .bind(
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
    )
    .run();

  const created = await db
    .prepare('SELECT * FROM materials WHERE id = ?')
    .bind(id)
    .first<RawMaterialRow>();
  if (!created) throw new Error('MATERIAL_INSERT_FAILED');
  return mapMaterial(created);
}

export async function updateOwnedMaterialD1(
  db: D1Database,
  materialId: string,
  owner: SlateUser,
  patch: { unitPrice: number; inStock: boolean }
): Promise<{ status: 'ok'; item: MaterialItem } | { status: 'not_found' } | { status: 'forbidden' }> {
  const existing = await db
    .prepare('SELECT * FROM materials WHERE id = ?')
    .bind(materialId)
    .first<RawMaterialRow>();
  if (!existing) return { status: 'not_found' };
  if (!existing.owner_user_id || existing.owner_user_id !== owner.id) {
    return { status: 'forbidden' };
  }

  const now = new Date().toISOString();
  const newPrice = Number(Number(patch.unitPrice).toFixed(2));
  const inStockInt = patch.inStock ? 1 : 0;

  await db.batch([
    db
      .prepare(
        `UPDATE materials
         SET unit_price = ?, in_stock = ?, updated_by = ?, updated_at = ?
         WHERE id = ? AND owner_user_id = ?`
      )
      .bind(newPrice, inStockInt, owner.fullName, now, materialId, owner.id),
    db
      .prepare(
        `INSERT INTO price_logs (
          id, material_id, material_name, previous_price, new_price, updated_by, user_id, timestamp
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        `log-${Date.now()}-${randomHex(2)}`,
        materialId,
        existing.name,
        existing.unit_price,
        newPrice,
        owner.fullName,
        owner.id,
        now
      ),
  ]);

  const updated = await db
    .prepare('SELECT * FROM materials WHERE id = ?')
    .bind(materialId)
    .first<RawMaterialRow>();
  if (!updated) return { status: 'not_found' };
  return { status: 'ok', item: mapMaterial(updated) };
}

export async function deleteOwnedMaterialD1(
  db: D1Database,
  materialId: string,
  ownerId: string
): Promise<{ status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' }> {
  const existing = await db
    .prepare('SELECT id, owner_user_id FROM materials WHERE id = ?')
    .bind(materialId)
    .first<{ id: string; owner_user_id: string | null }>();
  if (!existing) return { status: 'not_found' };
  if (!existing.owner_user_id || existing.owner_user_id !== ownerId) {
    return { status: 'forbidden' };
  }

  await db
    .prepare('DELETE FROM materials WHERE id = ? AND owner_user_id = ?')
    .bind(materialId, ownerId)
    .run();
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

export async function listSavedBoqsByUserD1(
  db: D1Database,
  userId: string
): Promise<SavedBoq[]> {
  const { results } = await db
    .prepare('SELECT * FROM saved_boqs WHERE user_id = ? ORDER BY updated_at DESC')
    .bind(userId)
    .all<RawBoqRow>();
  return results.map(mapBoq);
}

export async function saveUserBoqD1(
  db: D1Database,
  userId: string,
  payload: Omit<SavedBoq, 'userId' | 'createdAt' | 'updatedAt'>
): Promise<{ status: 'ok'; boq: SavedBoq } | { status: 'forbidden' }> {
  const now = new Date().toISOString();

  if (payload.id) {
    const existing = await db
      .prepare('SELECT id, user_id FROM saved_boqs WHERE id = ?')
      .bind(payload.id)
      .first<{ id: string; user_id: string }>();
    if (existing) {
      if (existing.user_id !== userId) return { status: 'forbidden' };
      await db
        .prepare(
          `UPDATE saved_boqs
           SET reference_code = ?, project_title = ?, location_barangay = ?, client_name = ?,
               concrete_class = ?, items_json = ?, contingency_percent = ?, subtotal = ?,
               grand_total = ?, updated_at = ?
           WHERE id = ? AND user_id = ?`
        )
        .bind(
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
        )
        .run();

      const updated = await db
        .prepare('SELECT * FROM saved_boqs WHERE id = ?')
        .bind(payload.id)
        .first<RawBoqRow>();
      if (!updated) throw new Error('BOQ_UPDATE_FAILED');
      return { status: 'ok', boq: mapBoq(updated) };
    }
  }

  const id = `boq-${Date.now()}-${randomHex(2)}`;
  const refCode =
    payload.referenceCode ||
    `SLATE-CDO-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;

  await db
    .prepare(
      `INSERT INTO saved_boqs (
        id, reference_code, user_id, project_title, location_barangay, client_name,
        concrete_class, items_json, contingency_percent, subtotal, grand_total, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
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
    )
    .run();

  const created = await db
    .prepare('SELECT * FROM saved_boqs WHERE id = ?')
    .bind(id)
    .first<RawBoqRow>();
  if (!created) throw new Error('BOQ_INSERT_FAILED');
  return { status: 'ok', boq: mapBoq(created) };
}

export async function deleteUserBoqD1(
  db: D1Database,
  boqId: string,
  userId: string
): Promise<{ status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' }> {
  const existing = await db
    .prepare('SELECT id, user_id FROM saved_boqs WHERE id = ?')
    .bind(boqId)
    .first<{ id: string; user_id: string }>();
  if (!existing) return { status: 'not_found' };
  if (existing.user_id !== userId) return { status: 'forbidden' };
  await db
    .prepare('DELETE FROM saved_boqs WHERE id = ? AND user_id = ?')
    .bind(boqId, userId)
    .run();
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

export async function listOrdersByUserD1(
  db: D1Database,
  userId: string
): Promise<PurchaseOrder[]> {
  const { results } = await db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .bind(userId)
    .all<RawOrderRow>();
  return results.map(mapOrder);
}

export async function createUserOrderD1(
  db: D1Database,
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
): Promise<PurchaseOrder> {
  const now = new Date();
  const dateToken = `${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const seq = String(Math.floor(100 + Math.random() * 899));
  const id = `ord-${Date.now()}-${randomHex(2)}`;
  const receiptNo = `RCT-CDO-${dateToken}-${seq}`;
  const bankProxyRef = payload.bankProxyRef || `CDO-PROXY-${Date.now().toString().slice(-7)}`;
  const createdAt = now.toISOString();

  await db
    .prepare(
      `INSERT INTO orders (
        id, receipt_no, user_id, buyer_name, buyer_username, project_title,
        boq_reference_code, delivery_barangay, delivery_address, payment_channel,
        bank_proxy_ref, groups_json, grand_total, legal_accepted_at, created_at, status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')`
    )
    .bind(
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
    )
    .run();

  const created = await db
    .prepare('SELECT * FROM orders WHERE id = ?')
    .bind(id)
    .first<RawOrderRow>();
  if (!created) throw new Error('ORDER_INSERT_FAILED');
  return mapOrder(created);
}

export async function deleteUserOrderD1(
  db: D1Database,
  orderId: string,
  userId: string
): Promise<{ status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' }> {
  const existing = await db
    .prepare('SELECT id, user_id FROM orders WHERE id = ?')
    .bind(orderId)
    .first<{ id: string; user_id: string }>();
  if (!existing) return { status: 'not_found' };
  if (existing.user_id !== userId) return { status: 'forbidden' };
  await db
    .prepare('DELETE FROM orders WHERE id = ? AND user_id = ?')
    .bind(orderId, userId)
    .run();
  return { status: 'ok' };
}
