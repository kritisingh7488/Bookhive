import test from 'node:test';
import assert from 'node:assert';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Book from '../src/models/Book.js';
import Chapter from '../src/models/Chapter.js';
import ReadingProgress from '../src/models/ReadingProgress.js';
import Review from '../src/models/Review.js';

dotenv.config();

test('Live MongoDB Atlas Data and Schema Verification', async (t) => {
  await connectDB();

  await t.test('should verify seeded users exist with correct roles', async () => {
    const admin = await User.findOne({ username: 'admin_bookhive' });
    assert.ok(admin, 'Admin user should exist');
    assert.strictEqual(admin.role, 'admin');

    const author = await User.findOne({ username: 'elena_vance' });
    assert.ok(author, 'Author user should exist');
    assert.strictEqual(author.role, 'author');

    const reader = await User.findOne({ username: 'clara_reader' });
    assert.ok(reader, 'Reader user should exist');
    assert.strictEqual(reader.role, 'reader');
  });

  await t.test('should verify seeded books exist with chapters and stats', async () => {
    const pandp = await Book.findOne({ title: 'Pride and Prejudice' });
    assert.ok(pandp, 'Pride and Prejudice should exist');
    assert.strictEqual(pandp.sourceType, 'public_domain');
    assert.strictEqual(pandp.stats.chapterCount, 2);
    assert.strictEqual(pandp.stats.averageRating, 5);

    const frankenstein = await Book.findOne({ title: 'Frankenstein' });
    assert.ok(frankenstein, 'Frankenstein should exist');
    assert.strictEqual(frankenstein.stats.chapterCount, 2);

    const demoBook = await Book.findOne({ title: 'Whispers of the Apiary' });
    assert.strictEqual(demoBook, null, 'Fictional demo book "Whispers of the Apiary" must be removed');
  });

  await t.test('should verify chapters have word counts and correct numbers', async () => {
    const pandp = await Book.findOne({ title: 'Pride and Prejudice' });
    const chapters = await Chapter.find({ bookId: pandp._id, status: 'published' }).sort({ chapterNumber: 1 });
    assert.strictEqual(chapters.length, 2);
    assert.strictEqual(chapters[0].chapterNumber, 1);
    assert.ok(chapters[0].wordCount > 100);
    assert.strictEqual(chapters[1].chapterNumber, 2);
    assert.ok(chapters[1].wordCount > 100);
  });

  await t.test('should verify reading progress and reviews are seeded', async () => {
    const reader = await User.findOne({ username: 'clara_reader' });
    const pandp = await Book.findOne({ title: 'Pride and Prejudice' });

    const progress = await ReadingProgress.findOne({ userId: reader._id, bookId: pandp._id });
    assert.ok(progress, 'Reading progress should exist');
    assert.strictEqual(progress.status, 'currently_reading');
    assert.strictEqual(progress.progressPercent, 50);

    const review = await Review.findOne({ userId: reader._id, bookId: pandp._id });
    assert.ok(review, 'Review should exist');
    assert.strictEqual(review.rating, 5);
    assert.strictEqual(review.containsSpoilers, false);
  });

  await disconnectDB();
});
