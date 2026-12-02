import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbPath = path.resolve(process.cwd(), 'data', 'slate.db');
const outPath = path.resolve(process.cwd(), 'd1-export.sql');

if (!fs.existsSync(dbPath)) {
  console.error(`Local SQLite database not found at ${dbPath}`);
  process.exit(1);
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  return `'${String(val).replace(/'/g, "''")}'`;
}

const db = new DatabaseSync(dbPath, { readOnly: true });
const lines = [
  '-- SLATE Catalogue D1 Data Export from local data/slate.db',
  '-- Import into Cloudflare D1 after applying d1-migration.sql:',
  '--   npx wrangler d1 execute slate-catalogue-db --remote --file=./d1-export.sql',
  '',
];

const tables = [
  {
    name: 'users',
    columns: ['id', 'username', 'password_hash', 'full_name', 'organization', 'barangay', 'created_at'],
  },
  {
    name: 'materials',
    columns: [
      'id',
      'code',
      'name',
      'category',
      'tags',
      'specification',
      'unit',
      'supplier',
      'barangay',
      'unit_price',
      'in_stock',
      'owner_user_id',
      'updated_by',
      'updated_at',
    ],
  },
  {
    name: 'price_logs',
    columns: [
      'id',
      'material_id',
      'material_name',
      'previous_price',
      'new_price',
      'updated_by',
      'user_id',
      'timestamp',
    ],
  },
  {
    name: 'saved_boqs',
    columns: [
      'id',
      'reference_code',
      'user_id',
      'project_title',
      'location_barangay',
      'client_name',
      'concrete_class',
      'items_json',
      'contingency_percent',
      'subtotal',
      'grand_total',
      'created_at',
      'updated_at',
    ],
  },
  {
    name: 'orders',
    columns: [
      'id',
      'receipt_no',
      'user_id',
      'buyer_name',
      'buyer_username',
      'project_title',
      'boq_reference_code',
      'delivery_barangay',
      'delivery_address',
      'payment_channel',
      'bank_proxy_ref',
      'groups_json',
      'grand_total',
      'legal_accepted_at',
      'created_at',
      'status',
    ],
  },
  {
    name: 'app_meta',
    columns: ['key', 'value'],
  },
];

let totalRows = 0;
for (const table of tables) {
  const rows = db.prepare(`SELECT ${table.columns.join(', ')} FROM ${table.name}`).all();
  for (const row of rows) {
    const values = table.columns.map((col) => sqlLiteral(row[col]));
    lines.push(
      `INSERT OR REPLACE INTO ${table.name} (${table.columns.join(', ')}) VALUES (${values.join(', ')});`
    );
    totalRows++;
  }
}

fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
console.log(`Exported ${totalRows} SQLite rows to ${outPath}`);
