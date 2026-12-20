import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const FILES = {
  students: path.join(config.dataDir, 'students.json'),
  rides: path.join(config.dataDir, 'rides.json'),
  bookings: path.join(config.dataDir, 'bookings.json'),
  counters: path.join(config.dataDir, 'counters.json'),
};

function ensureDir() {
  if (!fs.existsSync(config.dataDir)) {
    fs.mkdirSync(config.dataDir, { recursive: true });
  }
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[Store] Failed reading ${filePath}:`, err.message);
    return fallback;
  }
}

function writeJsonAtomic(filePath, data) {
  ensureDir();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function isoDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSeedData() {
  const now = new Date().toISOString();
  const today = isoDateOffset(0);
  const tomorrow = isoDateOffset(1);
  const inTwoDays = isoDateOffset(2);
  const threeDaysAgo = isoDateOffset(-3);
  const fiveDaysAgo = isoDateOffset(-5);

  const students = [
    {
      userId: 'STU-1001',
      name: 'Aarav Sharma',
      studentId: 'ENG2026-014',
      college: 'National Institute of Engineering & Tech',
      phone: '+91 98450 11223',
      neighbourhood: 'Indiranagar',
      verified: true,
      verifiedAt: now,
      createdAt: now,
    },
    {
      userId: 'STU-1002',
      name: 'Meera Nair',
      studentId: 'CSC2026-082',
      college: 'City University School of Computing',
      phone: '+91 98801 44556',
      neighbourhood: 'Koramangala',
      verified: true,
      verifiedAt: now,
      createdAt: now,
    },
    {
      userId: 'STU-1003',
      name: 'Rohan Verma',
      studentId: 'MEC2025-119',
      college: 'National Institute of Engineering & Tech',
      phone: '+91 97402 77889',
      neighbourhood: 'Domlur',
      verified: true,
      verifiedAt: now,
      createdAt: now,
    },
    {
      userId: 'STU-1004',
      name: 'Ananya Iyer',
      studentId: 'DES2026-031',
      college: 'Institute of Design & Architecture',
      phone: '+91 99003 33445',
      neighbourhood: 'HSR Layout',
      verified: true,
      verifiedAt: now,
      createdAt: now,
    },
    {
      userId: 'STU-1005',
      name: 'Karthik Reddy',
      studentId: 'SCI2025-204',
      college: 'Metro College of Science & Commerce',
      phone: '+91 96114 55667',
      neighbourhood: 'BTM Layout',
      verified: true,
      verifiedAt: now,
      createdAt: now,
    },
    {
      userId: 'STU-1006',
      name: 'Priya Menon',
      studentId: 'CSC2026-147',
      college: 'City University School of Computing',
      phone: '+91 98445 66778',
      neighbourhood: 'Malleshwaram',
      verified: true,
      verifiedAt: now,
      createdAt: now,
    },
  ];

  const rides = [
    {
      rideId: 'RID-2001',
      driverUserId: 'STU-1001',
      origin: 'Indiranagar',
      destination: 'Main Campus North Gate',
      departureDate: tomorrow,
      departureTime: '08:30',
      totalSeats: 3,
      availableSeats: 2,
      costMode: 'per_passenger',
      totalCost: 180,
      costPerPassenger: 60,
      vehicle: 'Hyundai i20 (KA-03-MN-4421)',
      pickupNote: '100ft Road Metro Pillar 78',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2002',
      driverUserId: 'STU-1002',
      origin: 'Koramangala',
      destination: 'Engineering Block',
      departureDate: tomorrow,
      departureTime: '08:45',
      totalSeats: 4,
      availableSeats: 3,
      costMode: 'split_equal',
      totalCost: 240,
      costPerPassenger: 60,
      vehicle: 'Maruti Swift (KA-01-HG-9102)',
      pickupNote: 'Sony World Signal Bus Bay',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2003',
      driverUserId: 'STU-1003',
      origin: 'Domlur',
      destination: 'Central Library',
      departureDate: tomorrow,
      departureTime: '09:00',
      totalSeats: 2,
      availableSeats: 2,
      costMode: 'per_passenger',
      totalCost: 100,
      costPerPassenger: 50,
      vehicle: 'Honda Activa 6G / Car share (KA-05-KL-2218)',
      pickupNote: 'Domlur Flyover Service Road',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2004',
      driverUserId: 'STU-1004',
      origin: 'HSR Layout',
      destination: 'Innovation Lab Park',
      departureDate: tomorrow,
      departureTime: '09:15',
      totalSeats: 3,
      availableSeats: 2,
      costMode: 'per_passenger',
      totalCost: 210,
      costPerPassenger: 70,
      vehicle: 'Tata Nexon EV (KA-01-EV-3056)',
      pickupNote: 'BDA Complex Main Gate',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2005',
      driverUserId: 'STU-1006',
      origin: 'Malleshwaram',
      destination: 'Science & Research Wing',
      departureDate: inTwoDays,
      departureTime: '08:15',
      totalSeats: 3,
      availableSeats: 3,
      costMode: 'per_passenger',
      totalCost: 135,
      costPerPassenger: 45,
      vehicle: 'Honda Jazz (KA-04-MJ-7781)',
      pickupNote: '8th Cross Sampige Road',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2006',
      driverUserId: 'STU-1005',
      origin: 'BTM Layout',
      destination: 'Student Hostel Complex',
      departureDate: today,
      departureTime: '18:00',
      totalSeats: 3,
      availableSeats: 2,
      costMode: 'per_passenger',
      totalCost: 165,
      costPerPassenger: 55,
      vehicle: 'Volkswagen Polo (KA-05-BT-6044)',
      pickupNote: 'Udupi Garden Signal',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2007',
      driverUserId: 'STU-1001',
      origin: 'Indiranagar',
      destination: 'City Metro Junction',
      departureDate: threeDaysAgo,
      departureTime: '17:30',
      totalSeats: 3,
      availableSeats: 1,
      costMode: 'per_passenger',
      totalCost: 120,
      costPerPassenger: 40,
      vehicle: 'Hyundai i20 (KA-03-MN-4421)',
      pickupNote: 'CMH Road Entrance',
      status: 'completed',
      createdAt: now,
      updatedAt: now,
    },
    {
      rideId: 'RID-2008',
      driverUserId: 'STU-1002',
      origin: 'Koramangala',
      destination: 'Main Campus North Gate',
      departureDate: fiveDaysAgo,
      departureTime: '08:30',
      totalSeats: 3,
      availableSeats: 2,
      costMode: 'per_passenger',
      totalCost: 165,
      costPerPassenger: 55,
      vehicle: 'Maruti Swift (KA-01-HG-9102)',
      pickupNote: 'Forum Mall South Gate',
      status: 'completed',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const bookings = [
    {
      bookingId: 'BKG-2026-0001',
      rideId: 'RID-2001',
      passengerUserId: 'STU-1003',
      driverUserId: 'STU-1001',
      seatsRequested: 1,
      costPerPassenger: 60,
      totalCost: 60,
      note: 'Can meet right beside the metro exit stairs.',
      status: 'accepted',
      createdAt: now,
      updatedAt: now,
    },
    {
      bookingId: 'BKG-2026-0002',
      rideId: 'RID-2001',
      passengerUserId: 'STU-1002',
      driverUserId: 'STU-1001',
      seatsRequested: 1,
      costPerPassenger: 60,
      totalCost: 60,
      note: 'Heading to CS lab, happy to share tolls if any.',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      bookingId: 'BKG-2026-0003',
      rideId: 'RID-2002',
      passengerUserId: 'STU-1005',
      driverUserId: 'STU-1002',
      seatsRequested: 1,
      costPerPassenger: 60,
      totalCost: 60,
      note: 'On the way from BTM, will reach Sony World by 8:40.',
      status: 'accepted',
      createdAt: now,
      updatedAt: now,
    },
    {
      bookingId: 'BKG-2026-0004',
      rideId: 'RID-2004',
      passengerUserId: 'STU-1001',
      driverUserId: 'STU-1004',
      seatsRequested: 1,
      costPerPassenger: 70,
      totalCost: 70,
      note: 'Morning hackathon meetup at Innovation Lab.',
      status: 'accepted',
      createdAt: now,
      updatedAt: now,
    },
    {
      bookingId: 'BKG-2026-0005',
      rideId: 'RID-2007',
      passengerUserId: 'STU-1004',
      driverUserId: 'STU-1001',
      seatsRequested: 2,
      costPerPassenger: 40,
      totalCost: 80,
      note: 'Me and a classmate heading to Metro Junction.',
      status: 'accepted',
      createdAt: now,
      updatedAt: now,
    },
    {
      bookingId: 'BKG-2026-0006',
      rideId: 'RID-2008',
      passengerUserId: 'STU-1001',
      driverUserId: 'STU-1002',
      seatsRequested: 1,
      costPerPassenger: 55,
      totalCost: 55,
      note: 'Regular morning commute.',
      status: 'accepted',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const counters = {
    student: 1006,
    ride: 2008,
    booking: 6,
  };

  return { students, rides, bookings, counters };
}

export function initStore() {
  ensureDir();
  if (!fs.existsSync(FILES.students) || !fs.existsSync(FILES.rides) || !fs.existsSync(FILES.bookings)) {
    const seed = buildSeedData();
    writeJsonAtomic(FILES.students, seed.students);
    writeJsonAtomic(FILES.rides, seed.rides);
    writeJsonAtomic(FILES.bookings, seed.bookings);
    writeJsonAtomic(FILES.counters, seed.counters);
  }
}

export function getStudents() {
  return readJson(FILES.students, []);
}

export function saveStudents(students) {
  writeJsonAtomic(FILES.students, students);
}

export function getStudentByUserId(userId) {
  const needle = String(userId || '').trim().toUpperCase();
  return getStudents().find((s) => s.userId.toUpperCase() === needle) || null;
}

export function getRides() {
  return readJson(FILES.rides, []);
}

export function saveRides(rides) {
  writeJsonAtomic(FILES.rides, rides);
}

export function getRideById(rideId) {
  const needle = String(rideId || '').trim().toUpperCase();
  return getRides().find((r) => r.rideId.toUpperCase() === needle) || null;
}

export function getBookings() {
  return readJson(FILES.bookings, []);
}

export function saveBookings(bookings) {
  writeJsonAtomic(FILES.bookings, bookings);
}

export function getBookingById(bookingId) {
  const needle = String(bookingId || '').trim().toUpperCase();
  return getBookings().find((b) => b.bookingId.toUpperCase() === needle) || null;
}

export function nextId(kind) {
  const counters = readJson(FILES.counters, { student: 1000, ride: 2000, booking: 0 });
  counters[kind] = (counters[kind] || 0) + 1;
  writeJsonAtomic(FILES.counters, counters);

  if (kind === 'student') return `STU-${counters[kind]}`;
  if (kind === 'ride') return `RID-${counters[kind]}`;
  if (kind === 'booking') return `BKG-2026-${String(counters[kind]).padStart(4, '0')}`;
  return `${kind.toUpperCase()}-${counters[kind]}`;
}
