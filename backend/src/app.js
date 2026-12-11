import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { csrfOriginProtection } from './middleware/csrfMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import productRoutes from './routes/productRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import requirementRoutes from './routes/requirementRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import hamperRoutes from './routes/hamperRoutes.js';
import quotationRoutes from './routes/quotationRoutes.js';
import capacityRoutes from './routes/capacityRoutes.js';
import sampleApprovalRoutes from './routes/sampleApprovalRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import inspectionRoutes from './routes/inspectionRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import companyApprovalRoutes from './routes/companyApprovalRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import publicRoutes from './routes/publicRoutes.js';

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy blocked this origin.'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(csrfOriginProtection);
app.use('/api', apiLimiter);

// Serve local upload fallback files cleanly
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'craftconnect-ai-backend',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/products', productRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/hampers', hamperRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/capacity', capacityRoutes);
app.use('/api/sample-approvals', sampleApprovalRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/company-approvals', companyApprovalRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
