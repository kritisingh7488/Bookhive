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
  const gutenbergTarzan = await Book.findOne({ gutenbergId: 90 }).lean();
  console.log('Gutenberg Tarzan book:', {
    _id: gutenbergTarzan?._id,
    title: gutenbergTarzan?.title,
    formats: gutenbergTarzan?.formats,
  });

  const elenaTarzan = await Book.findOne({ title: 'The Son of Tarzan', authorId: { $ne: null } }).lean();
  console.log('Elena Tarzan book:', {
    _id: elenaTarzan?._id,
    title: elenaTarzan?.title,
    formats: elenaTarzan?.formats,
  });

  await mongoose.disconnect();
}

run().catch(console.error);
