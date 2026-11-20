import test from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Book from '../src/models/Book.js';
import Chapter from '../src/models/Chapter.js';
import ReadingProgress from '../src/models/ReadingProgress.js';
import Review from '../src/models/Review.js';

test('User Model Validation', async (t) => {
  await t.test('should fail validation when required fields are missing', () => {
    const user = new User({});
    const error = user.validateSync();
    assert.ok(error);
    assert.ok(error.errors['username'], 'username should be required');
    assert.ok(error.errors['email'], 'email should be required');
    assert.ok(error.errors['passwordHash'], 'passwordHash should be required');
  });

  await t.test('should reject invalid email format', () => {
    const user = new User({
      username: 'valid_user',
      email: 'not-an-email',
      passwordHash: 'hash123',
    });
    const error = user.validateSync();
    assert.ok(error.errors['email']);
  });

  await t.test('should reject invalid roles outside enum', () => {
    const user = new User({
      username: 'valid_user',
      email: 'test@bookhive.com',
      passwordHash: 'hash123',
      role: 'superadmin', // Invalid role
    });
    const error = user.validateSync();
    assert.ok(error.errors['role']);
  });

  await t.test('should accept valid reader and author roles with defaults', () => {
    const reader = new User({
      username: 'book_lover',
      email: 'reader@bookhive.com',
      passwordHash: 'hash123',
    });
    assert.strictEqual(reader.role, 'reader');
    assert.strictEqual(reader.validateSync(), undefined);

    const author = new User({
      username: 'jane_author',
      email: 'author@bookhive.com',
      passwordHash: 'hash123',
      role: 'author',
    });
    assert.strictEqual(author.role, 'author');
    assert.strictEqual(author.validateSync(), undefined);
  });
});

test('Book Model Validation', async (t) => {
  await t.test('should fail validation when required fields are missing', () => {
    const book = new Book({});
    const error = book.validateSync();
    assert.ok(error);
    assert.ok(error.errors['title']);
    assert.ok(error.errors['authorName']);
    assert.ok(error.errors['description']);
    assert.ok(error.errors['genres']);
  });

  await t.test('should default sourceType to bookhive_original and status to draft', () => {
    const book = new Book({
      title: 'The Great Story',
      authorName: 'John Writer',
      description: 'A fascinating story about books.',
      genres: ['Literary Fiction'],
    });
    assert.strictEqual(book.sourceType, 'bookhive_original');
    assert.strictEqual(book.status, 'draft');
    assert.strictEqual(book.validateSync(), undefined);
  });

  await t.test('should reject invalid sourceTypes and statuses', () => {
    const book = new Book({
      title: 'Invalid Book',
      authorName: 'Tester',
      description: 'Description',
      genres: ['Fantasy'],
      sourceType: 'unauthorized_source',
      status: 'pending_review',
    });
    const error = book.validateSync();
    assert.ok(error.errors['sourceType']);
    assert.ok(error.errors['status']);
  });
});

test('Chapter Model Validation', async (t) => {
  const dummyBookId = new mongoose.Types.ObjectId();

  await t.test('should fail validation when required fields are missing', () => {
    const chapter = new Chapter({});
    const error = chapter.validateSync();
    assert.ok(error.errors['bookId']);
    assert.ok(error.errors['chapterNumber']);
    assert.ok(error.errors['title']);
    assert.ok(error.errors['content']);
  });

  await t.test('should calculate wordCount correctly from content on validate', async () => {
    const chapter = new Chapter({
      bookId: dummyBookId,
      chapterNumber: 1,
      title: 'The Opening Move',
      content: '<p>The ancient library was silent, save for the ticking of a brass clock.</p>',
    });
    await chapter.validate();
    assert.strictEqual(chapter.wordCount, 13);
  });
});

test('ReadingProgress Model Validation', async (t) => {
  const dummyUserId = new mongoose.Types.ObjectId();
  const dummyBookId = new mongoose.Types.ObjectId();

  await t.test('should fail validation when userId or bookId is missing', () => {
    const progress = new ReadingProgress({});
    const error = progress.validateSync();
    assert.ok(error.errors['userId']);
    assert.ok(error.errors['bookId']);
  });

  await t.test('should enforce progressPercent bounds (0 to 100)', () => {
    const invalidProgress = new ReadingProgress({
      userId: dummyUserId,
      bookId: dummyBookId,
      progressPercent: 120, // Exceeds 100
    });
    const error = invalidProgress.validateSync();
    assert.ok(error.errors['progressPercent']);

    const validProgress = new ReadingProgress({
      userId: dummyUserId,
      bookId: dummyBookId,
      status: 'currently_reading',
      progressPercent: 45,
    });
    assert.strictEqual(validProgress.validateSync(), undefined);
  });
});

test('Review Model Validation', async (t) => {
  const dummyUserId = new mongoose.Types.ObjectId();
  const dummyBookId = new mongoose.Types.ObjectId();

  await t.test('should reject rating below 1 or above 5', () => {
    const reviewLow = new Review({
      userId: dummyUserId,
      bookId: dummyBookId,
      rating: 0,
      content: 'This book was completely unreadable and broken.',
    });
    const errorLow = reviewLow.validateSync();
    assert.ok(errorLow.errors['rating']);

    const reviewHigh = new Review({
      userId: dummyUserId,
      bookId: dummyBookId,
      rating: 6,
      content: 'The most extraordinary literary masterpiece.',
    });
    const errorHigh = reviewHigh.validateSync();
    assert.ok(errorHigh.errors['rating']);
  });

  await t.test('should reject review content shorter than 10 characters', () => {
    const reviewShort = new Review({
      userId: dummyUserId,
      bookId: dummyBookId,
      rating: 4,
      content: 'Bad.', // Too short
    });
    const error = reviewShort.validateSync();
    assert.ok(error.errors['content']);
  });

  await t.test('should accept valid review with default spoiler setting false', () => {
    const validReview = new Review({
      userId: dummyUserId,
      bookId: dummyBookId,
      rating: 5,
      title: 'A Magnificent Classic',
      content: 'The prose in this book is wonderfully evocative and the characters are vivid.',
    });
    assert.strictEqual(validReview.containsSpoilers, false);
    assert.strictEqual(validReview.validateSync(), undefined);
  });
});
