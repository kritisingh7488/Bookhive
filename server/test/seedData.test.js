import test from 'node:test';
import assert from 'node:assert';
import { seedUsers, seedBooks } from '../src/utils/seedData.js';
import User from '../src/models/User.js';
import Book from '../src/models/Book.js';
import Chapter from '../src/models/Chapter.js';

test('Seed Data Integrity and Compliance', async (t) => {
  await t.test('all seed users should pass Mongoose model validation', () => {
    assert.ok(seedUsers.length >= 3, 'Should define at least admin, author, and reader');
    const roles = seedUsers.map((u) => u.role);
    assert.ok(roles.includes('admin'), 'Should contain an admin user');
    assert.ok(roles.includes('author'), 'Should contain an author user');
    assert.ok(roles.includes('reader'), 'Should contain a reader user');

    for (const userData of seedUsers) {
      const user = new User(userData);
      const validationError = user.validateSync();
      assert.strictEqual(validationError, undefined, `User ${userData.username} should be valid`);
    }
  });

  await t.test('all seed books should have valid metadata and public domain / original licensing', async () => {
    assert.ok(seedBooks.length >= 3, 'Should define at least 3 seed books');

    for (const bookData of seedBooks) {
      const { chapters, key, authorUsername, ...bookFields } = bookData;
      const book = new Book(bookFields);
      const validationError = book.validateSync();
      assert.strictEqual(validationError, undefined, `Book "${book.title}" should pass validation`);

      assert.ok(
        ['public_domain', 'bookhive_original'].includes(book.sourceType),
        `Book "${book.title}" must have verified source type`
      );
      assert.ok(book.license && book.license.length > 0, `Book "${book.title}" must state its license`);

      // Verify each chapter
      assert.ok(Array.isArray(chapters) && chapters.length > 0, `Book "${book.title}" must contain chapters`);
      for (const chap of chapters) {
        const chapter = new Chapter({
          bookId: book._id,
          chapterNumber: chap.chapterNumber,
          title: chap.title,
          content: chap.content,
        });
        await chapter.validate();
        assert.ok(chapter.wordCount > 50, `Chapter "${chap.title}" should contain substantive text`);
      }
    }
  });
});
