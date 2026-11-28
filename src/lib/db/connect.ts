import mongoose from 'mongoose';
import { setServers } from 'node:dns';
import { setServers as setPromiseServers } from 'node:dns/promises';

// Work around Windows/Node resolving Atlas SRV records through localhost DNS.
if (process.env.NODE_ENV === 'development') {
  setServers(['8.8.8.8', '1.1.1.1']);
  // MongoDB uses the promise resolver, which has separate DNS configuration.
  setPromiseServers(['8.8.8.8', '1.1.1.1']);
}

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development and reuse connections across serverless route invocations.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

export async function connectToDatabase(): Promise<typeof mongoose | null> {
  if (process.env.NODE_ENV !== 'production' && process.env.ISHARA_DEMO_MODE === '1') return null;
  if (!MONGODB_URI) {
    if (process.env.NODE_ENV === 'production') throw new Error('MONGODB_URI must be configured in production.');
    // If MONGODB_URI is not set yet in local .env, return null gracefully so callers can fallback to mock/in-memory data
    console.warn('⚠️ MONGODB_URI is not set. Operating in fallback data mode.');
    return null;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      console.log('✅ Connected to MongoDB Atlas successfully.');
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('❌ MongoDB connection error:', e);
    throw e;
  }

  return cached.conn;
}
