import express from 'express';
import { getConnectionStatus } from '../config/db.js';

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Check system health, uptime, and API status
 * @access  Public
 */
router.get('/health', (req, res) => {
  const dbStatus = getConnectionStatus();
  
  res.status(200).json({
    status: 'healthy',
    service: 'BookHive API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbStatus.state,
      connected: dbStatus.readyState === 1,
    },
    palette: {
      background: '#FFF8F0',
      primaryAccent: '#641E35',
      secondaryAccent: '#D9A0AD',
      darkText: '#3B2029',
    },
  });
});

export default router;
