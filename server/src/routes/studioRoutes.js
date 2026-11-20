import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getStudioDashboard,
  getStudioBook,
  createBookFromScratch,
  importEpubManuscript,
  createChapter,
  getChapter,
  updateChapter,
  deleteChapter,
  reorderChapters,
  publishBook,
  unpublishBook,
  uploadCover,
} from '../controllers/studioController.js';
import {
  updateAuthorBook,
  deleteAuthorBook,
} from '../controllers/bookController.js';
import { authenticateUser } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';

const router = express.Router();

// Ensure storage directories exist
const coversDir = path.resolve('storage/covers');
const tempDir = path.resolve('storage/temp');
if (!fs.existsSync(coversDir)) fs.mkdirSync(coversDir, { recursive: true });
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

// Multer config for Cover Image uploads
const coverStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, coversDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `cover_${Date.now()}_${Math.random().toString(36).substring(2, 8)}${ext}`);
  },
});
const uploadCoverFile = multer({
  storage: coverStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, WebP) are allowed.'));
    }
  },
});

// Multer config for EPUB uploads
const epubStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, tempDir),
  filename: (req, file, cb) => {
    cb(null, `import_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.epub`);
  },
});
const uploadEpubFile = multer({
  storage: epubStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/epub+zip' ||
      file.originalname.toLowerCase().endsWith('.epub')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only valid .epub files are accepted.'));
    }
  },
});

// All studio routes require authentication and Author/Admin role
router.use(authenticateUser, authorizeRoles('author', 'admin'));

// 1. Dashboard
router.get('/dashboard', getStudioDashboard);

// 2. Book creation & management
router.post('/books/scratch', createBookFromScratch);
router.post('/scratch', createBookFromScratch); // Alias
router.post('/books/import-epub', uploadEpubFile.single('epubFile'), importEpubManuscript);
router.post('/import-epub', uploadEpubFile.single('epubFile'), importEpubManuscript); // Alias
router.get('/books/:id', getStudioBook);
router.put('/books/:id', updateAuthorBook);
router.delete('/books/:id', deleteAuthorBook);

// 3. Publishing controls
router.post('/books/:bookId/publish', publishBook);
router.post('/books/:bookId/unpublish', unpublishBook);

// 4. Chapter management
router.post('/books/:bookId/chapters', createChapter);
router.put('/books/:bookId/reorder-chapters', reorderChapters);
router.get('/chapters/:chapterId', getChapter);
router.put('/chapters/:chapterId', updateChapter);
router.delete('/chapters/:chapterId', deleteChapter);

// 5. Media upload
router.post('/upload-cover', uploadCoverFile.single('coverImage'), uploadCover);

export default router;
