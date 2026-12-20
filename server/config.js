import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';
const rawSecret = process.env.SESSION_SECRET;

if (isProd && (!rawSecret || rawSecret === 'replace-with-a-strong-random-secret-key')) {
  console.warn(
    '[CampusPool] WARNING: SESSION_SECRET is not set to a strong value. Generating an ephemeral secret for this session.'
  );
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  dataDir: path.resolve(process.cwd(), process.env.DATA_DIR || './data'),
  sessionSecret:
    rawSecret && rawSecret !== 'replace-with-a-strong-random-secret-key'
      ? rawSecret
      : crypto.randomBytes(32).toString('hex'),
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  matchTimeWindowMinutes: Number(process.env.MATCH_TIME_WINDOW_MINUTES) || 120,
  matchNearbyRadiusKm: Number(process.env.MATCH_NEARBY_RADIUS_KM) || 5.5,
  tokenTtlMs: 1000 * 60 * 60 * 24 * 7, // 7 days
};
