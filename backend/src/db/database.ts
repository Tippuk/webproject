import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { hashPassword } from '../lib/password.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DATABASE_PATH ?? path.join(__dirname, '../../data/expenses.db');

let _db: SqlJsDatabase | null = null;

function ensureDir(p: string) {
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export async function initDb(): Promise<SqlJsDatabase> {
  if (_db) return _db;
  const SQL = await initSqlJs();
  ensureDir(dbPath);
  if (fs.existsSync(dbPath)) {
    const buf = fs.readFileSync(dbPath);
    _db = new SQL.Database(buf);
  } else {
    _db = new SQL.Database();
  }

  _db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      login TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#6366f1',
      icon TEXT DEFAULT '',
      UNIQUE(user_id, name),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      category_id INTEGER NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS incomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      source TEXT,
      description TEXT,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  migrateAddUserIdIfNeeded();
  migrateCategoriesIconIfNeeded();
  saveDb();
  return _db;
}

function migrateCategoriesIconIfNeeded() {
  try {
    const tableInfo = _db!.exec('PRAGMA table_info(categories)');
    const columns = (tableInfo[0]?.values ?? []).map((r: unknown) => (r as string[])[1]);
    if (columns.includes('icon')) return;
    _db!.run('ALTER TABLE categories ADD COLUMN icon TEXT DEFAULT \'\'');
  } catch (_) {}
}

const DEFAULT_CATEGORIES = [
  ['Еда', '#ef4444'],
  ['Транспорт', '#f97316'],
  ['Жильё', '#eab308'],
  ['Развлечения', '#22c55e'],
  ['Здоровье', '#06b6d4'],
  ['Прочее', '#8b5cf6'],
] as const;

function migrateAddUserIdIfNeeded() {
  try {
    const tableInfo = _db!.exec('PRAGMA table_info(categories)');
    const columns = (tableInfo[0]?.values ?? []).map((r: unknown) => (r as string[])[1]);
    if (columns.includes('user_id')) return;
  } catch {
    return;
  }
  try {
    _db!.run('ALTER TABLE categories ADD COLUMN user_id INTEGER');
    _db!.run('ALTER TABLE expenses ADD COLUMN user_id INTEGER');
    _db!.run('ALTER TABLE incomes ADD COLUMN user_id INTEGER');
    const rows = _db!.prepare('SELECT id FROM categories').all() as { id: number }[];
    if (rows.length > 0) {
      const result = _db!.prepare('INSERT INTO users (login, password_hash) VALUES (?, ?)').run('imported', hashPassword('imported'));
      const uid = result.lastInsertRowid as number;
      _db!.run('UPDATE categories SET user_id = ? WHERE user_id IS NULL', [uid]);
      _db!.run('UPDATE expenses SET user_id = ? WHERE user_id IS NULL', [uid]);
      _db!.run('UPDATE incomes SET user_id = ? WHERE user_id IS NULL', [uid]);
    }
  } catch (_) {}
}

export function createDefaultCategoriesForUser(userId: number) {
  for (const [name, color] of DEFAULT_CATEGORIES) {
    try {
      getDb().prepare('INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)').run(userId, name, color);
    } catch (_) {}
  }
}

function saveDb() {
  if (_db && dbPath) {
    const data = _db.export();
    const buf = Buffer.from(data);
    fs.writeFileSync(dbPath, buf);
  }
}

function createPrepared(db: SqlJsDatabase, sql: string) {
  return {
    all(...params: (string | number | null)[]) {
      const stmt = db.prepare(sql);
      stmt.bind(params as number | string | null[]);
      const rows: Record<string, unknown>[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as Record<string, unknown>);
      }
      stmt.free();
      return rows;
    },
    get(...params: (string | number | null)[]) {
      const stmt = db.prepare(sql);
      stmt.bind(params as number | string | null[]);
      const row = stmt.step() ? stmt.getAsObject() : null;
      stmt.free();
      return row as Record<string, unknown> | null;
    },
    run(...params: (string | number | null)[]) {
      db.run(sql, params as number | string | null[]);
      saveDb();
      const r = db.exec('SELECT last_insert_rowid() as id');
      const lastInsertRowid = r.length ? (r[0].values[0][0] as number) : 0;
      return { lastInsertRowid, changes: db.getRowsModified() };
    },
  };
}

export function getDb() {
  if (!_db) throw new Error('Database not initialized. Call initDb() first.');
  return {
    prepare: (sql: string) => createPrepared(_db!, sql),
  };
}
