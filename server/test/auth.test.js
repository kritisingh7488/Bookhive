import test from 'node:test';
import assert from 'node:assert';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import { isOwnerOrAdmin } from '../src/middleware/role.js';

dotenv.config();

test('Authentication & Role-Based Access Control (RBAC)', async (t) => {
  await connectDB();

  // Start app on ephemeral port for tests
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const timestamp = Date.now();
  const testUser = {
    username: `reader_${timestamp}`,
    email: `reader_${timestamp}@bookhive.test`,
    password: 'Password123!',
    displayName: 'Test Reader',
  };

  let authCookie = null;
  let testUserId = null;

  // 1. Successful Registration
  await t.test('POST /api/auth/register should register reader and set HttpOnly cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();

    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.username, testUser.username);
    assert.strictEqual(data.user.email, testUser.email);
    assert.strictEqual(data.user.role, 'reader');
    assert.strictEqual(data.user.passwordHash, undefined, 'passwordHash must never be exposed');

    testUserId = data.user._id;

    // Verify Set-Cookie header
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie, 'Response must include Set-Cookie header');
    assert.ok(setCookie.includes('token='), 'Cookie must contain token');
    assert.ok(setCookie.toLowerCase().includes('httponly'), 'Cookie must be HttpOnly');

    // Store cookie for subsequent authenticated tests
    authCookie = setCookie.split(';')[0];
  });

  // 2. Prevent Role Escalation during Registration
  await t.test('POST /api/auth/register should ignore role parameter and force role: reader', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `hacker_${timestamp}`,
        email: `hacker_${timestamp}@bookhive.test`,
        password: 'Password123!',
        role: 'admin', // Attempted privilege escalation
      }),
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.user.role, 'reader', 'Public registration MUST always assign reader role');
  });

  // 3. Reject Duplicate Username and Duplicate Email
  await t.test('POST /api/auth/register should reject duplicate username', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: testUser.username, // duplicate
        email: `different_${timestamp}@bookhive.test`,
        password: 'Password123!',
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('username is already taken'));
  });

  await t.test('POST /api/auth/register should reject duplicate email', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `unique_${timestamp}`,
        email: testUser.email, // duplicate
        password: 'Password123!',
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('account with this email'));
  });

  // 4. Reject Weak or Invalid Inputs
  await t.test('POST /api/auth/register should reject short or weak password', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `user_${timestamp}_weak`,
        email: `weak_${timestamp}@bookhive.test`,
        password: 'weak', // too short & no numbers
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('at least 8 characters'));
  });

  // 5. Successful Login
  await t.test('POST /api/auth/login should authenticate valid user and return safe user object', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password,
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.email, testUser.email);
    assert.strictEqual(data.user.passwordHash, undefined, 'passwordHash must not be returned');

    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie.includes('token='), 'Login must issue token cookie');
  });

  // 6. Reject Invalid Credentials (Uniform error message)
  await t.test('POST /api/auth/login should reject wrong password with generic 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        password: 'WrongPassword999!',
      }),
    });

    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.strictEqual(data.message, 'Invalid email or password.');
  });

  await t.test('POST /api/auth/login should reject non-existent email with generic 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ghost_user_999@bookhive.test',
        password: 'Password123!',
      }),
    });

    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.strictEqual(data.message, 'Invalid email or password.');
  });

  // 7. GET /api/auth/me Persistence
  await t.test('GET /api/auth/me should return user session when valid cookie is provided', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: authCookie },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.username, testUser.username);
    assert.strictEqual(data.user.role, 'reader');
    assert.strictEqual(data.user.passwordHash, undefined);
  });

  // 8. Reject Unauthenticated / Malformed / Expired Tokens
  await t.test('GET /api/auth/me should return 401 when no token is present', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('authentication required'));
  });

  await t.test('GET /api/auth/me should return 401 when token is invalid or malformed', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: 'token=invalid.tampered.token' },
    });
    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  await t.test('GET /api/auth/me should return 401 when token is expired', async () => {
    const secret = process.env.JWT_SECRET || 'bookhive_secret_jwt_key_super_secure_32_characters_minimum_2026';
    const expiredToken = jwt.sign({ id: testUserId }, secret, { expiresIn: '1ms' });

    // Wait 10ms for expiration
    await new Promise((r) => setTimeout(r, 10));

    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `token=${expiredToken}` },
    });

    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.ok(data.message.toLowerCase().includes('expired'));
  });

  // 9. Role-Based Access Control (RBAC) Enforcement
  await t.test('Reader account should receive 403 Forbidden on author-only route', async () => {
    const res = await fetch(`${baseUrl}/api/auth/author-only`, {
      headers: { Cookie: authCookie },
    });

    assert.strictEqual(res.status, 403);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('forbidden'));
  });

  await t.test('Reader account should receive 403 Forbidden on admin-only route', async () => {
    const res = await fetch(`${baseUrl}/api/auth/admin-only`, {
      headers: { Cookie: authCookie },
    });

    assert.strictEqual(res.status, 403);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('forbidden'));
  });

  await t.test('Author seed account should have access to author-only route', async () => {
    const authorUser = await User.findOne({ username: 'elena_vance' });
    assert.ok(authorUser, 'Elena Vance seed author should exist');

    const secret = process.env.JWT_SECRET || 'bookhive_secret_jwt_key_super_secure_32_characters_minimum_2026';
    const authorToken = jwt.sign({ id: authorUser._id }, secret, { expiresIn: '1h' });

    const res = await fetch(`${baseUrl}/api/auth/author-only`, {
      headers: { Cookie: `token=${authorToken}` },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
  });

  await t.test('Admin seed account should have access to admin-only route', async () => {
    const adminUser = await User.findOne({ username: 'admin_bookhive' });
    assert.ok(adminUser, 'Admin seed user should exist');

    const secret = process.env.JWT_SECRET || 'bookhive_secret_jwt_key_super_secure_32_characters_minimum_2026';
    const adminToken = jwt.sign({ id: adminUser._id }, secret, { expiresIn: '1h' });

    const res = await fetch(`${baseUrl}/api/auth/admin-only`, {
      headers: { Cookie: `token=${adminToken}` },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
  });

  // 10. Resource Ownership Verification Helper
  await t.test('isOwnerOrAdmin should correctly verify ownership and admin override', async () => {
    const reader = { _id: '507f1f77bcf86cd799439011', role: 'reader' };
    const otherUser = { _id: '507f1f77bcf86cd799439022', role: 'reader' };
    const admin = { _id: '507f1f77bcf86cd799439033', role: 'admin' };

    const resourceOwnerId = '507f1f77bcf86cd799439011';

    assert.strictEqual(isOwnerOrAdmin(reader, resourceOwnerId), true, 'Owner should have access');
    assert.strictEqual(isOwnerOrAdmin(otherUser, resourceOwnerId), false, 'Non-owner reader should be denied');
    assert.strictEqual(isOwnerOrAdmin(admin, resourceOwnerId), true, 'Admin should have access to any resource');
  });

  // 11. Logout Functionality
  await t.test('POST /api/auth/logout should clear authentication cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: authCookie },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);

    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie, 'Logout must send set-cookie to expire token');
    assert.ok(setCookie.includes('Expires=') || setCookie.includes('Max-Age=0') || setCookie.includes('token=;'));
  });

  // Cleanup test users created in this run
  await User.deleteMany({ email: { $regex: /@bookhive\.test$/ } });

  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});
