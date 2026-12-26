// ---------------------------------------------------------------------------
// Simple file database for Royal Food Hub.
// All data (customers, foods, orders, deliveries, bookings) is stored in one
// JSON file: data/db.json. The file is created from the seed data on first run.
// Keeping everything in one JSON object makes the storage easy to understand.
// ---------------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedDatabase } from './seed.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let cached = null;

function readFromDisk() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      if (data && Array.isArray(data.foods)) return data;
    } catch (err) {
      console.error('Could not read data file, creating fresh data:', err.message);
    }
  }
  const fresh = seedDatabase();
  fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2));
  return fresh;
}

export function getDb() {
  if (!cached) cached = readFromDisk();
  return cached;
}

export function saveDb() {
  if (!cached) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temp = `${DB_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(cached, null, 2));
  fs.renameSync(temp, DB_FILE); // write then rename keeps the file safe
}

// Returns the next value of a counter, e.g. nextNumber('order') -> 1001
export function nextNumber(name) {
  const db = getDb();
  db.counters[name] = (db.counters[name] || 0) + 1;
  return db.counters[name];
}

export function newId(prefix) {
  const db = getDb();
  return `${prefix}${nextNumber(prefix.toLowerCase())}`;
}

export function dbFilePath() {
  return DB_FILE;
}
