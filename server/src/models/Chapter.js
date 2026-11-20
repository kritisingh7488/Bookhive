import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema(
  {
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book reference is required'],
      index: true,
    },
    chapterNumber: {
      type: Number,
      required: [true, 'Chapter number is required'],
      min: [1, 'Chapter number must be at least 1'],
    },
    title: {
      type: String,
      required: [true, 'Chapter title is required'],
      trim: true,
      maxlength: [200, 'Chapter title cannot exceed 200 characters'],
    },
    content: {
      type: String,
      required: [true, 'Chapter content is required'],
    },
    wordCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published'],
        message: '{VALUE} is not a valid chapter status',
      },
      default: 'draft',
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Enforce unique chapter numbering within a single book
chapterSchema.index({ bookId: 1, chapterNumber: 1 }, { unique: true });
chapterSchema.index({ bookId: 1, status: 1 });

// Method to calculate approximate word count from rich text/HTML
chapterSchema.methods.calculateWordCount = function () {
  if (this.content) {
    const plainText = this.content.replace(/<[^>]*>/g, ' ').trim();
    const words = plainText.split(/\s+/).filter(Boolean);
    this.wordCount = words.length;
    return this.wordCount;
  }
  this.wordCount = 0;
  return 0;
};

// Helper to compute approximate word count before validation
chapterSchema.pre('validate', function () {
  this.calculateWordCount();
});

const Chapter = mongoose.model('Chapter', chapterSchema);
export default Chapter;
