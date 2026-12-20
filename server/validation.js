export function sanitizeString(value, maxLen = 120) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

export function normalizeKey(value) {
  return sanitizeString(value, 120).toLowerCase();
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function formatPhone(phone) {
  return sanitizeString(String(phone || ''), 24);
}

export function isValidStudentId(studentId) {
  return /^[A-Za-z0-9][A-Za-z0-9\-/_]{3,24}$/.test(String(studentId || '').trim());
}

export function isValidDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return false;
  const parsed = new Date(`${dateStr}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

export function isValidTime(timeStr) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(timeStr || ''));
}

export function parseDepartureDateTime(dateStr, timeStr) {
  if (!isValidDate(dateStr) || !isValidTime(timeStr)) return null;
  const dt = new Date(`${dateStr}T${timeStr}:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function isValidSeatCount(value, min = 1, max = 7) {
  const num = Number(value);
  return Number.isInteger(num) && num >= min && num <= max;
}

export function isValidCost(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 && num <= 10000;
}
