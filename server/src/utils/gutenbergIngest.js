import fs from 'fs';
import path from 'path';
import https from 'https';
import zlib from 'zlib';
import dotenv from 'dotenv';
import Book from '../models/Book.js';
import { connectDB, disconnectDB } from '../config/db.js';

dotenv.config();

const USER_AGENT = 'BookHive/1.0 (Public Domain Library Ingestion; mailto:contact@bookhive.dev)';
const CATALOG_URL = 'https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz';
const CATALOG_DIR = path.resolve('data/gutenberg');
const CATALOG_PATH = path.join(CATALOG_DIR, 'pg_catalog.csv');
const STORAGE_DIR = path.resolve('storage/books');

/**
 * Utility to pause execution for rate limiting (respecting Gutenberg robot policy)
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Download a remote file to a local destination stream
 */
function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      headers: { 'User-Agent': USER_AGENT },
    };

    https.get(options, (res) => {
      // Handle redirects (e.g. 301, 302, 303, 307)
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          redirectUrl = new URL(redirectUrl, url).href;
        }
        res.resume(); // consume response data to free memory
        return resolve(downloadFile(redirectUrl, destPath));
      }

      if (res.statusCode !== 200) {
        res.resume();
        return resolve({ success: false, statusCode: res.statusCode });
      }

      const dir = path.dirname(destPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const fileStream = fs.createWriteStream(destPath);
      let bytes = 0;

      res.on('data', (chunk) => {
        bytes += chunk.length;
      });

      res.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close();
        resolve({ success: true, statusCode: 200, bytes });
      });

      fileStream.on('error', (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
    }).on('error', reject);
  });
}

/**
 * Check if a remote URL exists via HEAD request
 */
function checkUrlStatus(url) {
  return new Promise((resolve) => {
    const parsedUrl = new URL(url);
    const req = https.request(
      {
        method: 'HEAD',
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname + parsedUrl.search,
        headers: { 'User-Agent': USER_AGENT },
      },
      (res) => {
        resolve({ statusCode: res.statusCode, location: res.headers.location });
      }
    );
    req.on('error', () => resolve({ statusCode: 0 }));
    req.end();
  });
}

/**
 * Ensure the Gutenberg machine-readable catalog is downloaded and decompressed
 */
