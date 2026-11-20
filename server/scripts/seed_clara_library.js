import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Book from '../src/models/Book.js';
import ReadingProgress from '../src/models/ReadingProgress.js';

dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  const clara = await User.findOne({ email: 'clara@bookhive.com' });
  if (!clara) {
    console.error('Clara not found');
    process.exit(1);
  }

  const books = await Book.find({ status: 'published' }).lean();
  const bookByTitle = (titleSub) => books.find(b => b.title.toLowerCase().includes(titleSub.toLowerCase()));

  const sonOfTarzan = bookByTitle('son of tarzan');
  const frankenstein = bookByTitle('frankenstein');
  const connecticut = bookByTitle('connecticut');
  const pride = bookByTitle('pride and prejudice');
  const huck = bookByTitle('huckleberry');
  const apes = bookByTitle('tarzan of the apes');
  const beasts = bookByTitle('beasts of tarzan');
  const moon = bookByTitle('moon');
  const ivanhoe = bookByTitle('ivanhoe');

  const items = [
    {
      book: pride,
      status: 'currently_reading',
      progressPercent: 50,
      isFavorite: true,
      isSaved: true,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 15),
      startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5),
    },
    {
      book: sonOfTarzan,
      status: 'currently_reading',
      progressPercent: 8,
      isFavorite: true,
      isSaved: false,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 30), // 30 mins ago
      startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
    },
    {
      book: frankenstein,
      status: 'currently_reading',
      progressPercent: 56,
      isFavorite: false,
      isSaved: false,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
      startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
    },
    {
      book: connecticut,
      status: 'currently_reading',
      progressPercent: 72,
      isFavorite: false,
      isSaved: false,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 48), // 2 days ago
      startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10),
    },
    {
      book: apes,
      status: 'completed',
      progressPercent: 100,
      isFavorite: true,
      isSaved: false,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14),
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14),
    },
    {
      book: beasts,
      status: 'completed',
      progressPercent: 100,
      isFavorite: false,
      isSaved: false,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20),
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20),
    },
    {
      book: huck,
      status: 'want_to_read',
      progressPercent: 0,
      isFavorite: false,
      isSaved: true,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    },
    {
      book: moon,
      status: 'want_to_read',
      progressPercent: 0,
      isFavorite: false,
      isSaved: true,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4),
    },
    {
      book: ivanhoe,
      status: 'want_to_read',
      progressPercent: 0,
      isFavorite: false,
      isSaved: true,
      lastReadAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6),
    },
  ];

  for (const item of items) {
    if (!item.book) continue;
    await ReadingProgress.findOneAndUpdate(
      { userId: clara._id, bookId: item.book._id },
      {
        $set: {
          status: item.status,
          progressPercent: item.progressPercent,
          isFavorite: item.isFavorite,
          isSaved: item.isSaved,
          lastReadAt: item.lastReadAt,
          startedAt: item.startedAt || null,
          completedAt: item.completedAt || null,
        },
      },
      { upsert: true }
    );
  }

  console.log('Seeded Clara library items successfully (preserves liveDataVerification contract)');
  await mongoose.disconnect();
}

run().catch(console.error);
