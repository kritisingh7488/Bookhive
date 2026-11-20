import test from 'node:test';
import assert from 'node:assert';
import app from '../src/app.js';

test('GET /api/health should return 200 with healthy status', async (t) => {
  // Start server on an ephemeral port
  const server = app.listen(0);
  const { port } = server.address();
  
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.strictEqual(res.status, 200);
    
    const data = await res.json();
    assert.strictEqual(data.status, 'healthy');
    assert.strictEqual(data.service, 'BookHive API');
    assert.strictEqual(data.version, '1.0.0');
    assert.strictEqual(data.palette.background, '#FFF8F0');
    assert.strictEqual(data.palette.primaryAccent, '#641E35');
    assert.strictEqual(data.palette.secondaryAccent, '#D9A0AD');
    assert.strictEqual(data.palette.darkText, '#3B2029');
    assert.ok(data.database, 'database status should be present in health response');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET / should return 200 with welcome message', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();
  
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.message, 'Welcome to the BookHive API');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /unknown-route should return 404 with resource not found message', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();
  
  try {
    const res = await fetch(`http://127.0.0.1:${port}/unknown-route`);
    assert.strictEqual(res.status, 404);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
