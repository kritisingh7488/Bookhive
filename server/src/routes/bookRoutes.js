import express from 'express';
import {
  getBooks,
  getGenres,
  getBookById,
  streamBookEpub,
  getBookProgress,
  updateBookProgress,
  getUserLibrary,
  updateBookShelf,
  removeBookFromLibrary,
  getAuthorBooks,
  createAuthorBook,
  updateAuthorBook,
  deleteAuthorBook,
} from '../controllers/bookController.js';
import { authenticateUser } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';

const router = express.Router();

// Author studio management routes (must precede /:id)
router.get('/author/mine', authenticateUser, authorizeRoles('author', 'admin'), getAuthorBooks);
router.post('/', authenticateUser, authorizeRoles('author', 'admin'), createAuthorBook);
router.put('/:id', authenticateUser, authorizeRoles('author', 'admin'), updateAuthorBook);
router.delete('/:id', authenticateUser, authorizeRoles('author', 'admin'), deleteAuthorBook);

// Authenticated user library routes (must precede /:id)
router.get('/user/library', authenticateUser, getUserLibrary);
router.put('/:id/shelf', authenticateUser, updateBookShelf);
router.delete('/:id/library', authenticateUser, removeBookFromLibrary);

// Public catalog routes
router.get('/', getBooks);
router.get('/genres', getGenres);
router.get('/:id', getBookById);

// Public verified EPUB stream route
router.get('/:id/epub', streamBookEpub);

// Authenticated reading progress routes
router.get('/:id/progress', authenticateUser, getBookProgress);
router.put('/:id/progress', authenticateUser, updateBookProgress);

export default router;
