const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createLocalAuth, parseUsers } = require("./localAuth");

const users = JSON.stringify([
  { username: "Inventory@Logistics.com", password: "local-password-1234", role: "INVENTORY" },
]);

function response() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("demo passwords must be configured and not left as placeholders", () => {
  assert.throws(() => parseUsers("[]"), /at least one demo user/);
  assert.throws(
    () => parseUsers(JSON.stringify([{ username: "test-user", password: "CHANGE_THIS_password", role: "INVENTORY" }])),
    /Set a unique password/,
  );
});

test("login normalizes usernames and issues a bearer session", () => {
  const auth = createLocalAuth(users, { now: () => 1000 });
  const res = response();

  auth.login({ body: { username: "inventory@logistics.com", password: "local-password-1234" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.role, "INVENTORY");
  assert.equal(res.body.expiresAt, 1000 + 8 * 60 * 60 * 1000);

  const request = {
    get: () => `Bearer ${res.body.token}`,
  };
  auth.requireAuth(request, response(), () => {});
  assert.equal(request.auth.username, "inventory@logistics.com");
});

test("the documented local inventory demo account can sign in", () => {
  const example = fs.readFileSync(path.join(__dirname, "../.env.example"), "utf8");
  const serializedUsers = example.match(/^DEMO_USERS_JSON=(.+)$/m)?.[1];
  const auth = createLocalAuth(serializedUsers);
  const res = response();

  auth.login({
    body: {
      username: "inventory@logistics.com",
      password: "Inventory-Local-2026!",
    },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.role, "INVENTORY");
});

test("invalid passwords and expired sessions are rejected", () => {
  let currentTime = 1000;
  const auth = createLocalAuth(users, { now: () => currentTime, ttlMs: 100 });
  const loginResponse = response();

  auth.login({ body: { username: "inventory@logistics.com", password: "wrong-password" } }, loginResponse);
  assert.equal(loginResponse.statusCode, 401);

  const validResponse = response();
  auth.login({ body: { username: "inventory@logistics.com", password: "local-password-1234" } }, validResponse);
  const request = { get: () => `Bearer ${validResponse.body.token}` };
  currentTime += 101;
  const expiredResponse = response();
  let nextCalled = false;

  auth.requireAuth(request, expiredResponse, () => { nextCalled = true; });
  assert.equal(expiredResponse.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("role middleware denies authenticated users without the required role", () => {
  const auth = createLocalAuth(users);
  const res = response();
  let nextCalled = false;

  auth.requireRole("AUDITOR")({ auth: { role: "INVENTORY" } }, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
