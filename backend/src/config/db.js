import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;

export const connectDB = async (uriOverride = null) => {
  const targetUri = uriOverride || env.mongodbUri;

  if (targetUri && !targetUri.includes('<username>')) {
    await mongoose.connect(targetUri);
    return { mode: 'mongodb', uri: targetUri };
  }

  if (env.useInMemoryDbFallback || env.nodeEnv === 'test') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    return { mode: 'in-memory', uri: memUri };
  }

  throw new Error(
    'MONGODB_URI is not configured. Provide a valid MongoDB Atlas URI in .env or enable USE_IN_MEMORY_DB_FALLBACK=true for local development.'
  );
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};
