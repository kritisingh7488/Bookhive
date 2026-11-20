import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Book from '../src/models/Book.js';

dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const authors = await User.find({ role: 'author' }).lean();
  console.log('Authors found:', authors.map(a => ({ _id: a._id, username: a.username, email: a.email, role: a.role, profile: a.profile })));

  const authorBooks = await Book.find({ authorId: { $ne: null } }).lean();
  console.log('Author books found:', authorBooks.map(b => ({ _id: b._id, title: b.title, status: b.status, authorId: b.authorId, authorName: b.authorName, stats: b.stats })));

  const allBooks = await Book.find({}).limit(5).select('title authorName authorId status stats').lean();
  console.log('Sample books in DB:', allBooks);

  await mongoose.disconnect();
}

run().catch(console.error);
