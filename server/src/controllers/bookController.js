import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Book from '../models/Book.js';
import Chapter from '../models/Chapter.js';
import ReadingProgress from '../models/ReadingProgress.js';
import { generateEpub } from '../utils/epubHelper.js';

/**
 * @desc    Fetch published books with search, genre filter, sorting, and pagination
 * @route   GET /api/books
 * @access  Public
 */
export const getBooks = async (req, res, next) => {
  try {
    const { search, genre, sort = 'popular', page = 1, limit = 12 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    // Strict filter: Public catalog must only return published books
    const filter = { status: 'published' };

    // Search query matches title or author name
    if (search && search.trim()) {
      const sanitizedSearch = search.trim();
      filter.$or = [
        { title: { $regex: sanitizedSearch, $options: 'i' } },
        { authorName: { $regex: sanitizedSearch, $options: 'i' } },
        { description: { $regex: sanitizedSearch, $options: 'i' } },
      ];
    }

    // Genre filter
    if (genre && genre.trim() && genre.toLowerCase() !== 'all') {
      filter.genres = { $regex: new RegExp(`^${genre.trim()}$`, 'i') };
    }

    // Sorting strategy
    let sortOptions = {};
    if (sort === 'popular') {
      sortOptions = { 'stats.readCount': -1, 'stats.averageRating': -1, createdAt: -1 };
    } else if (sort === 'newest') {
      sortOptions = { publishedAt: -1, createdAt: -1 };
    } else if (sort === 'rating') {
      sortOptions = { 'stats.averageRating': -1, 'stats.ratingCount': -1 };
    } else {
      sortOptions = { createdAt: -1 };
    }

    const [books, total] = await Promise.all([
      Book.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .select('-__v')
        .lean(),
      Book.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: books.length,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
      currentPage: pageNum,
      books,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch distinct genres from all published books
 * @route   GET /api/books/genres
 * @access  Public
 */
export const getGenres = async (req, res, next) => {
  try {
    const rawGenres = await Book.distinct('genres', { status: 'published' });
    const genres = (rawGenres || [])
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    res.status(200).json({
      success: true,
      count: genres.length,
      genres,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch single published book by ID with published chapters (excluding raw chapter content)
 * @route   GET /api/books/:id
 * @access  Public
 */
export const getBookById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format',
      });
    }

    // Only allow public access to published books
    const book = await Book.findOne({ _id: id, status: 'published' })
      .select('-__v')
      .lean();

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or currently unavailable',
      });
    }

    // Fetch published chapters in order, omitting full body content to keep payload light
    const chapters = await Chapter.find({
      bookId: book._id,
      status: 'published',
    })
      .sort({ chapterNumber: 1 })
      .select('chapterNumber title wordCount publishedAt createdAt')
      .lean();

    res.status(200).json({
      success: true,
      book: {
        ...book,
        chapters,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Stream published book's verified EPUB file safely
 * @route   GET /api/books/:id/epub
 * @access  Public
 */
export const streamBookEpub = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format',
      });
    }

    const book = await Book.findOne({ _id: id, status: 'published' }).lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or currently unavailable',
      });
    }

    let epubFormat = (book.formats || []).find((f) => f.formatType === 'epub');

    // Prevent path traversal: if a format path is provided, it must reside strictly within storageRoot
    if (epubFormat && epubFormat.localPath) {
      const storageRoot = path.resolve('storage/books');
      const resolvedPath = path.resolve(epubFormat.localPath);
      if (!resolvedPath.startsWith(storageRoot + path.sep) && resolvedPath !== storageRoot) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: invalid file path',
        });
      }
    }

    // Check if book has published authored chapters in MongoDB
    const chapters = await Chapter.find({ bookId: book._id, status: 'published' })
      .sort({ chapterNumber: 1 })
      .lean();

    const isAuthoredBook = Boolean(
      (chapters && chapters.length > 0) ||
      book.sourceType === 'bookhive_original' ||
      book.authorId
    );

    if (isAuthoredBook && chapters && chapters.length > 0) {
      const targetDir = path.resolve(`storage/books/author_${book.authorId || 'common'}`);
      const epubFilePath = path.join(targetDir, `${book._id}.epub`);
      const fileExists = fs.existsSync(epubFilePath);

      // Check if file is missing or older than any chapter update
      const latestChapterUpdate = chapters.reduce(
        (max, c) => Math.max(max, new Date(c.updatedAt || c.publishedAt || 0).getTime()),
        0
      );
      const bookUpdate = new Date(book.updatedAt || book.publishedAt || 0).getTime();
      const newestContentTimestamp = Math.max(latestChapterUpdate, bookUpdate);

      let shouldRegenerate = !fileExists;
      if (fileExists) {
        const fileMtime = fs.statSync(epubFilePath).mtimeMs;
        if (fileMtime < newestContentTimestamp) {
          shouldRegenerate = true;
        }
      }

      if (shouldRegenerate) {
        const genResult = await generateEpub(book, chapters, epubFilePath);
        const relativePath = `storage/books/author_${book.authorId || 'common'}/${book._id}.epub`;

        await Book.updateOne(
          { _id: book._id },
          {
            $set: {
              formats: [
                {
                  formatType: 'epub',
                  mimeType: 'application/epub+zip',
                  localPath: relativePath,
                  fileSize: genResult.fileSize,
                  downloadedAt: new Date(),
                },
              ],
            },
          }
        );
      }

      const fileStats = fs.statSync(epubFilePath);
      return res.sendFile(path.resolve(epubFilePath), {
        headers: {
          'Content-Type': 'application/epub+zip',
          'Accept-Ranges': 'bytes',
          'Content-Length': fileStats.size,
          'Content-Disposition': `inline; filename="${book.title.replace(/[^a-zA-Z0-9]/g, '_')}.epub"`,
        },
      });
    }

    if (!epubFormat || !epubFormat.localPath || !fs.existsSync(path.resolve(epubFormat.localPath))) {
      return res.status(404).json({
        success: false,
        message: 'No EPUB edition available for this volume',
      });
    }

    // Resolve canonical storage root and target file path
    const storageRoot = path.resolve('storage/books');
    const resolvedPath = path.resolve(epubFormat.localPath);

    // Prevent path traversal: resolved path must reside strictly within storageRoot
    if (!resolvedPath.startsWith(storageRoot + path.sep) && resolvedPath !== storageRoot) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: invalid file path',
      });
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        success: false,
        message: 'EPUB file not found on disk',
      });
    }

    const stats = fs.statSync(resolvedPath);

    res.sendFile(resolvedPath, {
      headers: {
        'Content-Type': 'application/epub+zip',
        'Accept-Ranges': 'bytes',
        'Content-Length': stats.size,
        'Content-Disposition': `inline; filename="pg${book.gutenbergId || 'book'}.epub"`,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch authenticated user's reading progress for a book
 * @route   GET /api/books/:id/progress
 * @access  Private
 */
export const getBookProgress = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format',
      });
    }

    const progress = await ReadingProgress.findOne({
      userId: req.user._id,
      bookId: id,
    }).lean();

    res.status(200).json({
      success: true,
      progress: progress || {
        progressPercent: 0,
        currentLocationCfi: '',
        currentChapterTitle: '',
        status: 'want_to_read',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Save/update authenticated user's reading progress for a book
 * @route   PUT /api/books/:id/progress
 * @access  Private
 */
export const updateBookProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { progressPercent = 0, currentLocationCfi = '', currentChapterTitle = '' } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format',
      });
    }

    const book = await Book.findOne({ _id: id, status: 'published' }).lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or currently unavailable',
      });
    }

    const cleanPercent = Math.min(100, Math.max(0, Math.round(Number(progressPercent) || 0)));
    const status = cleanPercent >= 99 ? 'completed' : 'currently_reading';

    const progress = await ReadingProgress.findOneAndUpdate(
      { userId: req.user._id, bookId: book._id },
      {
        $set: {
          progressPercent: cleanPercent,
          currentLocationCfi: String(currentLocationCfi || '').slice(0, 500),
          currentChapterTitle: String(currentChapterTitle || '').slice(0, 200),
          status,
          lastReadAt: new Date(),
        },
        $setOnInsert: {
          startedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      success: true,
      progress: {
        progressPercent: progress.progressPercent,
        currentLocationCfi: progress.currentLocationCfi,
        currentChapterTitle: progress.currentChapterTitle,
        status: progress.status,
        lastReadAt: progress.lastReadAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch authenticated user's entire library (reading progress, shelves, saved books)
 * @route   GET /api/books/user/library
 * @access  Private
 */
export const getUserLibrary = async (req, res, next) => {
  try {
    const items = await ReadingProgress.find({ userId: req.user._id })
      .populate({
        path: 'bookId',
        select: 'title authorName coverImageUrl genres description stats sourceType status publishedAt formats',
      })
      .sort({ lastReadAt: -1, updatedAt: -1 })
      .lean();

    // Filter out any entries where bookId might no longer exist or be unpublished
    const library = (items || [])
      .filter((item) => item.bookId && item.bookId.status === 'published')
      .map((item) => ({
        _id: item._id,
        book: item.bookId,
        status: item.status,
        progressPercent: item.progressPercent,
        currentLocationCfi: item.currentLocationCfi,
        currentChapterTitle: item.currentChapterTitle,
        isFavorite: Boolean(item.isFavorite),
        isSaved: Boolean(item.isSaved),
        lastReadAt: item.lastReadAt || item.updatedAt,
        startedAt: item.startedAt,
        completedAt: item.completedAt,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      }));

    res.status(200).json({
      success: true,
      count: library.length,
      library,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a book's shelf status, favorite, or saved state for the authenticated user
 * @route   PUT /api/books/:id/shelf
 * @access  Private
 */
export const updateBookShelf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, isFavorite, isSaved } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format',
      });
    }

    const book = await Book.findOne({ _id: id, status: 'published' }).lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or currently unavailable',
      });
    }

    const updates = {};
    if (status !== undefined) {
      const allowedStatuses = ['want_to_read', 'currently_reading', 'completed', 'dropped'];
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid reading status: ${status}`,
        });
      }
      updates.status = status;
      if (status === 'completed') {
        updates.completedAt = new Date();
      }
    }
    if (isFavorite !== undefined) {
      updates.isFavorite = Boolean(isFavorite);
    }
    if (isSaved !== undefined) {
      updates.isSaved = Boolean(isSaved);
    }

    const progress = await ReadingProgress.findOneAndUpdate(
      { userId: req.user._id, bookId: book._id },
      {
        $set: updates,
        $setOnInsert: {
          progressPercent: 0,
          currentLocationCfi: '',
          currentChapterTitle: '',
          startedAt: status === 'currently_reading' ? new Date() : null,
          lastReadAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate({
      path: 'bookId',
      select: 'title authorName coverImageUrl genres description stats',
    });

    res.status(200).json({
      success: true,
      item: {
        _id: progress._id,
        book: progress.bookId,
        status: progress.status,
        progressPercent: progress.progressPercent,
        currentLocationCfi: progress.currentLocationCfi,
        currentChapterTitle: progress.currentChapterTitle,
        isFavorite: Boolean(progress.isFavorite),
        isSaved: Boolean(progress.isSaved),
        lastReadAt: progress.lastReadAt,
        startedAt: progress.startedAt,
        completedAt: progress.completedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a book entirely from authenticated user's library
 * @route   DELETE /api/books/:id/library
 * @access  Private
 */
export const removeBookFromLibrary = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format',
      });
    }

    const result = await ReadingProgress.findOneAndDelete({
      userId: req.user._id,
      bookId: id,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Book not found in your library',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Book removed from your library',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch all books authored by current user (drafts + published) with summary statistics
 * @route   GET /api/books/author/mine
 * @access  Private (Author / Admin)
 */
export const getAuthorBooks = async (req, res, next) => {
  try {
    const authorId = req.user._id;
    const books = await Book.find({ authorId })
      .sort({ status: -1, createdAt: 1 })
      .select('-__v')
      .lean();

    const publishedBooks = books.filter(b => b.status === 'published');
    const draftBooks = books.filter(b => b.status === 'draft');

    const publishedCount = publishedBooks.length;
    const draftCount = draftBooks.length;
    const totalViews = books.reduce((acc, b) => acc + (b.stats?.viewCount || 0), 0);
    const totalReaders = books.reduce((acc, b) => acc + (b.stats?.readCount || 0), 0);

    res.status(200).json({
      success: true,
      stats: {
        publishedCount,
        draftCount,
        totalReaders,
        totalViews,
        totalBooks: books.length,
      },
      books,
      author: {
        _id: req.user._id,
        username: req.user.username,
        email: req.user.email,
        role: req.user.role,
        profile: req.user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new book (draft or published) in author studio
 * @route   POST /api/books
 * @access  Private (Author / Admin)
 */
export const createAuthorBook = async (req, res, next) => {
  try {
    const {
      title,
      subtitle,
      description,
      genres,
      coverImageUrl,
      language = 'en',
      status = 'draft',
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Book title is required.',
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Book description or synopsis is required.',
      });
    }

    let parsedGenres = [];
    if (Array.isArray(genres)) {
      parsedGenres = genres.filter(g => typeof g === 'string' && g.trim());
    } else if (typeof genres === 'string') {
      parsedGenres = genres.split(',').map(g => g.trim()).filter(Boolean);
    }

    if (parsedGenres.length === 0) {
      parsedGenres = ['Fiction'];
    }

    const authorName = req.user.profile?.displayName?.trim() || req.user.username;

    const book = await Book.create({
      title: title.trim(),
      subtitle: subtitle ? subtitle.trim() : '',
      description: description.trim(),
      genres: parsedGenres,
      coverImageUrl: coverImageUrl ? coverImageUrl.trim() : '',
      authorId: req.user._id,
      authorName,
      sourceType: 'bookhive_original',
      license: 'All Rights Reserved',
      language: language.trim() || 'en',
      status: ['draft', 'published'].includes(status) ? status : 'draft',
      publishedAt: status === 'published' ? new Date() : null,
      stats: {
        viewCount: 0,
        readCount: 0,
        chapterCount: 0,
        averageRating: 0,
        ratingCount: 0,
      },
    });

    res.status(201).json({
      success: true,
      message: status === 'published' ? 'Book published successfully!' : 'Book draft saved successfully!',
      book,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an author-owned book or toggle publish status
 * @route   PUT /api/books/:id
 * @access  Private (Author / Admin)
 */
export const updateAuthorBook = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      subtitle,
      description,
      genres,
      coverImageUrl,
      language,
      status,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format.',
      });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    // Ownership guard: only the author or an admin can update
    if (req.user.role !== 'admin' && (!book.authorId || book.authorId.toString() !== req.user._id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to modify this book.',
      });
    }

    if (title !== undefined) book.title = title.trim();
    if (subtitle !== undefined) book.subtitle = subtitle.trim();
    if (description !== undefined) book.description = description.trim();
    if (genres !== undefined) {
      if (Array.isArray(genres)) {
        book.genres = genres.filter(g => typeof g === 'string' && g.trim());
      } else if (typeof genres === 'string') {
        book.genres = genres.split(',').map(g => g.trim()).filter(Boolean);
      }
      if (book.genres.length === 0) book.genres = ['Fiction'];
    }
    if (coverImageUrl !== undefined) book.coverImageUrl = coverImageUrl.trim();
    if (language !== undefined) book.language = language.trim();

    if (status && ['draft', 'published', 'unpublished', 'archived'].includes(status)) {
      if (status === 'published' && (!book.publishedAt || book.status !== 'published')) {
        book.publishedAt = new Date();
      }
      book.status = status;
    }

    await book.save();

    res.status(200).json({
      success: true,
      message: 'Book updated successfully.',
      book,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an author-owned book and associated records
 * @route   DELETE /api/books/:id
 * @access  Private (Author / Admin)
 */
export const deleteAuthorBook = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID format.',
      });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found.',
      });
    }

    if (req.user.role !== 'admin' && (!book.authorId || book.authorId.toString() !== req.user._id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to delete this book.',
      });
    }

    await Book.deleteOne({ _id: id });
    await Chapter.deleteMany({ bookId: id });
    await ReadingProgress.deleteMany({ bookId: id });

    res.status(200).json({
      success: true,
      message: 'Book and associated contents deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
