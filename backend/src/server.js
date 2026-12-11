import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { verifyToken } from './utils/generateToken.js';
import { setSocketIO } from './services/notificationService.js';
import { seedDemoData } from './seed/seed.js';

const startServer = async () => {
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
  console.error('[Startup Error]', err);
  process.exit(1);
});
