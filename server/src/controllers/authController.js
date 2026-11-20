import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { generateToken, setAuthCookie, clearAuthCookie } from '../utils/token.js';
import { validateUsername, validateEmail, validatePassword } from '../utils/validators.js';

/**
 * @route   POST /api/auth/register
 * @desc    Register a new reader account
 * @access  Public (Always creates role: 'reader')
 */
export const register = async (req, res, next) => {
  try {
    const { username, email, password, displayName } = req.body;

    // 1. Payload & format validation
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.valid) {
      return res.status(400).json({ success: false, message: usernameValidation.error });
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return res.status(400).json({ success: false, message: emailValidation.error });
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({ success: false, message: passwordValidation.error });
    }

    // 2. Check for duplicate username
    const existingUsername = await User.findOne({ username: usernameValidation.value });
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: 'This username is already taken. Please choose another.',
      });
    }

    // 3. Check for duplicate email
    const existingEmail = await User.findOne({ email: emailValidation.value });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    // 4. Hash password with bcrypt (salt rounds: 10)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 5. Create user - STRICTLY enforce 'reader' role. Ignore any role provided by client.
    const newUser = await User.create({
      username: usernameValidation.value,
      email: emailValidation.value,
      passwordHash,
      role: 'reader', // Mandatory rule: public registration creates 'reader' accounts only
      profile: {
        displayName: displayName && typeof displayName === 'string' && displayName.trim().length > 0
          ? displayName.trim()
          : usernameValidation.value,
        bio: '',
        avatarUrl: '',
      },
    });

    // 6. Generate JWT and set HttpOnly cookie
    const token = generateToken(newUser._id);
    setAuthCookie(res, token);

    // 7. Return safe user representation (no passwordHash)
    res.status(201).json({
      success: true,
      message: 'Welcome to BookHive! Your reader account has been created.',
      user: {
        _id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        profile: newUser.profile,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and issue JWT cookie
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user and explicitly select passwordHash
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    // Consistent error message to prevent account enumeration
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.isBanned) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact BookHive support.',
      });
    }

    // Verify password with bcrypt
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Generate JWT and set HttpOnly cookie
    const token = generateToken(user._id);
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Welcome back to BookHive!',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile: user.profile,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/logout
 * @desc    Log out current user and clear auth cookie
 * @access  Public
 */
export const logout = (req, res) => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
};

/**
 * @route   GET /api/auth/me
 * @desc    Get currently authenticated user's session profile
 * @access  Private (Authenticated)
 */
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};

/**
 * @route   PUT /api/auth/profile
 * @desc    Update current authenticated user's profile details
 * @access  Private (Authenticated)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { displayName, bio, avatarUrl, website } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    if (!user.profile) {
      user.profile = {};
    }

    if (displayName !== undefined) user.profile.displayName = displayName.trim();
    if (bio !== undefined) user.profile.bio = bio.trim();
    if (avatarUrl !== undefined) user.profile.avatarUrl = avatarUrl.trim();
    if (website !== undefined) user.profile.website = website.trim();

    // Allow user to self-upgrade to author role
    if (req.body.role === 'author' && user.role === 'reader') {
      user.role = 'author';
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile: user.profile,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/become-author
 * @desc    Upgrade current authenticated reader account to author role
 * @access  Private (Authenticated)
 */
export const becomeAuthor = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    if (user.role === 'reader') {
      user.role = 'author';
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: 'Congratulations! Your account has been upgraded to Author.',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile: user.profile,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
