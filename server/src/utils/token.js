import jwt from 'jsonwebtoken';

const DEFAULT_SECRET = 'bookhive_secure_fallback_jwt_secret_key_minimum_32_characters';

/**
 * Generate a signed JWT for a given user ID
 */
export const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET || DEFAULT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: userId }, secret, { expiresIn });
};

/**
 * Verify a JWT string
 */
export const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET || DEFAULT_SECRET;
  return jwt.verify(token, secret);
};

/**
 * Set the authentication JWT in a secure HttpOnly cookie
 */
export const setAuthCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('token', token, {
    httpOnly: true,                                       // Prevent JavaScript access (XSS mitigation)
    secure: isProduction,                                 // HTTPS only in production
    sameSite: isProduction ? 'none' : 'lax',              // Lax for local dev, None for cross-site prod
    maxAge: 7 * 24 * 60 * 60 * 1000,                     // 7 days in milliseconds
    path: '/',
  });
};

/**
 * Clear the authentication cookie upon logout
 */
export const clearAuthCookie = (res) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('token', '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    expires: new Date(0),                                 // Expire immediately
    path: '/',
  });
};
