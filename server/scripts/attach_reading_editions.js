import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Book from '../src/models/Book.js';
import Chapter from '../src/models/Chapter.js';

dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  // 1. Find Elena's "The Son of Tarzan"
  const elenaTarzan = await Book.findOne({ title: 'The Son of Tarzan', authorId: { $ne: null } });
  if (elenaTarzan) {
    elenaTarzan.formats = [
      {
        formatType: 'epub',
        mimeType: 'application/epub+zip',
        localPath: 'storage/books/90/pg90.epub',
        fileSize: 310022,
        downloadedAt: new Date(),
      },
    ];
    await elenaTarzan.save();
    console.log('Attached EPUB format to Elena Tarzan book');
  }

  // 2. Find Elena's "From the Earth to the Moon"
  const elenaMoon = await Book.findOne({ title: 'From the Earth to the Moon', authorId: { $ne: null } });
  if (elenaMoon) {
    elenaMoon.formats = [
      {
        formatType: 'epub',
        mimeType: 'application/epub+zip',
        localPath: 'storage/books/83/pg83.epub',
        fileSize: 348398,
        downloadedAt: new Date(),
      },
    ];
    await elenaMoon.save();
    console.log('Attached EPUB format to Elena Moon book');
  }

  // 3. Find Elena's "A Journey to the Centre of the Earth" and add sample chapters
  const elenaJourney = await Book.findOne({ title: 'A Journey to the Centre of the Earth', authorId: { $ne: null } });
  if (elenaJourney) {
    const existingChapters = await Chapter.find({ bookId: elenaJourney._id });
    if (existingChapters.length === 0) {
      await Chapter.create([
        {
          bookId: elenaJourney._id,
          chapterNumber: 1,
          title: 'Chapter 1: The Mysterious Parchment',
          content: '<p>On the 24th of May, 1863, my uncle, Professor Lidenbrock, rushed into his little house, No. 19 Königstrasse, one of the oldest streets in the oldest portion of the city of Hamburg.</p>',
          status: 'published',
        },
        {
          bookId: elenaJourney._id,
          chapterNumber: 2,
          title: 'Chapter 2: The Runes Deciphered',
          content: '<p>The Professor laid down his spectacles, wiped his high forehead, and began pacing the room with rapid strides. "Descend into the crater of Sneffels Yokul," cried he with passion.</p>',
          status: 'published',
        },
      ]);
      console.log('Created chapters for A Journey to the Centre of the Earth');
    }
  }

  await mongoose.disconnect();
}

run().catch(console.error);
