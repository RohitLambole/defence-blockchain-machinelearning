const crypto = require("node:crypto");

const ROLES = new Set([
  "CHEMICAL_SUPPLIER",
  "METALLURGY_SUPPLIER",
  "MANUFACTURER",
  "ASSEMBLER",
  "QUALITY_CONTROL",
  "AUDITOR",
  "INVENTORY",
  "COMMAND",
]);
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function parseUsers(serializedUsers) {
  if (!serializedUsers) return [];

  let definitions;
  try {
    definitions = JSON.parse(serializedUsers);
  } catch {
    throw new Error("DEMO_USERS_JSON must contain a valid JSON array.");
  }
  if (!Array.isArray(definitions) || definitions.length === 0) {
    throw new Error("DEMO_USERS_JSON must contain at least one demo user.");
  }

  const usernames = new Set();
  return definitions.map((definition) => {
    const username = definition?.username?.trim().toLowerCase();
    const password = definition?.password;
    const role = definition?.role;

    if (!username || !/^[a-z0-9._@-]{3,80}$/.test(username)) {
      throw new Error("Each demo user needs a valid username (3-80 characters).");
    }
    if (usernames.has(username)) {
      throw new Error(`Duplicate demo username: ${username}.`);
    }
    usernames.add(username);

    if (typeof password !== "string" || password.length < 12 || /change.this|replace.me|placeholder/i.test(password)) {
      throw new Error(`Set a unique password of at least 12 characters for demo user ${username}.`);
    }
    if (!ROLES.has(role)) {
      throw new Error(`Unsupported role for demo user ${username}.`);
    }

    const salt = crypto.randomBytes(16);
    return {
      username,
      role,
      salt,
      passwordHash: crypto.scryptSync(password, salt, 64),
    };
  });
}

function createLocalAuth(serializedUsers, { now = Date.now, ttlMs = SESSION_TTL_MS } = {}) {
  const users = new Map(parseUsers(serializedUsers).map((user) => [user.username, user]));
  const sessions = new Map();

  function login(req, res) {
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const user = users.get(username);
    const salt = user?.salt || Buffer.alloc(16);
    const expectedHash = user?.passwordHash || Buffer.alloc(64);
    const suppliedHash = crypto.scryptSync(password, salt, 64);

    if (!user || !crypto.timingSafeEqual(suppliedHash, expectedHash)) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = now() + ttlMs;
    sessions.set(token, { username: user.username, role: user.role, expiresAt });
    return res.json({ token, expiresAt, user: { username: user.username, role: user.role } });
  }

  function requireAuth(req, res, next) {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(req.get("authorization") || "");
    const session = match && sessions.get(match[1]);
    if (!session || session.expiresAt <= now()) {
      if (match) sessions.delete(match[1]);
      return res.status(401).json({ error: "Please sign in again." });
    }
    req.auth = { username: session.username, role: session.role, token: match[1] };
    return next();
  }

  function requireRole(...roles) {
    return (req, res, next) => {
      if (!roles.includes(req.auth?.role)) {
        return res.status(403).json({ error: "Your account role cannot perform this action." });
      }
      return next();
    };
  }

  function currentUser(req, res) {
    return res.json({ user: { username: req.auth.username, role: req.auth.role } });
  }

  function logout(req, res) {
    sessions.delete(req.auth.token);
    return res.json({ message: "Signed out." });
  }

  return { login, requireAuth, requireRole, currentUser, logout, configured: users.size > 0 };
}

const localAuth = createLocalAuth(process.env.DEMO_USERS_JSON);

module.exports = { ...localAuth, createLocalAuth, parseUsers, ROLES };
