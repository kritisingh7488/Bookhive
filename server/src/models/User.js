import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false, // Omit from default queries for security
    },
    role: {
      type: String,
      enum: {
        values: ['reader', 'author', 'admin'],
        message: '{VALUE} is not a valid user role',
      },
      default: 'reader',
      index: true,
    },
    profile: {
      displayName: {
        type: String,
        trim: true,
        maxlength: [50, 'Display name cannot exceed 50 characters'],
      },
      bio: {
        type: String,
        trim: true,
        maxlength: [1000, 'Biography cannot exceed 1000 characters'],
        default: '',
      },
      avatarUrl: {
        type: String,
        trim: true,
        default: '',
      },
      website: {
        type: String,
        trim: true,
        default: '',
      },
    },
    followingAuthors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    isBanned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for author's published books
userSchema.virtual('publishedBooks', {
  ref: 'Book',
  localField: '_id',
  foreignField: 'authorId',
});

// Compare password candidate with stored hash
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) {
    throw new Error('passwordHash is not present on the user document');
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const User = mongoose.model('User', userSchema);
export default User;
