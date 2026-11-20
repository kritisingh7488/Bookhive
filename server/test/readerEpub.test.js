import test from 'node:test';
import assert from 'node:assert';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Book from '../src/models/Book.js';
import User from '../src/models/User.js';
import ReadingProgress from '../src/models/ReadingProgress.js';

dotenv.config();

test('In-App Reader EPUB Streaming & Progress API (/api/books/:id/epub & /progress)', async (t) => {
  await connectDB();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // Find a verified Gutenberg book with an EPUB
  const book = await Book.findOne({
    status: 'published',
    'formats.formatType': 'epub',
  }).lean();
  assert.ok(book, 'Expected at least one published book with an EPUB format');

  // Authenticate as test reader user
  let readerCookie = null;
  const testEmail = `reader_epub_${Date.now()}@readerepub.internal`;
  const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `reader_epub_${Date.now()}`,
      email: testEmail,
      password: 'Password123!',
      displayName: 'EPUB Reader Tester',
    }),
  });
  assert.strictEqual(registerRes.status, 201);
  const rawCookie = registerRes.headers.get('set-cookie');
  assert.ok(rawCookie, 'Expected Set-Cookie on register');
  readerCookie = rawCookie.split(';')[0];

  // 1. GET /api/books/:id/epub - Successful Stream
  await t.test('GET /api/books/:id/epub should stream valid EPUB with range support', async () => {
    const res = await fetch(`${baseUrl}/api/books/${book._id}/epub`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('content-type'), 'application/epub+zip');
    assert.strictEqual(res.headers.get('accept-ranges'), 'bytes');
    assert.ok(Number(res.headers.get('content-length')) > 1000, 'EPUB content length should be substantive');

    const arrayBuffer = await res.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer.slice(0, 4));
    // Verify standard ZIP magic header: PK\x03\x04 (0x50, 0x4B, 0x03, 0x04)
    assert.strictEqual(bytes[0], 0x50);
    assert.strictEqual(bytes[1], 0x4b);
    assert.strictEqual(bytes[2], 0x03);
    assert.strictEqual(bytes[3], 0x04);
  });

  // 2. Error handling: invalid ID and not found
  await t.test('GET /api/books/:id/epub should reject invalid ID format', async () => {
    const res = await fetch(`${baseUrl}/api/books/invalid-id-xyz/epub`);
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  await t.test('GET /api/books/:id/epub should return 404 for non-existent book', async () => {
    const res = await fetch(`${baseUrl}/api/books/6ad4d08c1a519b15f11c0000/epub`);
    assert.strictEqual(res.status, 404);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  // 3. Security: Path-traversal protection
  await t.test('streamBookEpub rejects format paths outside canonical storageRoot with 403', async () => {
    // Create a temporary published book with a malicious external path
    const maliciousBook = await Book.create({
      title: 'Malicious Traversal Test Book',
      authorName: 'Attacker',
      description: 'Testing path traversal rejection',
      genres: ['Classic Literature'],
      status: 'published',
      gutenbergId: 9999000 + Math.floor(Math.random() * 900),
      formats: [
        {
          formatType: 'epub',
          mimeType: 'application/epub+zip',
          localPath: '../../../../Windows/System32/drivers/etc/hosts',
        },
      ],
    });

    const res = await fetch(`${baseUrl}/api/books/${maliciousBook._id}/epub`);
    assert.strictEqual(res.status, 403);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.includes('Access denied'));

    // Clean up temporary book
    await Book.deleteOne({ _id: maliciousBook._id });
  });

  // 4. Reading Progress: Authentication enforcement
  await t.test('GET /api/books/:id/progress should require authentication', async () => {
    const res = await fetch(`${baseUrl}/api/books/${book._id}/progress`);
    assert.strictEqual(res.status, 401);
  });

  await t.test('PUT /api/books/:id/progress should require authentication', async () => {
    const res = await fetch(`${baseUrl}/api/books/${book._id}/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressPercent: 25 }),
    });
    assert.strictEqual(res.status, 401);
  });

  // 5. Reading Progress: Save and Resume
  await t.test('PUT & GET /api/books/:id/progress correctly stores and retrieves EPUB CFI location', async () => {
    const testCfi = 'epubcfi(/6/14[chapter_001]!/4/2/10/1:0)';
    const testChapter = 'Chapter I: The Arrival';

    const saveRes = await fetch(`${baseUrl}/api/books/${book._id}/progress`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: readerCookie,
      },
      body: JSON.stringify({
        progressPercent: 32,
        currentLocationCfi: testCfi,
        currentChapterTitle: testChapter,
      }),
    });
    assert.strictEqual(saveRes.status, 200);
    const saveData = await saveRes.json();
    assert.strictEqual(saveData.success, true);
    assert.strictEqual(saveData.progress.progressPercent, 32);
    assert.strictEqual(saveData.progress.currentLocationCfi, testCfi);
    assert.strictEqual(saveData.progress.currentChapterTitle, testChapter);
    assert.strictEqual(saveData.progress.status, 'currently_reading');

    // Retrieve progress
    const getRes = await fetch(`${baseUrl}/api/books/${book._id}/progress`, {
      headers: { Cookie: readerCookie },
    });
    assert.strictEqual(getRes.status, 200);
    const getData = await getRes.json();
    assert.strictEqual(getData.success, true);
    assert.strictEqual(getData.progress.progressPercent, 32);
    assert.strictEqual(getData.progress.currentLocationCfi, testCfi);
    assert.strictEqual(getData.progress.currentChapterTitle, testChapter);
  });

  // 6. User Library API: Fetch, Shelf Update & Remove
  await t.test('GET /api/books/user/library should return authenticated user library items', async () => {
    const res = await fetch(`${baseUrl}/api/books/user/library`, {
      headers: { Cookie: readerCookie },
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.library));
    assert.ok(data.library.length > 0);
    const item = data.library.find((l) => String(l.book._id) === String(book._id));
    assert.ok(item, 'User library should contain the currently reading book');
    assert.strictEqual(item.progressPercent, 32);
    assert.strictEqual(item.status, 'currently_reading');
    assert.ok(item.book.title, 'Book details should be populated');
  });

  await t.test('PUT /api/books/:id/shelf should update shelf, favorite and saved states', async () => {
    const res = await fetch(`${baseUrl}/api/books/${book._id}/shelf`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: readerCookie,
      },
      body: JSON.stringify({
        status: 'want_to_read',
        isFavorite: true,
        isSaved: true,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.item.status, 'want_to_read');
    assert.strictEqual(data.item.isFavorite, true);
    assert.strictEqual(data.item.isSaved, true);
  });

  await t.test('DELETE /api/books/:id/library should remove book from user library', async () => {
    const res = await fetch(`${baseUrl}/api/books/${book._id}/library`, {
      method: 'DELETE',
      headers: { Cookie: readerCookie },
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);

    // Verify it is no longer in library
    const libRes = await fetch(`${baseUrl}/api/books/user/library`, {
      headers: { Cookie: readerCookie },
    });
    const libData = await libRes.json();
    const found = libData.library.find((l) => String(l.book._id) === String(book._id));
    assert.strictEqual(found, undefined, 'Book should be removed from user library');
  });

  await User.deleteOne({ email: testEmail });
  server.close();
  await disconnectDB();
});
