import test from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Book from '../src/models/Book.js';
import Chapter from '../src/models/Chapter.js';

dotenv.config();

test('Book Catalog & Discovery API (/api/books)', async (t) => {
  await connectDB();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  let publishedBook = null;
  let draftBook = null;
  let draftChapter = null;

  // Setup: Find an existing published book and create a temporary draft book for privacy testing
  const existingBook = await Book.findOne({ status: 'published' }).lean();
  assert.ok(existingBook, 'Expected at least one seeded published book');
  publishedBook = existingBook;

  draftBook = await Book.create({
    title: `Draft Manuscript ${Date.now()}`,
    authorName: 'Hidden Author',
    description: 'This is a private, unpublished draft.',
    genres: ['Unreleased Genre'],
    status: 'draft',
    sourceType: 'bookhive_original',
  });

  draftChapter = await Chapter.create({
    bookId: publishedBook._id,
    chapterNumber: 999,
    title: 'Secret Unpublished Chapter',
    content: '<p>Top secret unpublished chapter content</p>',
    status: 'draft',
  });

  // 1. GET /api/books
  await t.test('GET /api/books should return published books with pagination', async () => {
    const res = await fetch(`${baseUrl}/api/books`);
    assert.strictEqual(res.status, 200);

    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.books), 'Expected books array');
    assert.ok(data.books.length > 0, 'Expected at least one book');
    assert.strictEqual(typeof data.total, 'number');

    // Confirm draft books are never returned
    const draftFound = data.books.some((b) => b._id.toString() === draftBook._id.toString());
    assert.strictEqual(draftFound, false, 'Draft books must not be exposed');

    // Confirm all returned books have status 'published'
    data.books.forEach((b) => {
      assert.strictEqual(b.status, 'published');
    });
  });

  // 2. Search filter
  await t.test('GET /api/books?search=Jane should filter books by author or title', async () => {
    const res = await fetch(`${baseUrl}/api/books?search=Jane`);
    assert.strictEqual(res.status, 200);

    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.books.length >= 1, 'Should find at least 1 book for Jane');
    assert.ok(
      data.books.some(
        (b) => b.authorName.includes('Jane Austen') || b.title.toLowerCase().includes('jane')
      )
    );
  });

  // 3. Genre filter
  await t.test('GET /api/books?genre=Gothic Horror should filter books by genre', async () => {
    const res = await fetch(`${baseUrl}/api/books?genre=${encodeURIComponent('Gothic Horror')}`);
    assert.strictEqual(res.status, 200);

    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.books.length >= 1, 'Should find Gothic Horror books');
    data.books.forEach((b) => {
      assert.ok(
        b.genres.some((g) => g.toLowerCase() === 'gothic horror'),
        'All filtered books must contain requested genre'
      );
    });
  });

  // 4. Distinct genres
  await t.test('GET /api/books/genres should return distinct genres from published books', async () => {
    const res = await fetch(`${baseUrl}/api/books/genres`);
    assert.strictEqual(res.status, 200);

    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.genres), 'Expected genres array');
    assert.ok(data.genres.includes('Classic Literature'));

    // Verify unreleased draft genre is not included
    assert.strictEqual(
      data.genres.includes('Unreleased Genre'),
      false,
      'Genres from drafts should not be exposed'
    );
  });

  // 5. GET /api/books/:id for valid published book
  await t.test('GET /api/books/:id should return book metadata and published chapters', async () => {
    const res = await fetch(`${baseUrl}/api/books/${publishedBook._id}`);
    assert.strictEqual(res.status, 200);

    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.book._id.toString(), publishedBook._id.toString());
    assert.ok(Array.isArray(data.book.chapters), 'Expected chapters array');

    // Confirm chapters omit raw 'content' field to prevent heavy payload and draft leaks
    data.book.chapters.forEach((ch) => {
      assert.strictEqual(ch.content, undefined, 'Chapter content should be excluded from metadata endpoint');
      assert.notStrictEqual(ch.chapterNumber, 999, 'Draft chapters must not be included');
    });
  });

  // 6. GET /api/books/:id for draft book returns 404
  await t.test('GET /api/books/:id should return 404 when querying an unpublished draft book', async () => {
    const res = await fetch(`${baseUrl}/api/books/${draftBook._id}`);
    assert.strictEqual(res.status, 404);

    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  // 7. GET /api/books/:id for malformed ID returns 400
  await t.test('GET /api/books/:id should return 400 for invalid ObjectId format', async () => {
    const res = await fetch(`${baseUrl}/api/books/invalid-id-12345`);
    assert.strictEqual(res.status, 400);

    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  // Cleanup temporary test items
  if (draftBook) {
    await Book.deleteOne({ _id: draftBook._id });
  }
  if (draftChapter) {
    await Chapter.deleteOne({ _id: draftChapter._id });
  }

  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});
