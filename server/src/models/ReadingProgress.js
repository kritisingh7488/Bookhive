import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema(
  {
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      required: true,
    },
    chapterNumber: {
      type: Number,
      default: 1,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, 'Bookmark note cannot exceed 300 characters'],
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const readingProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book reference is required'],
      index: true,
    },
    currentChapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      default: null,
    },
    currentChapterNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    currentLocationCfi: {
      type: String,
      trim: true,
      default: '',
    },
    currentChapterTitle: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['want_to_read', 'currently_reading', 'completed', 'dropped'],
        message: '{VALUE} is not a valid reading status',
      },
      default: 'want_to_read',
      index: true,
    },
    progressPercent: {
      type: Number,
      default: 0,
      min: [0, 'Progress percentage cannot be below 0'],
      max: [100, 'Progress percentage cannot exceed 100'],
    },
    isFavorite: {
      type: Boolean,
      default: false,
      index: true,
    },
    isSaved: {
      type: Boolean,
      default: false,
      index: true,
    },
    bookmarks: [bookmarkSchema],
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One progress record per user per book
readingProgressSchema.index({ userId: 1, bookId: 1 }, { unique: true });
readingProgressSchema.index({ userId: 1, status: 1 });

const ReadingProgress = mongoose.model('ReadingProgress', readingProgressSchema);
export default ReadingProgress;
