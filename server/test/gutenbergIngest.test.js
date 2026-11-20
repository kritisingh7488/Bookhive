import test from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Book from '../src/models/Book.js';
import {
  cleanAuthorName,
  extractGenres,
  parseCsvStream,
  ensureCatalogDownloaded,
} from '../src/utils/gutenbergIngest.js';

dotenv.config();

test('Project Gutenberg Ingestion & Metadata Engine', async (t) => {
  // 1. Author Name Normalization
  await t.test('cleanAuthorName transforms library catalogue names to standard reading order', () => {
    assert.strictEqual(cleanAuthorName('Austen, Jane, 1775-1817'), 'Jane Austen');
    assert.strictEqual(cleanAuthorName('Carroll, Lewis, 1832-1898'), 'Lewis Carroll');
    assert.strictEqual(cleanAuthorName('Shelley, Mary Wollstonecraft, 1797-1851'), 'Mary Wollstonecraft Shelley');
    assert.strictEqual(cleanAuthorName('Melville, Herman, 1819-1891'), 'Herman Melville');
    assert.strictEqual(cleanAuthorName('Barrie, J. M. (James Matthew), 1860-1937'), 'J. M. (James Matthew) Barrie');
    assert.strictEqual(cleanAuthorName('Twain, Mark, 1835-1910; Smith, John'), 'Mark Twain');
    assert.strictEqual(cleanAuthorName('Doyle, Arthur Conan, 1859-1930 [Author]'), 'Arthur Conan Doyle');
    assert.strictEqual(cleanAuthorName(''), 'Unknown Author');
    assert.strictEqual(cleanAuthorName(null), 'Unknown Author');
  });

  // 2. Genre Extraction from Gutenberg Taxonomies
  await t.test('extractGenres categorizes books by LC Subjects and Bookshelves', () => {
    const gothicGenres = extractGenres('Gothic fiction; Horror tales', 'Precursors of Science Fiction');
    assert.ok(gothicGenres.includes('Gothic Fiction'));
    assert.ok(gothicGenres.includes('Classic Literature'));

    const scifiGenres = extractGenres('Time travel -- Fiction; Science fiction', 'Science Fiction');
    assert.ok(scifiGenres.includes('Science Fiction'));
    assert.ok(scifiGenres.includes('Classic Literature'));

    const mysteryGenres = extractGenres('Detective and mystery stories; Holmes, Sherlock', 'Crime');
    assert.ok(mysteryGenres.includes('Mystery'));

    const childrenGenres = extractGenres('Alice (Fictitious character); Fantasy fiction', "Children's Literature");
    assert.ok(childrenGenres.includes("Children's Literature"));
    assert.ok(childrenGenres.includes('Fantasy'));
  });

  // 3. Official Catalog Stream Parser
  await t.test('parseCsvStream correctly streams and parses official Gutenberg catalog CSV', async () => {
    const catalogPath = await ensureCatalogDownloaded();
    assert.ok(fs.existsSync(catalogPath), 'Catalog file must exist locally');
    assert.ok(fs.statSync(catalogPath).size > 1000000, 'Catalog should be substantive (>1 MB)');

    let count = 0;
    for await (const row of parseCsvStream(catalogPath)) {
      count++;
      assert.ok(row['Text#'], 'Row must contain Text#');
      assert.ok(row['Type'], 'Row must contain Type');
      assert.ok('Title' in row, 'Row must contain Title column');
      assert.ok('Authors' in row, 'Row must contain Authors column');
      assert.ok('Language' in row, 'Row must contain Language column');
      if (count >= 10) break; // Verify first 10 rows
    }
    assert.strictEqual(count, 10, 'Should read 10 streaming rows without error');
  });

  // 4. Live DB Ingestion & Provenance Verification
  await t.test('ingested Gutenberg books adhere to schema, provenance, and zero-metric standards', async () => {
    await connectDB();

    const gutenbergBook = await Book.findOne({ gutenbergId: 11 });
    assert.ok(gutenbergBook, 'Gutenberg #11 (Alice in Wonderland) should exist in DB');
    assert.strictEqual(gutenbergBook.sourceType, 'public_domain');
    assert.strictEqual(gutenbergBook.authorName, 'Lewis Carroll');
    assert.strictEqual(gutenbergBook.rights, 'Public domain in the USA.');
    assert.strictEqual(gutenbergBook.license, 'Project Gutenberg License (Public Domain in the USA)');
    assert.strictEqual(gutenbergBook.status, 'published');
    assert.strictEqual(gutenbergBook.externalId, 'gutenberg:11');
    assert.strictEqual(gutenbergBook.sourceUrl, 'https://www.gutenberg.org/ebooks/11');

    // Zero-metric honesty check
    assert.strictEqual(gutenbergBook.stats.averageRating, 0, 'No invented rating for Gutenberg book');
    assert.strictEqual(gutenbergBook.stats.ratingCount, 0, 'No synthetic rating count');

    // Formats check
    assert.ok(Array.isArray(gutenbergBook.formats), 'Formats should be an array');
    const epubFormat = gutenbergBook.formats.find((f) => f.formatType === 'epub');
    assert.ok(epubFormat, 'EPUB format entry should exist');
    assert.strictEqual(epubFormat.mimeType, 'application/epub+zip');
    assert.ok(epubFormat.fileSize > 0, 'EPUB file size must be > 0');

    const coverFormat = gutenbergBook.formats.find((f) => f.formatType === 'cover_image');
    assert.ok(coverFormat, 'Cover image format entry should exist');
    assert.strictEqual(coverFormat.mimeType, 'image/jpeg');
    assert.ok(coverFormat.fileSize > 0, 'Cover image file size must be > 0');

    // 5. Local Storage Existence Check
    const localEpubPath = path.resolve(epubFormat.localPath);
    assert.ok(fs.existsSync(localEpubPath), `Physical EPUB must exist on disk at ${localEpubPath}`);
    assert.strictEqual(fs.statSync(localEpubPath).size, epubFormat.fileSize);

    const localCoverPath = path.resolve(coverFormat.localPath);
    assert.ok(fs.existsSync(localCoverPath), `Physical cover image must exist on disk at ${localCoverPath}`);
    assert.strictEqual(fs.statSync(localCoverPath).size, coverFormat.fileSize);

    await disconnectDB();
  });
});
