import { Router } from 'express';
import { COLLEGES, DESTINATIONS, NEIGHBOURHOODS, estimateCo2SavedKg, estimateSoloFare } from '../matching.js';
import { getBookings, getRides, getStudents } from '../store.js';
import { optionalAuth } from '../auth.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'campuspool-api', timestamp: new Date().toISOString() });
});

router.get('/locations', (_req, res) => {
  res.json({
    neighbourhoods: NEIGHBOURHOODS.map(({ name, zone, adjacent }) => ({ name, zone, adjacent })),
    destinations: DESTINATIONS.map(({ name, zone, adjacent }) => ({ name, zone, adjacent })),
    colleges: COLLEGES,
  });
});

router.get('/stats', optionalAuth, (req, res) => {
  const students = getStudents();
  const rides = getRides();
  const bookings = getBookings();

  const activeRides = rides.filter((r) => r.status === 'active');
  const openSeats = activeRides.reduce((sum, r) => sum + Math.max(0, r.availableSeats), 0);
  const acceptedBookings = bookings.filter((b) => b.status === 'accepted');

  let totalCo2SavedKg = 0;
  let totalStudentSavings = 0;

  for (const booking of acceptedBookings) {
    const ride = rides.find((r) => r.rideId === booking.rideId);
    if (!ride) continue;
    totalCo2SavedKg += estimateCo2SavedKg(ride.origin, ride.destination, booking.seatsRequested);
    const soloFare = estimateSoloFare(ride.origin, ride.destination) * booking.seatsRequested;
    totalStudentSavings += Math.max(0, soloFare - booking.totalCost);
  }

  const demoAccounts = students.slice(0, 4).map((s) => ({
    userId: s.userId,
    name: s.name,
    studentId: s.studentId,
    college: s.college,
    neighbourhood: s.neighbourhood,
  }));

  const userStats = req.student
    ? (() => {
        const myBookings = bookings.filter((b) => b.passengerUserId === req.student.userId);
        const myRides = rides.filter((r) => r.driverUserId === req.student.userId);
        const pendingIncoming = bookings.filter(
          (b) => b.driverUserId === req.student.userId && b.status === 'pending'
        ).length;
        const myAccepted = myBookings.filter((b) => b.status === 'accepted');
        const mySavings = myAccepted.reduce((sum, b) => {
          const ride = rides.find((r) => r.rideId === b.rideId);
          if (!ride) return sum;
          return sum + Math.max(0, estimateSoloFare(ride.origin, ride.destination) * b.seatsRequested - b.totalCost);
        }, 0);
        const myCo2 = myAccepted.reduce((sum, b) => {
          const ride = rides.find((r) => r.rideId === b.rideId);
          if (!ride) return sum;
          return sum + estimateCo2SavedKg(ride.origin, ride.destination, b.seatsRequested);
        }, 0);

        return {
          ridesPosted: myRides.length,
          activeRidesPosted: myRides.filter((r) => r.status === 'active').length,
          bookingsMade: myBookings.length,
          pendingIncoming,
          moneySaved: Math.round(mySavings),
          co2SavedKg: Number(myCo2.toFixed(1)),
        };
      })()
    : null;

  res.json({
    platform: {
      verifiedStudents: students.filter((s) => s.verified).length,
      activeRides: activeRides.length,
      openSeats,
      sharedBookings: acceptedBookings.length,
      totalStudentSavings: Math.round(totalStudentSavings),
      totalCo2SavedKg: Number(totalCo2SavedKg.toFixed(1)),
    },
    demoAccounts,
    user: userStats,
  });
});

export default router;
