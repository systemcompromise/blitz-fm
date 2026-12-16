import mongoose from 'mongoose';
import { env } from './env.js';

export const DB_NAME = 'fm_app';

export async function connectDb() {
  await mongoose.connect(env.databaseUri, { dbName: DB_NAME, serverSelectionTimeoutMS: 10000 });
  // Pastikan unique index sudah ada sebelum menerima data.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  return mongoose.connection;
}

export function disconnectDb() {
  return mongoose.disconnect();
}
