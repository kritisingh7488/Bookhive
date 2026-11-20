import api from './api';

/**
 * Fetch books from the public catalog with search, genre, sorting, and pagination
 */
export const fetchBooks = async ({
  search = '',
  genre = '',
  sort = 'popular',
  page = 1,
  limit = 12,
} = {}) => {
  try {
    const params = {};
    if (search && search.trim()) params.search = search.trim();
    if (genre && genre.trim() && genre.toLowerCase() !== 'all') params.genre = genre.trim();
    if (sort) params.sort = sort;
    if (page) params.page = page;
    if (limit) params.limit = limit;

    const response = await api.get('/books', { params });
    return {
      success: true,
      books: response.data.books || [],
      total: response.data.total || 0,
      totalPages: response.data.totalPages || 1,
      currentPage: response.data.currentPage || 1,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch books',
      books: [],
      total: 0,
    };
  }
};

/**
 * Fetch distinct genres available in the catalog
 */
export const fetchGenres = async () => {
  try {
    const response = await api.get('/books/genres');
    return {
      success: true,
      genres: response.data.genres || [],
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch genres',
      genres: [],
    };
  }
};

/**
 * Fetch a single book's complete metadata and published chapters
 */
export const fetchBookById = async (id) => {
  try {
    const response = await api.get(`/books/${id}`);
    return {
      success: true,
      book: response.data.book || null,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to load book details',
      book: null,
    };
  }
};

/**
 * Get internal streaming URL for a book's verified EPUB
 */
export const getBookEpubUrl = (id) => `/api/books/${id}/epub`;

/**
 * Fetch authenticated user's reading progress for a book
 */
export const fetchBookProgress = async (id) => {
  try {
    const response = await api.get(`/books/${id}/progress`);
    return {
      success: true,
      progress: response.data.progress || null,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message,
      progress: null,
    };
  }
};

/**
 * Save authenticated user's reading progress for a book
 */
export const saveBookProgress = async (id, { progressPercent, currentLocationCfi, currentChapterTitle }) => {
  try {
    const response = await api.put(`/books/${id}/progress`, {
      progressPercent,
      currentLocationCfi,
      currentChapterTitle,
    });
    return {
      success: true,
      progress: response.data.progress,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message,
    };
  }
};

/**
 * Fetch authenticated user's complete library (reading progress, bookshelves, saved books)
 */
export const fetchUserLibrary = async () => {
  try {
    const response = await api.get('/books/user/library');
    return {
      success: true,
      library: response.data.library || [],
      count: response.data.count || 0,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch your library',
      library: [],
      count: 0,
    };
  }
};

/**
 * Update a book's shelf status, favorite, or saved state
 */
export const updateBookShelf = async (id, { status, isFavorite, isSaved }) => {
  try {
    const payload = {};
    if (status !== undefined) payload.status = status;
    if (isFavorite !== undefined) payload.isFavorite = isFavorite;
    if (isSaved !== undefined) payload.isSaved = isSaved;

    const response = await api.put(`/books/${id}/shelf`, payload);
    return {
      success: true,
      item: response.data.item,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to update book shelf',
    };
  }
};

/**
 * Remove a book completely from the authenticated user's library
 */
export const removeBookFromLibrary = async (id) => {
  try {
    const response = await api.delete(`/books/${id}/library`);
    return {
      success: true,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to remove book from library',
    };
  }
};

/**
 * Fetch all author books and studio statistics for the current author session
 */
export const fetchAuthorBooks = async () => {
  try {
    const response = await api.get('/books/author/mine');
    return {
      success: true,
      stats: response.data.stats || {
        publishedCount: 0,
        draftCount: 0,
        totalReaders: 0,
        totalViews: 0,
        totalBooks: 0,
      },
      books: response.data.books || [],
      author: response.data.author || null,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch author books',
      stats: { publishedCount: 0, draftCount: 0, totalReaders: 0, totalViews: 0, totalBooks: 0 },
      books: [],
      author: null,
    };
  }
};

/**
 * Create a new book or draft in Author Studio
 */
export const createAuthorBook = async (bookData) => {
  try {
    const response = await api.post('/books', bookData);
    return {
      success: true,
      book: response.data.book,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to create book',
    };
  }
};

/**
 * Update an existing author book (details or publish status)
 */
export const updateAuthorBook = async (id, bookData) => {
  try {
    const response = await api.put(`/books/${id}`, bookData);
    return {
      success: true,
      book: response.data.book,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to update book',
    };
  }
};

/**
 * Delete an author book from the catalog
 */
