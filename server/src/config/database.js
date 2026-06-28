const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../../data/cryptomall.db');
const DATA_DIR = path.dirname(DB_PATH);

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let _db = null;

function _lastId() {
  try { const r = _db.exec('SELECT last_insert_rowid()'); return r[0]?.values[0]?.[0] || 0; } catch { return 0; }
}

function createStatement(sql) {
  let boundParams = [];
  function _normalize(args) {
    if (args.length === 0) return [];
    return Array.isArray(args[0]) ? args[0] : [...args];
  }
  return {
    bind(...args) { boundParams = _normalize(args); return this; },
    get(...args) {
      boundParams = _normalize(args);
      const stmt = _db.prepare(sql);
      if (boundParams.length > 0) stmt.bind(boundParams);
      if (stmt.step()) { const row = stmt.getAsObject(); stmt.free(); return row; }
      stmt.free(); return undefined;
    },
    run(...args) {
      boundParams = _normalize(args);
      _db.run(sql, boundParams);
      return { changes: _db.getRowsModified(), lastInsertRowid: _lastId() };
    },
    all(...args) {
      boundParams = _normalize(args);
      const results = [];
      const stmt = _db.prepare(sql);
      if (boundParams.length > 0) stmt.bind(boundParams);
      while (stmt.step()) { results.push(stmt.getAsObject()); }
      stmt.free();
      return results;
    },
  };
}

const db = {
  prepare(sql) { return createStatement(sql); },
  run(sql, params) {
    if (!_db) throw new Error('Database not initialized');
    try { _db.run(sql, params || []); return { changes: _db.getRowsModified(), lastInsertRowid: _lastId() }; } catch (e) { throw e; }
  },
  get(sql, params) {
    if (!_db) throw new Error('Database not initialized');
    try {
      const stmt = _db.prepare(sql);
      if (params && params.length > 0) stmt.bind(params);
      if (stmt.step()) { const row = stmt.getAsObject(); stmt.free(); return row; }
      stmt.free(); return undefined;
    } catch (e) { throw e; }
  },
  all(sql, params) {
    if (!_db) throw new Error('Database not initialized');
    try {
      const results = [];
      const stmt = _db.prepare(sql);
      if (params && params.length > 0) stmt.bind(params);
      while (stmt.step()) { results.push(stmt.getAsObject()); }
      stmt.free();
      return results;
    } catch (e) { throw e; }
  },
  exec(sql) { if (!_db) throw new Error('Database not initialized'); return _db.exec(sql); },
  pragma(expr) { if (_db) _db.run(`PRAGMA ${expr}`); },
  getRowsModified() { return _db ? _db.getRowsModified() : 0; },
};

async function initDatabase() {
  const wasmPath = path.join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm');
  const wasmBinary = fs.readFileSync(wasmPath);
  const SQL = await initSqlJs({ wasmBinary });

  let initialData = null;
  if (fs.existsSync(DB_PATH)) {
    initialData = fs.readFileSync(DB_PATH);
  }

  _db = new SQL.Database(initialData || undefined);
  _db.run('PRAGMA foreign_keys = ON');
  _db.run('PRAGMA journal_mode = WAL');
  console.log('✓ Database initialized (sql.js + local WASM)');

  setInterval(() => {
    if (_db) { const data = _db.export(); fs.writeFileSync(DB_PATH, Buffer.from(data)); }
  }, 5000);

  process.on('exit', () => { if (_db) fs.writeFileSync(DB_PATH, Buffer.from(_db.export())); });
  process.on('SIGINT', () => { if (_db) fs.writeFileSync(DB_PATH, Buffer.from(_db.export())); process.exit(); });
  process.on('SIGTERM', () => { if (_db) fs.writeFileSync(DB_PATH, Buffer.from(_db.export())); process.exit(); });
}

module.exports = db;
module.exports.initDatabase = initDatabase;
