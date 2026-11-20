import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import Book from '../models/Book.js';
import Chapter from '../models/Chapter.js';
import Review from '../models/Review.js';
import ReadingProgress from '../models/ReadingProgress.js';

dotenv.config();

/**
 * Safe, Explicit Demo Cleanup Migration
 * Selectively removes the fictional/demo book "Whispers of the Apiary" and its dependent records.
 * NEVER drops collections and NEVER deletes real user accounts or unrelated records.
 */
export const cleanupDemoData = async () => {
  console.log('🧹 Starting safe cleanup of fictional/demo books...');

  const demoBook = await Book.findOne({
    title: 'Whispers of the Apiary',
    sourceType: 'bookhive_original',
  });

  if (!demoBook) {
    console.log('  ℹ No fictional demo book "Whispers of the Apiary" found to clean up.');
    return { cleaned: false, reason: 'not_found' };
  }

  console.log(`  Found demo book: "${demoBook.title}" (ID: ${demoBook._id})`);

  // 1. Remove associated fictional chapters
  const chaptersDeleted = await Chapter.deleteMany({ bookId: demoBook._id });
  console.log(`  ✓ Removed ${chaptersDeleted.deletedCount} associated demo chapters`);

  // 2. Remove associated demo reviews
  const reviewsDeleted = await Review.deleteMany({ bookId: demoBook._id });
  console.log(`  ✓ Removed ${reviewsDeleted.deletedCount} associated demo reviews`);

  // 3. Remove associated demo reading progress
  const progressDeleted = await ReadingProgress.deleteMany({ bookId: demoBook._id });
  console.log(`  ✓ Removed ${progressDeleted.deletedCount} associated demo progress records`);

  // 4. Remove the demo book document
  await Book.deleteOne({ _id: demoBook._id });
  console.log(`  ✓ Removed fictional demo book document "${demoBook.title}"`);

  return {
    cleaned: true,
    bookId: demoBook._id,
    chaptersDeleted: chaptersDeleted.deletedCount,
    reviewsDeleted: reviewsDeleted.deletedCount,
    progressDeleted: progressDeleted.deletedCount,
  };
};

// Direct script execution support
if (process.argv[1]?.endsWith('cleanupDemoData.js')) {
  (async () => {
    try {
      await connectDB();
      const result = await cleanupDemoData();
      console.log('✨ Cleanup complete:', result);
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('❌ Cleanup failed:', err);
      process.exit(1);
    }
  })();
}
