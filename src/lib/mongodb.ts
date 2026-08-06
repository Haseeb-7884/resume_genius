import mongoose from 'mongoose';
import dns from 'node:dns/promises';

// Fixes a known Windows-specific issue where Node.js doesn't always use the
// system DNS resolver correctly for SRV record lookups (which is what
// mongodb+srv:// connection strings rely on to find the cluster). Forcing
// public DNS servers here resolves the querySrv ECONNREFUSED error.
dns.setServers(['1.1.1.1', '8.8.8.8']);

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Missing MONGODB_URI environment variable — set it in .env.local');
}

// Serverless functions can spin up a new instance per request, and Next.js
// hot-reloads in development — without caching, either of those would open
// a fresh MongoDB connection every time and exhaust Atlas's connection
// limit. Caching on `global` survives both cold starts (via the promise
// cache) and hot reloads (since `global` persists across them in dev).
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? { conn: null, promise: null };
global.mongooseCache = cached;

export async function dbConnect(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI as string, {
      maxPoolSize: 10,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

export default dbConnect;
