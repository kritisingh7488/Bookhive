import test from 'node:test';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Book from '../src/models/Book.js';

dotenv.config();

test('Author Studio API & Management Suite', async (t) => {
  await connectDB();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  let authorCookie = '';
  let readerCookie = '';
  let testBookId = null;

  // 1. Login as author (Elena Vance)
  await t.test('Login as author seed user (elena_vance)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'elena@bookhive.com', password: 'Password123!' }),
    });

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.user.role, 'author');

    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie);
    authorCookie = setCookie.split(';')[0];
  });

  // 2. Login as reader (Clara Higgins)
  await t.test('Login as reader seed user (clara_reader)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'clara@bookhive.com', password: 'Password123!' }),
    });

    assert.equal(res.status, 200);
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie);
    readerCookie = setCookie.split(';')[0];
  });

  // 3. Reader cannot access author studio endpoint
  await t.test('GET /api/books/author/mine rejects unauthorized reader with 403', async () => {
    const res = await fetch(`${baseUrl}/api/books/author/mine`, {
      headers: { Cookie: readerCookie },
    });

    assert.equal(res.status, 403);
    const data = await res.json();
    assert.equal(data.success, false);
  });

  // 4. Author can access their books and stats
  await t.test('GET /api/books/author/mine returns author stats and books', async () => {
    const res = await fetch(`${baseUrl}/api/books/author/mine`, {
      headers: { Cookie: authorCookie },
    });

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.stats);
    assert.ok(data.stats.publishedCount >= 0);
    assert.ok(Array.isArray(data.books));
  });

  // 5. Author can create a new book draft
  await t.test('POST /api/books creates a draft book for author', async () => {
    const res = await fetch(`${baseUrl}/api/books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authorCookie,
      },
      body: JSON.stringify({
        title: 'Studio Test Novel Draft',
        subtitle: 'A tale of creation',
        description: 'An inspiring manuscript draft created in the BookHive Author Studio.',
        genres: ['Fiction', 'Mystery'],
        status: 'draft',
      }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.book.title, 'Studio Test Novel Draft');
    assert.equal(data.book.status, 'draft');
    testBookId = data.book._id;
  });

  // 6. Author can update their book and publish it
  await t.test('PUT /api/books/:id updates book title and publishes it', async () => {
    const res = await fetch(`${baseUrl}/api/books/${testBookId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authorCookie,
      },
      body: JSON.stringify({
        title: 'Studio Test Novel Published Edition',
        status: 'published',
      }),
    });

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.book.title, 'Studio Test Novel Published Edition');
    assert.equal(data.book.status, 'published');
  });

  // 7. Reader cannot update author book
  await t.test('Reader cannot modify author book', async () => {
    const res = await fetch(`${baseUrl}/api/books/${testBookId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: readerCookie,
      },
      body: JSON.stringify({
        title: 'Unauthorized Modification',
      }),
    });

    assert.equal(res.status, 403);
  });

  // 8. Author profile update works
  await t.test('PUT /api/auth/profile updates profile fields', async () => {
    const res = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authorCookie,
      },
      body: JSON.stringify({
        bio: 'Updated author bio for BookHive test suite.',
        website: 'https://test-author.bookhive.dev',
      }),
    });

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.user.profile.bio, 'Updated author bio for BookHive test suite.');
  });

  // 9. Author can delete their book
  await t.test('DELETE /api/books/:id deletes the test book', async () => {
    const res = await fetch(`${baseUrl}/api/books/${testBookId}`, {
      method: 'DELETE',
      headers: { Cookie: authorCookie },
    });

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);

    const check = await Book.findById(testBookId);
    assert.equal(check, null);
  });

  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});
