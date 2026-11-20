import test from 'node:test';
import assert from 'node:assert';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, disconnectDB, getConnectionStatus } from '../src/config/db.js';

dotenv.config();

test('MongoDB Atlas Live Connection', async (t) => {
  await t.test('should connect to MongoDB Atlas and ping database successfully', async () => {
    assert.ok(process.env.MONGODB_URI, 'MONGODB_URI environment variable should be present');
    
    const conn = await connectDB();
    assert.ok(conn, 'Mongoose connection object should be returned');
    
    const status = getConnectionStatus();
    assert.strictEqual(status.state, 'connected');
    assert.strictEqual(status.readyState, 1);
    
    // Ping MongoDB cluster
    const admin = mongoose.connection.db.admin();
    const pingResult = await admin.ping();
    assert.strictEqual(pingResult.ok, 1, 'MongoDB Atlas admin ping should return ok: 1');
    
    await disconnectDB();
    const statusAfter = getConnectionStatus();
    assert.strictEqual(statusAfter.state, 'disconnected');
  });
});