export const deleteAuthorBook = async (id) => {
  try {
    const response = await api.delete(`/books/${id}`);
    return {
      success: true,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to delete book',
    };
  }
};

/**
 * Update authenticated user's profile details
 */
export const updateUserProfile = async (profileData) => {
  try {
    const response = await api.put('/auth/profile', profileData);
    return {
      success: true,
      user: response.data.user,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to update profile',
    };
  }
};

/**
 * Upgrade authenticated reader account to author role
 */
export const becomeAuthor = async () => {
  try {
    const response = await api.post('/auth/become-author');
    return {
      success: true,
      user: response.data.user,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to activate author mode',
    };
  }
};

/* ==========================================================================
   AUTHOR WRITING STUDIO SERVICES
   ========================================================================== */

/**
 * Fetch full Author Studio dashboard (books, chapters summary, stats, continue writing)
 */
export const fetchStudioDashboard = async () => {
  try {
    const response = await api.get('/studio/dashboard');
    return {
      success: true,
      stats: response.data.stats,
      books: response.data.books,
      recentlyEditedBook: response.data.recentlyEditedBook,
      author: response.data.author,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to load Studio dashboard',
    };
  }
};

/**
 * Fetch single manuscript with all chapters for writing editor
 */
export const fetchStudioBook = async (bookId) => {
  try {
    const response = await api.get(`/studio/books/${bookId}`);
    return {
      success: true,
      book: response.data.book,
      chapters: response.data.chapters || [],
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to load manuscript',
    };
  }
};

/**
 * Create a new book manuscript from scratch (creates Book + Chapter 1)
 */
export const createBookScratch = async (bookData) => {
  try {
    const response = await api.post('/studio/books/scratch', bookData);
    return {
      success: true,
      book: response.data.book,
      chapter: response.data.chapter,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to create manuscript',
    };
  }
};

/**
 * Import an EPUB file into editable BookHive manuscript
 */
export const importEpubManuscript = async (formData) => {
  try {
    const response = await api.post('/studio/books/import-epub', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      success: true,
      book: response.data.book,
      chaptersCount: response.data.chaptersCount,
      firstChapterId: response.data.firstChapterId,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to import EPUB',
    };
  }
};

/**
 * Upload a book cover image
 */
export const uploadStudioCover = async (file) => {
  try {
    const formData = new FormData();
    formData.append('coverImage', file);
    const response = await api.post('/studio/upload-cover', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      success: true,
      coverUrl: response.data.coverUrl,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to upload cover image',
    };
  }
};

/**
 * Create a new chapter for an author's manuscript
 */
export const createStudioChapter = async (bookId, chapterData = {}) => {
  try {
    const response = await api.post(`/studio/books/${bookId}/chapters`, chapterData);
    return {
      success: true,
      chapter: response.data.chapter,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to create chapter',
    };
  }
};

/**
 * Fetch a single chapter
 */
export const fetchStudioChapter = async (chapterId) => {
  try {
    const response = await api.get(`/studio/chapters/${chapterId}`);
    return {
      success: true,
      chapter: response.data.chapter,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch chapter',
    };
  }
};

/**
 * Update chapter title, content, or status (Autosave)
 */
export const updateStudioChapter = async (chapterId, updateData) => {
  try {
    const response = await api.put(`/studio/chapters/${chapterId}`, updateData);
    return {
      success: true,
      chapter: response.data.chapter,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to save chapter',
    };
  }
};

/**
 * Delete a chapter from a manuscript
 */
export const deleteStudioChapter = async (chapterId) => {
  try {
    const response = await api.delete(`/studio/chapters/${chapterId}`);
    return {
      success: true,
      remainingChapters: response.data.remainingChapters,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to delete chapter',
    };
  }
};

/**
 * Reorder chapters within a manuscript
 */
export const reorderStudioChapters = async (bookId, chapterIds) => {
  try {
    const response = await api.put(`/studio/books/${bookId}/reorder-chapters`, { chapterIds });
    return {
      success: true,
      chapters: response.data.chapters,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to reorder chapters',
    };
  }
};

/**
 * Publish a manuscript to the public BookHive catalog
 */
export const publishStudioBook = async (bookId) => {
  try {
    const response = await api.post(`/studio/books/${bookId}/publish`);
    return {
      success: true,
      book: response.data.book,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to publish book',
    };
  }
};

/**
 * Unpublish a book (revert to draft)
 */
export const unpublishStudioBook = async (bookId) => {
  try {
    const response = await api.post(`/studio/books/${bookId}/unpublish`);
    return {
      success: true,
      book: response.data.book,
      message: response.data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to unpublish book',
    };
  }
};
