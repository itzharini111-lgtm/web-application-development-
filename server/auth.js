import crypto from 'node:crypto';
import { config } from './config.js';
import { getStudentByUserId } from './store.js';

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(payloadB64) {
  return crypto
    .createHmac('sha256', config.sessionSecret)
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(student) {
  const payload = {
    sub: student.userId,
    sid: student.studentId,
    iat: Date.now(),
    exp: Date.now() + config.tokenTtlMs,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, providedSig] = parts;
  const expectedSig = sign(payloadB64);

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  const payload = verifySessionToken(token);

  if (!payload) {
    return res.status(401).json({
      error: 'Authentication required. Please log in with your registered User ID.',
    });
  }

  const student = getStudentByUserId(payload.sub);
  if (!student) {
    return res.status(401).json({
      error: 'Student account not found. Please register or log in again.',
    });
  }

  if (!student.verified || !student.studentId || !student.college) {
    return res.status(403).json({
      error: 'Student verification is required to access the carpool board.',
    });
  }

  req.student = student;
  return next();
}

export function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  const payload = verifySessionToken(token);
  if (payload) {
    const student = getStudentByUserId(payload.sub);
    if (student && student.verified) {
      req.student = student;
    }
  }
  return next();
}

export function publicStudentView(student, includePhone = false) {
  if (!student) return null;
  const view = {
    userId: student.userId,
    name: student.name,
    studentId: student.studentId,
    college: student.college,
    neighbourhood: student.neighbourhood,
    verified: Boolean(student.verified),
    verifiedAt: student.verifiedAt,
    createdAt: student.createdAt,
  };
  if (includePhone) {
    view.phone = student.phone;
  }
  return view;
}
