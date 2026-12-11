import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;

export const connectDB = async (uriOverride = null) => {
  const targetUri = uriOverride || env.mongodbUri;

  if (
    targetUri &&
    !targetUri.includes('<username>') &&
    (uriOverride || env.nodeEnv !== 'test')
  ) {
    await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 10000,
    });
    return { mode: 'mongodb' };
  }

  if (env.useInMemoryDbFallback || env.nodeEnv === 'test') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const instanceOpts = {};
    if (process.platform === 'win32' && fs.existsSync('D:\\')) {
      const dbPath = path.join('D:\\', 'craftconnect-mongoms-tmp', `${Date.now()}-${process.pid}`);
      fs.mkdirSync(dbPath, { recursive: true });
      instanceOpts.dbPath = dbPath;
    }
    memoryServer = await MongoMemoryServer.create({
      instance: instanceOpts,
    });
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    return { mode: 'in-memory' };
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
