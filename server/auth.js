// ---------------------------------------------------------------------------
// Password hashing, login sessions and permission checks.
// Passwords are never stored in plain text: Node's built-in crypto module
// creates a random salt and a scrypt hash for every password.
// ---------------------------------------------------------------------------
import crypto from 'node:crypto';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(String(password), salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

const SESSION_DAYS = 7;

export function createSession(db, user, role) {
  // Remove old expired sessions to keep the data file small.
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions.push({
    token,
    userId: user.id,
    role,
    name: user.name || user.fullName,
    email: user.email,
    createdAt: new Date().toISOString(),
    expiresAt: now + SESSION_DAYS * 24 * 60 * 60 * 1000
  });
  return token;
}

export function destroySession(db, token) {
  db.sessions = db.sessions.filter((s) => s.token !== token);
}

export function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  if (req.headers['x-auth-token']) return String(req.headers['x-auth-token']);
  return null;
}

// Attaches req.user (or null) to every request that has a valid token.
export function attachUser(db) {
  return (req, res, next) => {
    req.user = null;
    const token = readToken(req);
    if (token) {
      const session = db.sessions.find((s) => s.token === token && s.expiresAt > Date.now());
      if (session) req.user = session;
    }
    next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please login first.' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Admin login required.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin permission required.' });
  next();
}
