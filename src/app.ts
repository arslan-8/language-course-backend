import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env';
import { prisma } from './db/prisma';

import authRoutes from './routes/auth.routes';
import studentsRoutes from './routes/students.routes';
import optionsRoutes from './routes/options.routes';
import adminRoutes from './routes/admin.routes';
import fieldsRoutes from './routes/fields.routes';
import { errorHandler, notFoundHandler } from './middleware/error';

const app = express();

const corsOptions: cors.CorsOptions = {
  origin: env.CORS_ORIGIN === '*' ? '*' : env.CORS_ORIGIN,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(morgan('dev'));

// Health with DB check (optional but useful)
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`; // fast ping
    res.json({ ok: true, db: 'up' });
  } catch {
    res.status(503).json({ ok: false, db: 'down' });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/options', optionsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/fields', fieldsRoutes); // public form fields

// 404 + centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;