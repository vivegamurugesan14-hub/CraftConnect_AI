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
    invalidVariables.push('MONGODB_URI (or MONGO_URI)');
  }
  if (env.jwtSecret.length < 32) {
    invalidVariables.push('JWT_SECRET (minimum 32 characters)');
  }
  if (env.useInMemoryDbFallback) {
    invalidVariables.push('USE_IN_MEMORY_DB_FALLBACK must be false');
  }

  if (env.corsOrigins.length === 0 || env.corsOrigins.includes('*')) {
    console.warn(
      '[Config Warning] CORS_ORIGIN / CLIENT_URL is not set with an explicit frontend URL; cross-origin browser requests will be blocked until configured.'
    );
  }
  if (!env.geminiApiKey) {
    console.warn('[Config Warning] GEMINI_API_KEY is not set; AI endpoints will use deterministic fallback.');
  }
  if (!env.cloudinaryCloudName || !env.cloudinaryApiKey || !env.cloudinaryApiSecret) {
    console.warn('[Config Warning] Cloudinary credentials are not set; uploads will use ephemeral local storage.');
  }

  if (invalidVariables.length > 0) {
    const error = new Error(`Invalid production configuration: ${invalidVariables.join(', ')}`);
    error.name = 'ProductionConfigurationError';
    throw error;
  }
};

let startupOperation = 'module initialization';

const redactStartupDetails = (value) => {
  let details = String(value ?? '');
  const secrets = [
    env.mongodbUri,
    env.jwtSecret,
    env.geminiApiKey,
    env.cloudinaryApiKey,
    env.cloudinaryApiSecret,
  ].filter(Boolean);

  details = details.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED_MONGODB_URI]');
  for (const secret of secrets) {
    details = details.split(secret).join('[REDACTED]');
  }
  return details;
};

const startServer = async () => {
  console.log(`[Startup] 1/4 Validating configuration (${env.nodeEnv})...`);
  startupOperation = 'production configuration validation';
  validateProductionConfig();

  console.log('[Startup] 2/4 Connecting to MongoDB...');
  startupOperation = 'MongoDB connection';
  const dbInfo = await connectDB();
  console.log(`[DB] Connected (${dbInfo.mode})`);

  if (dbInfo.mode === 'in-memory' && env.nodeEnv === 'development') {
    startupOperation = 'development seed initialization';
    const summary = await seedDemoData({ clearExisting: false });
    console.log('[Seed] Populated in-memory development demo data:', summary);
  }

  console.log('[Startup] 3/4 Initializing HTTP and Socket.IO server...');
  startupOperation = 'HTTP and Socket.IO server initialization';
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

  console.log(`[Startup] 4/4 Binding HTTP server to port ${env.port}...`);
  startupOperation = 'HTTP server listen';
  await new Promise((resolve, reject) => {
    const onError = (error) => {
      server.removeListener('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      resolve();
    };

    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(env.port);
  });

  console.log(`[Server] CraftConnect AI backend running on port ${env.port} (${env.nodeEnv})`);
};

startServer().catch((err) => {
  const safeName = redactStartupDetails(err?.name || 'Error');
  const safeMessage = redactStartupDetails(err?.message || err);
  const safeStack = err?.stack ? redactStartupDetails(err.stack) : '';
  console.error(`[Startup Error] Failed during "${startupOperation}": ${safeName}: ${safeMessage}`);
  if (safeStack) {
    console.error(safeStack);
  }
  process.exitCode = 1;
});
