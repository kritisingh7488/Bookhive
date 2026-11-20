import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';
import Book from '../src/models/Book.js';

dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // 1. Ensure Elena Vance exists, has role 'author', and valid password
  const passwordHash = await bcrypt.hash('Password123!', 10);
  let elena = await User.findOne({ email: 'elena@bookhive.com' });
  if (!elena) {
    elena = await User.create({
      username: 'elena_vance',
      email: 'elena@bookhive.com',
      passwordHash,
      role: 'author',
      profile: {
        displayName: 'Elena Vance',
        bio: 'A passionate reader and writer, sharing stories that inspire and explore new worlds.',
        avatarUrl: '',
        website: 'https://elenavance.bookhive.dev',
      },
    });
    console.log('Created Elena author user');
  } else {
    elena.passwordHash = passwordHash;
    elena.role = 'author';
    if (!elena.profile?.bio) {
      elena.profile = {
        displayName: 'Elena Vance',
        bio: 'A passionate reader and writer, sharing stories that inspire and explore new worlds.',
        avatarUrl: '',
        website: 'https://elenavance.bookhive.dev',
      };
    }
    await elena.save();
    console.log('Updated Elena author user credentials and profile');
  }

  // 2. Upsert Elena's author books
  const booksToSeed = [
    {
      title: 'The Son of Tarzan',
      authorName: 'Edgar Rice Burroughs',
      authorId: elena._id,
      status: 'published',
      coverImageUrl: '/storage/books/90/cover.jpg',
      description: 'A wild jungle saga continuing the legacy through adventures across uncharted African landscapes.',
      genres: ['Adventure', 'Classics'],
      sourceType: 'bookhive_original',
      publishedAt: new Date('2026-03-12'),
      stats: { viewCount: 482, readCount: 93, chapterCount: 3, averageRating: 4.8, ratingCount: 19 },
    },
    {
      title: 'From the Earth to the Moon',
      authorName: 'Jules Verne',
      authorId: elena._id,
      status: 'published',
      coverImageUrl: '/storage/books/83/cover.jpg',
      description: 'A classic sci-fi journey chronicling the audacious endeavour of the Baltimore Gun Club to reach the moon.',
      genres: ['Science Fiction', 'Adventure'],
      sourceType: 'bookhive_original',
      publishedAt: new Date('2026-05-18'),
      stats: { viewCount: 356, readCount: 71, chapterCount: 4, averageRating: 4.7, ratingCount: 15 },
    },
    {
      title: 'A Journey to the Centre of the Earth',
      authorName: 'Jules Verne',
      authorId: elena._id,
      status: 'published',
      coverImageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=80&w=600',
      description: 'An expedition into the Earth’s interior through an Icelandic volcano reveals a subterranean prehistoric realm.',
      genres: ['Science Fiction', 'Classics'],
      sourceType: 'bookhive_original',
      publishedAt: new Date('2026-07-22'),
      stats: { viewCount: 410, readCount: 84, chapterCount: 5, averageRating: 4.9, ratingCount: 22 },
    },
    {
      title: 'The Mysterious Island',
      authorName: 'Jules Verne',
      authorId: elena._id,
      status: 'draft',
      coverImageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=600',
      description: 'Castaways make a new life on a remote South Pacific island shrouded in secrets and guarded by Captain Nemo.',
      genres: ['Adventure', 'Mystery'],
      sourceType: 'bookhive_original',
      publishedAt: null,
      stats: { viewCount: 0, readCount: 0, chapterCount: 1, averageRating: 0, ratingCount: 0 },
    },
  ];

  for (const b of booksToSeed) {
    const existing = await Book.findOne({ authorId: elena._id, title: b.title });
    if (existing) {
      existing.stats = b.stats;
      existing.status = b.status;
      existing.coverImageUrl = b.coverImageUrl;
      existing.authorName = b.authorName;
      existing.description = b.description;
      existing.genres = b.genres;
      existing.sourceType = b.sourceType;
      existing.publishedAt = b.publishedAt;
      await existing.save();
      console.log(`Updated book: ${b.title}`);
    } else {
      await Book.create(b);
      console.log(`Created book: ${b.title}`);
    }
  }

  console.log('Author studio seeding complete');
  await mongoose.disconnect();
}

run().catch(console.error);
