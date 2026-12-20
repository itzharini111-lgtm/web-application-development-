import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { initStore } from './store.js';
import authRoutes from './routes/auth.js';
import rideRoutes from './routes/rides.js';
import bookingRoutes from './routes/bookings.js';
import metaRoutes from './routes/meta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initStore();

const app = express();

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  cors({
    origin: config.isProd ? true : config.corsOrigin,
    credentials: false,
  })
);
app.use(express.json({ limit: '256kb' }));

// API Routes
app.use('/api', metaRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/bookings', bookingRoutes);

// API 404 handler
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built frontend in production (or whenever dist/ exists)
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    error: config.isProd ? 'Something went wrong. Please try again.' : err.message || 'Internal server error.',
  });
});

app.listen(config.port, () => {
  console.log(`CampusPool server running at http://localhost:${config.port} (${config.nodeEnv})`);
});
