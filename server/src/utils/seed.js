import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Book from '../models/Book.js';
import Chapter from '../models/Chapter.js';
import Review from '../models/Review.js';
import ReadingProgress from '../models/ReadingProgress.js';
import { seedUsers, seedBooks } from './seedData.js';

dotenv.config();

/**
 * Safe, Non-Destructive, Repeatable Database Seeder
 * Upserts seed documents without dropping or clearing existing collections.
 */
export const runSeed = async () => {
  console.log('🌱 Starting safe BookHive database seed...');

  try {
    await connectDB();

    // Remove fictional demo book if present
    await Book.deleteOne({ title: 'Whispers of the Apiary' });

    // 1. Seed Users (Safe upsert by email with valid bcrypt password hash)
    const defaultPasswordHash = await bcrypt.hash('Password123!', 10);
    const userMap = {};
    for (const userData of seedUsers) {
      const toUpsert = {
        ...userData,
        passwordHash: defaultPasswordHash,
      };
      const user = await User.findOneAndUpdate(
        { email: userData.email },
        { $set: toUpsert },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      userMap[user.username] = user;
      console.log(`  ✓ User processed: ${user.username} (${user.role})`);
    }

    // 2. Seed Books & Chapters (Safe upsert by title & author)
    for (const bookData of seedBooks) {
      const { chapters, key, authorUsername, ...bookFields } = bookData;

      // Link author if this is an original BookHive work
      if (authorUsername && userMap[authorUsername]) {
        bookFields.authorId = userMap[authorUsername]._id;
      }

      const book = await Book.findOneAndUpdate(
        { title: bookFields.title, authorName: bookFields.authorName },
        { $set: bookFields },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(`  ✓ Book processed: "${book.title}" by ${book.authorName} [${book.sourceType}]`);

      // Seed Chapters for this book (Safe upsert by bookId + chapterNumber)
      if (Array.isArray(chapters)) {
        for (const chapData of chapters) {
          const plainText = (chapData.content || '').replace(/<[^>]*>/g, ' ').trim();
          const words = plainText.split(/\s+/).filter(Boolean);
          const wordCount = words.length;

          const chapter = await Chapter.findOneAndUpdate(
            { bookId: book._id, chapterNumber: chapData.chapterNumber },
            {
              $set: {
                title: chapData.title,
                content: chapData.content,
                wordCount,
                status: 'published',
                publishedAt: book.publishedAt || new Date(),
              },
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          console.log(`    ↳ Chapter ${chapter.chapterNumber}: "${chapter.title}" (${wordCount} words)`);
        }

        // Update book chapterCount
        const totalChapters = await Chapter.countDocuments({ bookId: book._id });
        await Book.findByIdAndUpdate(book._id, { 'stats.chapterCount': totalChapters });
      }

      // 3. Seed sample reviews and reading progress for Pride and Prejudice
      if (key === 'pride_and_prejudice' && userMap['clara_reader']) {
        // Safe review upsert
        await Review.findOneAndUpdate(
          { bookId: book._id, userId: userMap['clara_reader']._id },
          {
            $set: {
              rating: 5,
              title: 'An Absolute Masterpiece of Wit and Romance',
              content:
                'Elizabeth Bennet is one of the most delightfully written protagonists in literary history. The sparring between Elizabeth and Darcy is as sharp and thrilling today as it was over two centuries ago.',
              containsSpoilers: false,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        await Review.calculateAverageRating(book._id);

        // Safe reading progress upsert
        const firstChapter = await Chapter.findOne({ bookId: book._id, chapterNumber: 1 });
        await ReadingProgress.findOneAndUpdate(
          { userId: userMap['clara_reader']._id, bookId: book._id },
          {
            $set: {
              currentChapterId: firstChapter?._id || null,
              currentChapterNumber: 1,
              status: 'currently_reading',
              progressPercent: 50,
              lastReadAt: new Date(),
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        console.log(`    ↳ Sample review & reading progress seeded for clara_reader`);
      }
    }

    console.log('✅ BookHive seed completed successfully without modifying unrelated collections.');
  } catch (error) {
    console.error('❌ Error executing database seed:', error.message);
    throw error;
  } finally {
    await disconnectDB();
  }
};

// Direct script execution support
if (process.argv[1]?.endsWith('seed.js')) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
