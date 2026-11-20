import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
      index: true,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [250, 'Subtitle cannot exceed 250 characters'],
      default: '',
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Null for public domain or external works
      index: true,
    },
    authorName: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [100, 'Author name cannot exceed 100 characters'],
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Book description or synopsis is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    genres: {
      type: [String],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'A book must belong to at least one genre',
      },
      index: true,
    },
    coverImageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    sourceType: {
      type: String,
      enum: {
        values: ['bookhive_original', 'public_domain', 'licensed', 'external_metadata'],
        message: '{VALUE} is not a valid book source type',
      },
      default: 'bookhive_original',
      index: true,
    },
    license: {
      type: String,
      trim: true,
      default: 'All Rights Reserved',
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published', 'unpublished', 'archived'],
        message: '{VALUE} is not a valid book status',
      },
      default: 'draft',
      index: true,
    },
    language: {
      type: String,
      trim: true,
      default: 'en',
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    stats: {
      viewCount: { type: Number, default: 0, min: 0 },
      readCount: { type: Number, default: 0, min: 0 },
      chapterCount: { type: Number, default: 0, min: 0 },
      averageRating: { type: Number, default: 0, min: 0, max: 5 },
      ratingCount: { type: Number, default: 0, min: 0 },
    },
    // Project Gutenberg & External Provenance
    gutenbergId: {
      type: Number,
      index: { unique: true, sparse: true },
    },
    externalId: {
      type: String,
      trim: true,
      index: true,
      default: '',
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    rights: {
      type: String,
      trim: true,
      default: 'Public domain in the USA.',
    },
    subjects: {
      type: [String],
      default: [],
    },
    locc: {
      type: [String],
      default: [],
    },
    bookshelves: {
      type: [String],
      default: [],
    },
    formats: [
      {
        formatType: {
          type: String,
          enum: ['epub', 'epub_images', 'html', 'txt', 'rdf', 'cover_image'],
        },
        mimeType: { type: String, trim: true },
        sourceUrl: { type: String, trim: true },
        localPath: { type: String, trim: true },
        fileSize: { type: Number, default: 0 },
        downloadedAt: { type: Date, default: null },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound text index for title, description, and author search
bookSchema.index(
  { title: 'text', authorName: 'text', description: 'text' },
  { weights: { title: 10, authorName: 5, description: 1 }, name: 'BookTextSearchIndex' }
);

// Compound index for catalog discovery by genre and publication status
bookSchema.index({ status: 1, genres: 1 });
bookSchema.index({ authorId: 1, status: 1 });

// Virtual populate for chapters
bookSchema.virtual('chapters', {
  ref: 'Chapter',
  localField: '_id',
  foreignField: 'bookId',
});

// Virtual populate for reviews
bookSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'bookId',
});

const Book = mongoose.model('Book', bookSchema);
export default Book;
