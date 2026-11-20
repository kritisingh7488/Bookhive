import express from 'express';
import { register, login, logout, getMe, updateProfile, becomeAuthor } from '../controllers/authController.js';
import { authenticateUser } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { loginRateLimiter, registerRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/register', registerRateLimiter, register);
router.post('/login', loginRateLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticateUser, getMe);
router.put('/profile', authenticateUser, updateProfile);
router.post('/become-author', authenticateUser, becomeAuthor);

// Role verification test routes (used in test suite and permissions checks)
router.get('/author-only', authenticateUser, authorizeRoles('author', 'admin'), (req, res) => {
  res.status(200).json({ success: true, message: 'Author resource accessed successfully' });
});

router.get('/admin-only', authenticateUser, authorizeRoles('admin'), (req, res) => {
  res.status(200).json({ success: true, message: 'Admin resource accessed successfully' });
});

export default router;
