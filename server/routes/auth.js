import { Router } from 'express';
import { createSessionToken, publicStudentView, requireAuth } from '../auth.js';
import { getStudentByUserId, getStudents, nextId, saveStudents } from '../store.js';
import {
  formatPhone,
  isValidPhone,
  isValidStudentId,
  normalizeKey,
  sanitizeString,
} from '../validation.js';

const router = Router();

// Register a new verified student
router.post('/register', (req, res) => {
  const name = sanitizeString(req.body?.name, 80);
  const studentId = sanitizeString(req.body?.studentId, 30).toUpperCase();
  const college = sanitizeString(req.body?.college, 120);
  const phone = formatPhone(req.body?.phone);
  const neighbourhood = sanitizeString(req.body?.neighbourhood, 80);

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!isValidStudentId(studentId)) {
    return res.status(400).json({
      error: 'Student ID must be 4–25 characters using letters, numbers, dashes, or slashes (e.g., CSC2026-108).',
    });
  }
  if (college.length < 3) {
    return res.status(400).json({ error: 'Please select or enter your college name.' });
  }
  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid 10–13 digit phone number.' });
  }
  if (neighbourhood.length < 2) {
    return res.status(400).json({ error: 'Please select or enter your starting neighbourhood.' });
  }

  const students = getStudents();

  if (students.some((s) => normalizeKey(s.studentId) === normalizeKey(studentId))) {
    return res.status(409).json({
      error: 'A student with this Student ID is already registered. Please log in with your User ID.',
    });
  }

  const phoneDigits = phone.replace(/\D/g, '');
  if (students.some((s) => String(s.phone).replace(/\D/g, '') === phoneDigits)) {
    return res.status(409).json({
      error: 'This phone number is already linked to a registered student account.',
    });
  }

  const now = new Date().toISOString();
  const userId = nextId('student');

  const newStudent = {
    userId,
    name,
    studentId,
    college,
    phone,
    neighbourhood,
    verified: true,
    verifiedAt: now,
    createdAt: now,
  };

  students.push(newStudent);
  saveStudents(students);

  const token = createSessionToken(newStudent);
  return res.status(201).json({
    message: `Registration complete! Your unique User ID is ${userId}.`,
    token,
    student: publicStudentView(newStudent, true),
  });
});

// Log in using unique User ID
router.post('/login', (req, res) => {
  const userId = sanitizeString(req.body?.userId, 40).toUpperCase();
  if (!userId) {
    return res.status(400).json({ error: 'Please enter your unique User ID (e.g., STU-1001).' });
  }

  const student = getStudentByUserId(userId);
  if (!student) {
    return res.status(404).json({
      error: `No registered student found with User ID "${userId}". Please check your ID or register first.`,
    });
  }

  if (!student.verified || !student.studentId || !student.college) {
    return res.status(403).json({
      error: 'Student verification is incomplete. Contact campus admin.',
    });
  }

  const token = createSessionToken(student);
  return res.json({
    message: `Welcome back, ${student.name}!`,
    token,
    student: publicStudentView(student, true),
  });
});

// Verify current session & return profile
router.get('/me', requireAuth, (req, res) => {
  res.json({ student: publicStudentView(req.student, true) });
});

// Update profile details (phone / neighbourhood)
router.patch('/me', requireAuth, (req, res) => {
  const students = getStudents();
  const idx = students.findIndex((s) => s.userId === req.student.userId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Student profile not found.' });
  }

  const updates = {};
  if (req.body?.neighbourhood !== undefined) {
    const neighbourhood = sanitizeString(req.body.neighbourhood, 80);
    if (neighbourhood.length < 2) {
      return res.status(400).json({ error: 'Please provide a valid neighbourhood.' });
    }
    updates.neighbourhood = neighbourhood;
  }
  if (req.body?.phone !== undefined) {
    const phone = formatPhone(req.body.phone);
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please enter a valid 10–13 digit phone number.' });
    }
    updates.phone = phone;
  }

  students[idx] = { ...students[idx], ...updates };
  saveStudents(students);

  return res.json({
    message: 'Profile updated successfully.',
    student: publicStudentView(students[idx], true),
  });
});

export default router;
