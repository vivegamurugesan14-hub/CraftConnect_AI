import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { verifyToken } from './utils/generateToken.js';
import { setSocketIO } from './services/notificationService.js';
import { seedDemoData } from './seed/seed.js';

const validateProductionConfig = () => {
  if (env.nodeEnv !== 'production') return;

  const invalidVariables = [];
  if (!env.mongodbUri || env.mongodbUri.includes('<username>')) {
    invalidVariables.push('MONGODB_URI');
  }
  if (env.jwtSecret.length < 32) {
    invalidVariables.push('JWT_SECRET (minimum 32 characters)');
  }
  if (env.corsOrigins.length === 0 || env.corsOrigins.includes('*')) {
    invalidVariables.push('CORS_ORIGIN (explicit frontend origin required)');
  }
  if (env.useInMemoryDbFallback) {
    invalidVariables.push('USE_IN_MEMORY_DB_FALLBACK must be false');
  }
  if (!env.geminiApiKey) {
    invalidVariables.push('GEMINI_API_KEY');
  }
  if (!env.cloudinaryCloudName || !env.cloudinaryApiKey || !env.cloudinaryApiSecret) {
    invalidVariables.push('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET');
  }

  if (invalidVariables.length > 0) {
    const error = new Error(`Invalid production configuration: ${invalidVariables.join(', ')}`);
    error.name = 'ProductionConfigurationError';
    throw error;
  }
};

const startServer = async () => {
  validateProductionConfig();

  const dbInfo = await connectDB();
  console.log(`[DB] Connected (${dbInfo.mode})`);

  if (dbInfo.mode === 'in-memory' && env.nodeEnv === 'development') {
    const summary = await seedDemoData({ clearExisting: false });
    console.log('[Seed] Populated in-memory development demo data:', summary);
  }

  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.cookie
          ?.split(';')
          .find((c) => c.trim().startsWith('craftconnect_token='))
          ?.split('=')[1];

      if (!token) return next();
      const decoded = verifyToken(token);
      socket.userId = decoded.userId;
      return next();
    } catch {
      return next();
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${String(socket.userId)}`);
    }
  });

  setSocketIO(io);

  server.listen(env.port, () => {
    console.log(`[Server] CraftConnect AI backend running on port ${env.port} (${env.nodeEnv})`);
  });
};

startServer().catch((err) => {
  if (env.nodeEnv === 'production') {
    if (err.name === 'ProductionConfigurationError') {
      console.error('[Startup Error]', err.message);
    } else {
      console.error('[Startup Error] Backend failed during startup; check configuration and database availability.');
    }
  } else {
    console.error('[Startup Error]', err);
  }
  process.exit(1);
});
