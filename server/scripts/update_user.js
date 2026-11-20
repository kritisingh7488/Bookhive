import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';

dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const hash = await bcrypt.hash('Password123!', 10);
  const res = await User.updateOne({ email: 'clara@bookhive.com' }, { $set: { passwordHash: hash } });
  console.log('Updated Clara password:', res);
  await mongoose.disconnect();
}

run().catch(console.error);
