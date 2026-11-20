import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book reference is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1 star'],
      max: [5, 'Rating cannot exceed 5 stars'],
    },
    title: {
      type: String,
      trim: true,
      maxlength: [150, 'Review title cannot exceed 150 characters'],
      default: '',
    },
    content: {
      type: String,
      required: [true, 'Review content is required'],
      trim: true,
      minlength: [10, 'Review must be at least 10 characters long'],
      maxlength: [5000, 'Review cannot exceed 5000 characters'],
    },
    containsSpoilers: {
      type: Boolean,
      default: false,
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    likedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Enforce one review per user per book
reviewSchema.index({ bookId: 1, userId: 1 }, { unique: true });
reviewSchema.index({ bookId: 1, rating: -1 });

// Static helper to recalculate average rating on the Book model
reviewSchema.statics.calculateAverageRating = async function (bookId) {
  const stats = await this.aggregate([
    { $match: { bookId } },
    {
      $group: {
        _id: '$bookId',
        ratingCount: { $sum: 1 },
        averageRating: { $avg: '$rating' },
      },
    },
  ]);

  const Book = mongoose.model('Book');
  if (stats.length > 0) {
    await Book.findByIdAndUpdate(bookId, {
      'stats.averageRating': Math.round(stats[0].averageRating * 10) / 10,
      'stats.ratingCount': stats[0].ratingCount,
    });
  } else {
    await Book.findByIdAndUpdate(bookId, {
      'stats.averageRating': 0,
      'stats.ratingCount': 0,
    });
  }
};

// Update book stats after saving review
reviewSchema.post('save', async function () {
  await this.constructor.calculateAverageRating(this.bookId);
});

const Review = mongoose.model('Review', reviewSchema);
export default Review;