export async function ensureCatalogDownloaded() {
  if (fs.existsSync(CATALOG_PATH)) {
    const stats = fs.statSync(CATALOG_PATH);
    if (stats.size > 1000000) {
      console.log(`📦 Using cached Gutenberg catalog (${(stats.size / 1024 / 1024).toFixed(1)} MB)`);
      return CATALOG_PATH;
    }
  }

  if (!fs.existsSync(CATALOG_DIR)) {
    fs.mkdirSync(CATALOG_DIR, { recursive: true });
  }

  console.log('⬇️ Downloading Project Gutenberg official catalog feed (pg_catalog.csv.gz)...');
  const tempDest = CATALOG_PATH + '.tmp';
  const writeStream = fs.createWriteStream(tempDest);

  await new Promise((resolve, reject) => {
    https.get(CATALOG_URL, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to download catalog: HTTP ${res.statusCode}`));
      }
      res.pipe(zlib.createGunzip()).pipe(writeStream);
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    }).on('error', reject);
  });

  fs.renameSync(tempDest, CATALOG_PATH);
  console.log(`✓ Catalog downloaded and extracted: ${CATALOG_PATH}`);
  return CATALOG_PATH;
}

/**
 * Robust RFC 4180 streaming CSV row reader
 */
export async function* parseCsvStream(filePath) {
  const stream = fs.createReadStream(filePath, { encoding: 'utf8', highWaterMark: 64 * 1024 });

  let row = [];
  let currentField = '';
  let inQuotes = false;
  let headers = null;

  for await (const chunk of stream) {
    for (let i = 0; i < chunk.length; i++) {
      const char = chunk[i];
      const nextChar = chunk[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          currentField += '"';
          i++; // Skip escaped quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        row.push(currentField);
        currentField = '';
      } else if ((char === '\r' || char === '\n') && !inQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++; // Skip \r\n
        }
        row.push(currentField);
        currentField = '';

        if (row.length > 1 || (row.length === 1 && row[0].trim())) {
          if (!headers) {
            headers = row.map((h) => h.trim());
          } else {
            const obj = {};
            for (let h = 0; h < headers.length; h++) {
              obj[headers[h]] = (row[h] || '').trim();
            }
            yield obj;
          }
        }
        row = [];
      } else {
        currentField += char;
      }
    }
  }

  if (row.length > 0 || currentField) {
    row.push(currentField);
    if (headers && row.length === headers.length) {
      const obj = {};
      for (let h = 0; h < headers.length; h++) {
        obj[headers[h]] = (row[h] || '').trim();
      }
      yield obj;
    }
  }
}

/**
 * Clean Gutenberg author names: "Austen, Jane, 1775-1817" -> "Jane Austen"
 */
export function cleanAuthorName(rawAuthor) {
  if (!rawAuthor) return 'Unknown Author';

  // Take primary author if multiple (separated by semicolon)
  const primary = rawAuthor.split(';')[0].trim();

  // Remove editor/illustrator tags e.g. "[Illustrator]"
  const withoutRoles = primary.replace(/\[.*?\]/g, '').trim();

  // Split comma parts: "Lastname, Firstname Middlename, 1775-1817"
  const parts = withoutRoles.split(',').map((p) => p.trim());

  if (parts.length === 1) return parts[0];

  const lastName = parts[0];
  let firstName = parts[1] || '';

  // Remove dates or parentheses if in first name
  firstName = firstName.replace(/\b\d{3,4}\b(-\d{3,4})?/g, '').trim();

  return `${firstName} ${lastName}`.trim() || lastName;
}

/**
 * Extract clean literary genres from Gutenberg Subjects and Bookshelves
 */
export function extractGenres(subjects = '', bookshelves = '') {
  const combined = `${subjects}; ${bookshelves}`.toLowerCase();
  const genres = new Set();

  if (combined.includes('gothic') || combined.includes('horror') || combined.includes('ghost')) {
    genres.add('Gothic Fiction');
  }
  if (combined.includes('science fiction') || combined.includes('time travel') || combined.includes('dystop')) {
    genres.add('Science Fiction');
  }
  if (combined.includes('love stories') || combined.includes('romance') || combined.includes('courtship')) {
    genres.add('Romance');
  }
  if (combined.includes('detective') || combined.includes('mystery') || combined.includes('crime')) {
    genres.add('Mystery');
  }
  if (combined.includes('adventure') || combined.includes('sea stories') || combined.includes('voyages')) {
    genres.add('Adventure');
  }
  if (combined.includes('fantasy') || combined.includes('fairy tales') || combined.includes('folklore')) {
    genres.add('Fantasy');
  }
  if (combined.includes('drama') || combined.includes('plays') || combined.includes('tragedies')) {
    genres.add('Drama');
  }
  if (combined.includes('poetry') || combined.includes('ballads') || combined.includes('sonnets')) {
    genres.add('Poetry');
  }
  if (combined.includes('historical fiction') || combined.includes('history -- fiction')) {
    genres.add('Historical Fiction');
  }
  if (combined.includes('children') || combined.includes('juvenile')) {
    genres.add("Children's Literature");
  }

  // Always include Classic Literature as the foundational genre
  genres.add('Classic Literature');

  return Array.from(genres).slice(0, 3);
}

/**
 * Ingest a batch of real Project Gutenberg books
 */
export async function ingestGutenbergBatch({
  limit = 50,
  downloadFiles = true,
  delayMs = 1500,
} = {}) {
  const catalogPath = await ensureCatalogDownloaded();

  console.log(`\n📚 Ingesting up to ${limit} real books from Project Gutenberg...`);
  console.log(`⚙️ Download files: ${downloadFiles ? 'YES' : 'METADATA ONLY'}`);
  console.log(`⏱ Delay between file requests: ${delayMs}ms (Robot Access Policy compliance)\n`);

  const stats = {
    processed: 0,
    inserted: 0,
    updated: 0,
    skipped: 0,
    errors: 0,
    totalBytesDownloaded: 0,
    books: [],
  };

  for await (const record of parseCsvStream(catalogPath)) {
    if (stats.processed >= limit) break;

    const gutenbergId = parseInt(record['Text#'], 10);
    if (!gutenbergId || isNaN(gutenbergId)) continue;

    // Filter for English texts with actual authors
    if (record['Type'] !== 'Text' || record['Language'] !== 'en') continue;

    const rawAuthor = record['Authors'] || '';
    if (
      !rawAuthor ||
      rawAuthor === 'Various' ||
      rawAuthor.startsWith('United States') ||
      rawAuthor.startsWith('Anonymous')
    ) {
      continue;
    }

    const rawTitle = record['Title'] || '';
    if (!rawTitle) continue;

    // Check if literature / fiction / drama / poetry
    const subj = `${record['Subjects']} ${record['Bookshelves']}`.toLowerCase();
    const isLiterature =
      subj.includes('fiction') ||
      subj.includes('literature') ||
      subj.includes('novel') ||
      subj.includes('poetry') ||
      subj.includes('drama') ||
      subj.includes('tales') ||
      subj.includes('stories') ||
      subj.includes('plays');

    if (!isLiterature) continue;

    stats.processed++;

    try {
      // Split title and subtitle if multi-line
      const titleLines = rawTitle.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const title = titleLines[0].slice(0, 200);
      const subtitle = (titleLines.slice(1).join(' - ') || '').slice(0, 250);

      const authorName = cleanAuthorName(rawAuthor).slice(0, 100);
      const genres = extractGenres(record['Subjects'], record['Bookshelves']);
      const subjects = (record['Subjects'] || '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      const locc = (record['LoCC'] || '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      const bookshelves = (record['Bookshelves'] || '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);

      const publishedAt = record['Issued'] ? new Date(record['Issued']) : new Date('1990-01-01');

      // Honest bibliographic description without invented plot summaries
      const subjectsSummary = subjects.slice(0, 4).join(', ');
      const description = `Project Gutenberg edition of "${title}" by ${authorName}.${
        subjectsSummary ? ` Categorized under: ${subjectsSummary}.` : ''
      } Language: English. Originally released into the Project Gutenberg archives on ${record['Issued'] || 'catalog record'}.`;

      const bookStorageDir = path.join(STORAGE_DIR, String(gutenbergId));
      const localEpubFile = path.join(bookStorageDir, `pg${gutenbergId}.epub`);
      const localCoverFile = path.join(bookStorageDir, 'cover.jpg');

      const formats = [];
      let coverImageUrl = `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.cover.medium.jpg`;

      // Remote Gutenberg format URLs
      const remoteCoverUrl = `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.cover.medium.jpg`;
      const remoteEpubUrl = `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.epub`;
      const remoteTxtUrl = `https://www.gutenberg.org/ebooks/${gutenbergId}.txt.utf-8`;
      const remoteHtmlUrl = `https://www.gutenberg.org/ebooks/${gutenbergId}.html.images`;
      const remoteRdfUrl = `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.rdf`;

      // Always record standard available web format references
      formats.push(
        {
          formatType: 'txt',
          mimeType: 'text/plain; charset=utf-8',
          sourceUrl: remoteTxtUrl,
        },
        {
          formatType: 'html',
          mimeType: 'text/html; charset=utf-8',
          sourceUrl: remoteHtmlUrl,
        },
        {
          formatType: 'rdf',
          mimeType: 'application/rdf+xml',
          sourceUrl: remoteRdfUrl,
        }
      );

      // Check if files are already downloaded locally (idempotent skip)
      const epubExistsLocally = fs.existsSync(localEpubFile) && fs.statSync(localEpubFile).size > 0;
      const coverExistsLocally = fs.existsSync(localCoverFile) && fs.statSync(localCoverFile).size > 0;

      if (downloadFiles) {
        // 1. Cover Download
        if (coverExistsLocally) {
          const coverStats = fs.statSync(localCoverFile);
          formats.push({
            formatType: 'cover_image',
            mimeType: 'image/jpeg',
            sourceUrl: remoteCoverUrl,
            localPath: `storage/books/${gutenbergId}/cover.jpg`,
            fileSize: coverStats.size,
            downloadedAt: coverStats.mtime,
          });
          coverImageUrl = `/storage/books/${gutenbergId}/cover.jpg`;
        } else {
          await sleep(delayMs);
          const coverRes = await downloadFile(remoteCoverUrl, localCoverFile);
          if (coverRes.success && coverRes.bytes > 0) {
            stats.totalBytesDownloaded += coverRes.bytes;
            formats.push({
              formatType: 'cover_image',
              mimeType: 'image/jpeg',
              sourceUrl: remoteCoverUrl,
              localPath: `storage/books/${gutenbergId}/cover.jpg`,
              fileSize: coverRes.bytes,
              downloadedAt: new Date(),
            });
            coverImageUrl = `/storage/books/${gutenbergId}/cover.jpg`;
          } else {
            // No cover available on Gutenberg; leave coverImageUrl as fallback or empty
            coverImageUrl = '';
          }
        }

        // 2. EPUB Download
        if (epubExistsLocally) {
          const epubStats = fs.statSync(localEpubFile);
          formats.push({
            formatType: 'epub',
            mimeType: 'application/epub+zip',
            sourceUrl: remoteEpubUrl,
            localPath: `storage/books/${gutenbergId}/pg${gutenbergId}.epub`,
            fileSize: epubStats.size,
            downloadedAt: epubStats.mtime,
          });
        } else {
          await sleep(delayMs);
          let epubRes = await downloadFile(remoteEpubUrl, localEpubFile);
          // If pg<id>.epub 404s, try fallback pg<id>-images.epub
          if (!epubRes.success) {
            const fallbackEpubUrl = `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}-images.epub`;
            epubRes = await downloadFile(fallbackEpubUrl, localEpubFile);
          }

          if (epubRes.success && epubRes.bytes > 0) {
            stats.totalBytesDownloaded += epubRes.bytes;
            formats.push({
              formatType: 'epub',
              mimeType: 'application/epub+zip',
              sourceUrl: remoteEpubUrl,
              localPath: `storage/books/${gutenbergId}/pg${gutenbergId}.epub`,
              fileSize: epubRes.bytes,
              downloadedAt: new Date(),
            });
          }
        }
      }

      // Check if record already exists by gutenbergId
      const existing = await Book.findOne({ gutenbergId });

      const bookDoc = {
        title,
        subtitle,
        authorName,
        authorId: null,
        description,
        genres,
        coverImageUrl: coverImageUrl || '',
        sourceType: 'public_domain',
        license: 'Project Gutenberg License (Public Domain in the USA)',
        status: 'published',
        language: 'en',
        publishedAt,
        gutenbergId,
        externalId: `gutenberg:${gutenbergId}`,
        sourceUrl: `https://www.gutenberg.org/ebooks/${gutenbergId}`,
        rights: 'Public domain in the USA.',
        subjects,
        locc,
        bookshelves,
        formats,
        stats: {
          viewCount: 0,
          readCount: 0,
          chapterCount: 0,
          averageRating: 0,
          ratingCount: 0,
        },
      };

      await Book.findOneAndUpdate(
        { gutenbergId },
        { $set: bookDoc },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      if (existing) {
        stats.updated++;
        console.log(`  🔄 [Gutenberg #${gutenbergId}] Updated "${title}" by ${authorName}`);
      } else {
        stats.inserted++;
        console.log(`  ✓ [Gutenberg #${gutenbergId}] Imported "${title}" by ${authorName}`);
      }

      stats.books.push({
        gutenbergId,
        title,
        authorName,
        genres,
        hasCover: Boolean(coverImageUrl),
        hasEpub: formats.some((f) => f.formatType === 'epub'),
      });
    } catch (bookErr) {
      stats.errors++;
      console.error(`  ❌ Failed importing Gutenberg #${gutenbergId}:`, bookErr.message);
    }
  }

  console.log('\n📊 Ingestion Summary:');
  console.log(`  • Processed: ${stats.processed}`);
  console.log(`  • Inserted:  ${stats.inserted}`);
  console.log(`  • Updated:   ${stats.updated}`);
  console.log(`  • Errors:    ${stats.errors}`);
  console.log(
    `  • Downloaded: ${(stats.totalBytesDownloaded / 1024 / 1024).toFixed(2)} MB of verified book files\n`
  );

  return stats;
}

// CLI Support: node server/src/utils/gutenbergIngest.js --limit=50
if (process.argv[1]?.endsWith('gutenbergIngest.js')) {
  (async () => {
    try {
      const args = process.argv.slice(2);
      let limit = 50;
      let downloadFiles = true;

      for (const arg of args) {
        if (arg.startsWith('--limit=')) {
          limit = parseInt(arg.split('=')[1], 10) || 50;
        }
        if (arg === '--no-download') {
          downloadFiles = false;
        }
      }

      await connectDB();
      await ingestGutenbergBatch({ limit, downloadFiles });
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Fatal ingestion error:', err);
      process.exit(1);
    }
  })();
}
