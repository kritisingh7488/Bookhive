import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import Book from '../models/Book.js';
import Chapter from '../models/Chapter.js';
import ReadingProgress from '../models/ReadingProgress.js';
import { generateEpub, parseEpub } from '../utils/epubHelper.js';

/**
 * Helper to check book ownership
 */
async function verifyBookAuthor(bookId, userId, userRole) {
  if (!mongoose.Types.ObjectId.isValid(bookId)) {
    return { error: { status: 400, message: 'Invalid book ID format.' } };
  }

  const book = await Book.findById(bookId);
  if (!book) {
    return { error: { status: 404, message: 'Book not found.' } };
  }

  if (userRole !== 'admin' && (!book.authorId || book.authorId.toString() !== userId.toString())) {
    return { error: { status: 403, message: 'Forbidden: you do not have permission to modify this book.' } };
  }

  return { book };
}

/**
 * @desc    Fetch Author Studio dashboard data (manuscripts, stats, continue writing)
 * @route   GET /api/studio/dashboard
 * @access  Private (Author / Admin)
 */
export const getStudioDashboard = async (req, res, next) => {
  try {
    const authorId = req.user._id;

    // 1. Fetch all books owned by author, sorted by most recently updated
    const books = await Book.find({ authorId })
      .sort({ updatedAt: -1 })
      .lean();

    // 2. Fetch all chapters for word counts and status summary
    const bookIds = books.map((b) => b._id);
    const allChapters = await Chapter.find({ bookId: { $in: bookIds } })
      .select('bookId chapterNumber title wordCount status updatedAt')
      .sort({ chapterNumber: 1 })
      .lean();

    // Group chapters by bookId
    const chaptersByBook = new Map();
    let totalWordsAll = 0;

    for (const ch of allChapters) {
      const bId = ch.bookId.toString();
      if (!chaptersByBook.has(bId)) {
        chaptersByBook.set(bId, []);
      }
      chaptersByBook.get(bId).push(ch);
      totalWordsAll += ch.wordCount || 0;
    }

    // Attach chapter details and calculate per-book metrics
    const enrichedBooks = books.map((b) => {
      const chaps = chaptersByBook.get(b._id.toString()) || [];
      const totalWords = chaps.reduce((acc, c) => acc + (c.wordCount || 0), 0);
      return {
        ...b,
        chaptersCount: chaps.length,
        totalWords,
        chapters: chaps,
      };
    });

    // 3. Compute author dashboard statistics
    const publishedBooks = enrichedBooks.filter((b) => b.status === 'published');
    const draftBooks = enrichedBooks.filter((b) => b.status === 'draft');

    const totalReaders = enrichedBooks.reduce((acc, b) => acc + (b.stats?.readCount || 0), 0);
    const totalViews = enrichedBooks.reduce((acc, b) => acc + (b.stats?.viewCount || 0), 0);

    // Recently edited book for "Continue Writing"
    const recentlyEditedBook = enrichedBooks.length > 0 ? enrichedBooks[0] : null;

    res.status(200).json({
      success: true,
      stats: {
        publishedCount: publishedBooks.length,
        draftCount: draftBooks.length,
        totalBooks: enrichedBooks.length,
        totalWords: totalWordsAll,
        totalReaders,
        totalViews,
      },
      recentlyEditedBook,
      books: enrichedBooks,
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
 * @desc    Fetch a single author manuscript with all chapters for writing editor
 * @route   GET /api/studio/books/:id
 * @access  Private (Author / Admin)
 */
export const getStudioBook = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { book, error } = await verifyBookAuthor(id, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    // Fetch all chapters ordered by chapterNumber
    const chapters = await Chapter.find({ bookId: book._id })
      .sort({ chapterNumber: 1 })
      .lean();

    const totalWords = chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0);

    res.status(200).json({
      success: true,
      book: {
        ...book.toObject(),
        totalWords,
        chaptersCount: chapters.length,
      },
      chapters,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new book manuscript from scratch (creates Book + Chapter 1)
 * @route   POST /api/studio/books/scratch
 * @access  Private (Author / Admin)
 */
export const createBookFromScratch = async (req, res, next) => {
  try {
    const {
      title,
      subtitle,
      description,
      genres,
      coverImageUrl,
      language = 'en',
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
      parsedGenres = genres.filter((g) => typeof g === 'string' && g.trim());
    } else if (typeof genres === 'string') {
      parsedGenres = genres.split(',').map((g) => g.trim()).filter(Boolean);
    }
    if (parsedGenres.length === 0) parsedGenres = ['Fiction'];

    const authorName = req.user.profile?.displayName?.trim() || req.user.username;

    // 1. Create Book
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
      status: 'draft',
      stats: {
        viewCount: 0,
        readCount: 0,
        chapterCount: 1,
        averageRating: 0,
        ratingCount: 0,
      },
    });

    // 2. Create Chapter 1 with starter text
    const chapter1 = await Chapter.create({
      bookId: book._id,
      chapterNumber: 1,
      title: 'Chapter 1: The Beginning',
      content: '<p>The room was quiet as the story began to take shape...</p>',
      status: 'draft',
    });

    res.status(201).json({
      success: true,
      message: 'Manuscript initialized! Ready to start writing.',
      book,
      chapter: chapter1,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Import an existing EPUB file into BookHive, extracting chapters into the writing editor
 * @route   POST /api/studio/books/import-epub
 * @access  Private (Author / Admin)
 */
export const importEpubManuscript = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an .epub file to import.',
      });
    }

    const tempFilePath = req.file.path;
    const parsed = await parseEpub(tempFilePath);

    const authorName = req.user.profile?.displayName?.trim() || req.user.username;
    const title = (req.body.title && req.body.title.trim()) || parsed.title || 'Untitled Import';
    const description =
      (req.body.description && req.body.description.trim()) ||
      parsed.description ||
      `Imported manuscript: ${title}`;

    let parsedGenres = [];
    if (req.body.genres) {
      if (Array.isArray(req.body.genres)) {
        parsedGenres = req.body.genres.filter(Boolean);
      } else {
        parsedGenres = req.body.genres.split(',').map((g) => g.trim()).filter(Boolean);
      }
    }
    if (parsedGenres.length === 0) parsedGenres = ['Classics', 'Fiction'];

    // 1. Create the Book record
    const book = await Book.create({
      title,
      subtitle: req.body.subtitle ? req.body.subtitle.trim() : '',
      description,
      genres: parsedGenres,
      coverImageUrl: req.body.coverImageUrl || '',
      authorId: req.user._id,
      authorName,
      sourceType: 'bookhive_original',
      license: 'All Rights Reserved',
      language: parsed.language || 'en',
      status: 'draft',
      stats: {
        viewCount: 0,
        readCount: 0,
        chapterCount: parsed.chapters.length,
        averageRating: 0,
        ratingCount: 0,
      },
    });

    // 2. Move original EPUB to permanent storage
    const targetDir = path.resolve(`storage/books/author_${req.user._id}`);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    const permanentEpubPath = path.join(targetDir, `${book._id}.epub`);
    fs.copyFileSync(tempFilePath, permanentEpubPath);
    try {
      fs.unlinkSync(tempFilePath);
    } catch (e) {}

    const fileStats = fs.statSync(permanentEpubPath);
    book.formats = [
      {
        formatType: 'epub',
        mimeType: 'application/epub+zip',
        localPath: `storage/books/author_${req.user._id}/${book._id}.epub`,
        fileSize: fileStats.size,
        downloadedAt: new Date(),
      },
    ];
    await book.save();

    // 3. Create all extracted Chapter documents in MongoDB
    const chaptersToInsert = parsed.chapters.map((ch, idx) => ({
      bookId: book._id,
      chapterNumber: idx + 1,
      title: ch.title || `Chapter ${idx + 1}`,
      content: ch.content,
      wordCount: ch.wordCount,
      status: 'draft',
    }));

    if (chaptersToInsert.length === 0) {
      // Fallback: at least one chapter
      chaptersToInsert.push({
        bookId: book._id,
        chapterNumber: 1,
        title: 'Chapter 1',
        content: '<p>Imported volume content.</p>',
        wordCount: 3,
        status: 'draft',
      });
    }

    const createdChapters = await Chapter.insertMany(chaptersToInsert);

    res.status(201).json({
      success: true,
      message: `EPUB imported successfully! Extracted ${createdChapters.length} editable chapters.`,
      book,
      chaptersCount: createdChapters.length,
      firstChapterId: createdChapters[0]._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new chapter for an author's manuscript
 * @route   POST /api/studio/books/:bookId/chapters
 * @access  Private (Author / Admin)
 */
export const createChapter = async (req, res, next) => {
  try {
    const { bookId } = req.params;
    const { title, content = '<p></p>', status = 'draft' } = req.body;

    const { book, error } = await verifyBookAuthor(bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    // Determine next chapter number
    const lastChapter = await Chapter.findOne({ bookId: book._id })
      .sort({ chapterNumber: -1 })
      .lean();
    const nextChapterNumber = (lastChapter?.chapterNumber || 0) + 1;

    const chapterTitle = title && title.trim() ? title.trim() : `Chapter ${nextChapterNumber}`;

    const newChapter = await Chapter.create({
      bookId: book._id,
      chapterNumber: nextChapterNumber,
      title: chapterTitle,
      content,
      status: ['draft', 'published'].includes(status) ? status : 'draft',
    });

    // Update book chapter count and updatedAt
    await Book.updateOne(
      { _id: book._id },
      {
        $inc: { 'stats.chapterCount': 1 },
        $set: { updatedAt: new Date() },
      }
    );

    res.status(201).json({
      success: true,
      message: `"${newChapter.title}" added to manuscript!`,
      chapter: newChapter,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch a single chapter for editing
 * @route   GET /api/studio/chapters/:chapterId
 * @access  Private (Author / Admin)
 */
export const getChapter = async (req, res, next) => {
  try {
    const { chapterId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ success: false, message: 'Invalid chapter ID.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const { error } = await verifyBookAuthor(chapter.bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    res.status(200).json({
      success: true,
      chapter,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update chapter title, content, or status (Autosave endpoint)
 * @route   PUT /api/studio/chapters/:chapterId
 * @access  Private (Author / Admin)
 */
export const updateChapter = async (req, res, next) => {
  try {
    const { chapterId } = req.params;
    const { title, content, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ success: false, message: 'Invalid chapter ID.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const { book, error } = await verifyBookAuthor(chapter.bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    if (title !== undefined && title.trim()) chapter.title = title.trim();
    if (content !== undefined) chapter.content = content;
    if (status && ['draft', 'published'].includes(status)) chapter.status = status;

    // Recalculate word count
    chapter.calculateWordCount();
    await chapter.save();

    // Mark book updatedAt
    await Book.updateOne({ _id: book._id }, { $set: { updatedAt: new Date() } });

    res.status(200).json({
      success: true,
      message: 'Chapter saved successfully.',
      chapter,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete chapter and automatically re-index outline
 * @route   DELETE /api/studio/chapters/:chapterId
 * @access  Private (Author / Admin)
 */
export const deleteChapter = async (req, res, next) => {
  try {
    const { chapterId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ success: false, message: 'Invalid chapter ID.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found.' });
    }

    const { book, error } = await verifyBookAuthor(chapter.bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    // Check count: prevent deleting if it's the only chapter
    const count = await Chapter.countDocuments({ bookId: book._id });
    if (count <= 1) {
      return res.status(400).json({
        success: false,
        message: 'A manuscript must contain at least one chapter.',
      });
    }

    await Chapter.deleteOne({ _id: chapter._id });

    // Re-index remaining chapters in order
    const remaining = await Chapter.find({ bookId: book._id }).sort({ chapterNumber: 1 });
    for (let i = 0; i < remaining.length; i++) {
      if (remaining[i].chapterNumber !== i + 1) {
        remaining[i].chapterNumber = i + 1;
        await remaining[i].save();
      }
    }

    await Book.updateOne(
      { _id: book._id },
      {
        $set: {
          'stats.chapterCount': remaining.length,
          updatedAt: new Date(),
        },
      }
    );

    res.status(200).json({
      success: true,
      message: 'Chapter removed and outline re-indexed.',
      remainingChapters: remaining,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reorder chapters according to author's outline arrangement
 * @route   PUT /api/studio/books/:bookId/reorder-chapters
 * @access  Private (Author / Admin)
 */
export const reorderChapters = async (req, res, next) => {
  try {
    const { bookId } = req.params;
    const { chapterIds } = req.body;

    if (!Array.isArray(chapterIds) || chapterIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an ordered array of chapter IDs.',
      });
    }

    const { book, error } = await verifyBookAuthor(bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    // Apply new chapterNumber based on index order
    const updatePromises = chapterIds.map((id, index) =>
      Chapter.updateOne(
        { _id: id, bookId: book._id },
        { $set: { chapterNumber: index + 1 } }
      )
    );
    await Promise.all(updatePromises);

    // Fetch updated chapters
    const updatedChapters = await Chapter.find({ bookId: book._id })
      .sort({ chapterNumber: 1 })
      .lean();

    await Book.updateOne({ _id: book._id }, { $set: { updatedAt: new Date() } });

    res.status(200).json({
      success: true,
      message: 'Chapters reordered successfully.',
      chapters: updatedChapters,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Publish a manuscript to the public BookHive catalog
 * @route   POST /api/studio/books/:bookId/publish
 * @access  Private (Author / Admin)
 */
export const publishBook = async (req, res, next) => {
  try {
    const { bookId } = req.params;
    const { book, error } = await verifyBookAuthor(bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    // 1. Validation checklist
    if (!book.title || !book.title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot publish: book title is required.',
      });
    }

    if (!book.description || book.description.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Cannot publish: a synopsis or description (at least 10 characters) is required.',
      });
    }

    // 2. Chapter validation: must have at least one non-empty chapter OR valid EPUB format
    const chapters = await Chapter.find({ bookId: book._id })
      .sort({ chapterNumber: 1 })
      .lean();

    const hasNonEmptyChapter = chapters.some(
      (c) => c.content && c.content.replace(/<[^>]*>/g, '').trim().length > 10
    );
    const hasEpubFormat = (book.formats || []).some(
      (f) => f.formatType === 'epub' && f.localPath && fs.existsSync(path.resolve(f.localPath))
    );

    if (!hasNonEmptyChapter && !hasEpubFormat) {
      return res.status(400).json({
        success: false,
        message: 'Cannot publish: the manuscript must contain at least one written chapter before publishing.',
      });
    }

    // 3. Generate EPUB edition so readers and /api/books/:id/epub can stream it seamlessly
    const targetDir = path.resolve(`storage/books/author_${req.user._id}`);
    const epubFilePath = path.join(targetDir, `${book._id}.epub`);
    const genResult = await generateEpub(book, chapters, epubFilePath);

    // Attach to book formats
    const relativePath = `storage/books/author_${req.user._id}/${book._id}.epub`;
    book.formats = [
      {
        formatType: 'epub',
        mimeType: 'application/epub+zip',
        localPath: relativePath,
        fileSize: genResult.fileSize,
        downloadedAt: new Date(),
      },
    ];

    // 4. Mark all chapters published
    await Chapter.updateMany({ bookId: book._id }, { $set: { status: 'published', publishedAt: new Date() } });

    // 5. Update book status to published
    book.status = 'published';
    book.publishedAt = new Date();
    book.stats.chapterCount = chapters.length;
    await book.save();

    res.status(200).json({
      success: true,
      message: `"${book.title}" is now published and live in the BookHive catalog!`,
      book,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unpublish a book (revert to draft)
 * @route   POST /api/studio/books/:bookId/unpublish
 * @access  Private (Author / Admin)
 */
export const unpublishBook = async (req, res, next) => {
  try {
    const { bookId } = req.params;
    const { book, error } = await verifyBookAuthor(bookId, req.user._id, req.user.role);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    book.status = 'draft';
    await book.save();

    res.status(200).json({
      success: true,
      message: `"${book.title}" reverted to draft.`,
      book,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload a book cover image
 * @route   POST /api/studio/upload-cover
 * @access  Private (Author / Admin)
 */
export const uploadCover = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided.',
      });
    }

    const coverUrl = `/storage/covers/${path.basename(req.file.path)}`;
    res.status(200).json({
      success: true,
      coverUrl,
      message: 'Cover image uploaded successfully.',
    });
  } catch (error) {
    next(error);
  }
};
