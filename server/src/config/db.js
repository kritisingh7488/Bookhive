import mongoose from 'mongoose';

/**
 * MongoDB Connection Manager with Event Listeners and Graceful Shutdown
 */

let isConnected = false;

export const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!uri) {
    const errorMsg = 'MONGODB_URI environment variable is missing or empty. Please configure your MongoDB Atlas connection string.';
    console.error(`❌ Database Configuration Error: ${errorMsg}`);
    throw new Error(errorMsg);
  }

  try {
    const options = {
      serverSelectionTimeoutMS: 10000, // Timeout after 10s if Atlas is unreachable
      autoIndex: true,                 // Build indexes in development
    };

    const conn = await mongoose.connect(uri, options);
    isConnected = true;

    console.log(`📦 MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    isConnected = false;
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    throw error;
  }
};

export const disconnectDB = async () => {
  if (isConnected || mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    console.log('🔌 MongoDB Disconnected gracefully.');
  }
};

export const getConnectionStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};

// Mongoose connection event listeners
mongoose.connection.on('connected', () => {
  console.log('📡 Mongoose connection established.');
});

mongoose.connection.on('error', (err) => {
  console.error(`⚠️ Mongoose connection error: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.log('📡 Mongoose connection disconnected.');
});

// Process termination hooks
process.on('SIGINT', async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('Mongoose connection closed due to application termination (SIGINT).');
  }
});
