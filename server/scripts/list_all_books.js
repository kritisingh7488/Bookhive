import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Book from '../src/models/Book.js';

dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const books = await Book.find({}).select('title authorName coverImageUrl status formats stats').lean();
  console.log('Total books in DB:', books.length);
  for (const b of books) {
    console.log(`- [${b.status}] "${b.title}" by ${b.authorName} (cover: ${b.coverImageUrl?.slice(0, 50)}...)`);
  }
  await mongoose.disconnect();
}

run().catch(console.error);
