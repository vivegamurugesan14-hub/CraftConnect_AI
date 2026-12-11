import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

const parseOrigins = (value) => {
  if (!value) return nodeEnv === 'production' ? [] : ['http://localhost:5173'];
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || process.env.MONGO_URI || '',
  useInMemoryDbFallback: process.env.USE_IN_MEMORY_DB_FALLBACK === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (nodeEnv === 'test'
      ? 'craftconnect-test-jwt-secret-key-do-not-use-in-prod'
      : nodeEnv === 'production'
        ? ''
        : 'craftconnect-dev-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || nodeEnv === 'production',
  clientUrl: (process.env.CLIENT_URL || (nodeEnv === 'production' ? '' : 'http://localhost:5173')).replace(/\/+$/, ''),
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN || process.env.CLIENT_URL),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  mlServiceUrl: process.env.ML_SERVICE_URL || (nodeEnv === 'production' ? '' : 'http://localhost:8000'),
  mlServiceTimeoutMs: Number(process.env.ML_SERVICE_TIMEOUT_MS) || 8000,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  initialAdminName: process.env.INITIAL_ADMIN_NAME || 'Platform Administrator',
  initialAdminEmail: process.env.INITIAL_ADMIN_EMAIL || '',
  initialAdminPassword: process.env.INITIAL_ADMIN_PASSWORD || '',
};

export default env;
