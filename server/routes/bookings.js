import { Router } from 'express';
import { publicStudentView, requireAuth } from '../auth.js';
import { estimateSoloFare } from '../matching.js';
import {
  getBookings,
  getRideById,
  getRides,
  getStudentByUserId,
  nextId,
  saveBookings,
  saveRides,
} from '../store.js';
import { isValidSeatCount, sanitizeString } from '../validation.js';

const router = Router();

function recalculateRideCostAndSeats(ride, bookings) {
  const acceptedSeats = bookings
    .filter((b) => b.rideId === ride.rideId && b.status === 'accepted')
    .reduce((sum, b) => sum + b.seatsRequested, 0);

  const availableSeats = Math.max(0, ride.totalSeats - acceptedSeats);
  const costPerPassenger =
    ride.costMode === 'split_equal'
      ? Math.round(ride.totalCost / (1 + acceptedSeats))
      : ride.costPerPassenger;

  return {
    ...ride,
    availableSeats,
    costPerPassenger,
    updatedAt: new Date().toISOString(),
  };
}

function hydrateBooking(booking, currentUserId, rides) {
  const ride = rides.find((r) => r.rideId === booking.rideId) || null;
  const driver = getStudentByUserId(booking.driverUserId);
  const passenger = getStudentByUserId(booking.passengerUserId);
  const revealPhone =
    booking.status === 'accepted' ||
    (currentUserId === booking.driverUserId && booking.status === 'pending');

  const soloFareEstimate = ride
    ? estimateSoloFare(ride.origin, ride.destination) * booking.seatsRequested
    : 0;
  const savings = Math.max(0, soloFareEstimate - booking.totalCost);

  return {
    ...booking,
    savings,
    role: currentUserId === booking.driverUserId ? 'driver' : 'passenger',
    ride: ride
      ? {
          rideId: ride.rideId,
          origin: ride.origin,
          destination: ride.destination,
          departureDate: ride.departureDate,
          departureTime: ride.departureTime,
          vehicle: ride.vehicle,
          pickupNote: ride.pickupNote,
          status: ride.status,
          availableSeats: ride.availableSeats,
          totalSeats: ride.totalSeats,
          costMode: ride.costMode,
          costPerPassenger: ride.costPerPassenger,
        }
      : null,
    driver: publicStudentView(driver, revealPhone && currentUserId === booking.passengerUserId),
    passenger: publicStudentView(passenger, revealPhone && currentUserId === booking.driverUserId),
  };
}

// Get booking history (both passenger & driver views, categorized)
router.get('/history', requireAuth, (req, res) => {
  const rides = getRides();
  const bookings = getBookings();
  const uid = req.student.userId;

  const relevant = bookings
    .filter((b) => b.passengerUserId === uid || b.driverUserId === uid)
    .map((b) => hydrateBooking(b, uid, rides))
    .sort((a, b) => {
      const ka = a.ride ? `${a.ride.departureDate}T${a.ride.departureTime}` : a.createdAt;
      const kb = b.ride ? `${b.ride.departureDate}T${b.ride.departureTime}` : b.createdAt;
      return kb.localeCompare(ka);
    });

  const today = new Date().toISOString().slice(0, 10);

  const upcoming = relevant.filter(
    (b) =>
      b.status === 'accepted' &&
      b.ride &&
      b.ride.status === 'active' &&
      b.ride.departureDate >= today
  );
  const pending = relevant.filter((b) => b.status === 'pending' && b.ride?.status === 'active');
  const past = relevant.filter(
    (b) =>
      b.status === 'accepted' &&
      b.ride &&
      (b.ride.status === 'completed' || b.ride.departureDate < today)
  );
  const cancelled = relevant.filter(
    (b) => b.status === 'cancelled' || b.status === 'rejected'
  );

  return res.json({
    counts: {
      all: relevant.length,
      upcoming: upcoming.length,
      pending: pending.length,
      past: past.length,
      cancelled: cancelled.length,
    },
    upcoming,
    pending,
    past,
    cancelled,
    all: relevant,
  });
});

// Request seats on a ride
router.post('/', requireAuth, (req, res) => {
  const rideId = sanitizeString(req.body?.rideId, 30).toUpperCase();
  const seatsRequested = Number(req.body?.seatsRequested ?? 1);
  const note = sanitizeString(req.body?.note || '', 180);

  if (!rideId) {
    return res.status(400).json({ error: 'Ride ID is required.' });
  }
  if (!isValidSeatCount(seatsRequested, 1, 7)) {
    return res.status(400).json({ error: 'Requested seats must be a whole number between 1 and 7.' });
  }

  const ride = getRideById(rideId);
  if (!ride) {
    return res.status(404).json({ error: 'Ride not found.' });
  }
  if (ride.status !== 'active') {
    return res.status(400).json({ error: `Cannot book a ${ride.status} ride.` });
  }
  if (ride.driverUserId === req.student.userId) {
    return res.status(400).json({ error: 'You cannot request a seat on your own ride.' });
  }
  if (seatsRequested > ride.availableSeats) {
    return res.status(409).json({
      error: `Only ${ride.availableSeats} seat(s) currently available on this ride.`,
    });
  }

  const bookings = getBookings();
  const duplicate = bookings.find(
    (b) =>
      b.rideId === ride.rideId &&
      b.passengerUserId === req.student.userId &&
      ['pending', 'accepted'].includes(b.status)
  );
  if (duplicate) {
    return res.status(409).json({
      error: `You already have an active (${duplicate.status}) booking (${duplicate.bookingId}) on this ride.`,
    });
  }

  const now = new Date().toISOString();
  const bookingId = nextId('booking');
  const costPerPassenger = ride.costPerPassenger;
  const newBooking = {
    bookingId,
    rideId: ride.rideId,
    passengerUserId: req.student.userId,
    driverUserId: ride.driverUserId,
    seatsRequested,
    costPerPassenger,
    totalCost: costPerPassenger * seatsRequested,
    note,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  bookings.push(newBooking);
  saveBookings(bookings);

  return res.status(201).json({
    message: `Booking request ${bookingId} sent to the driver!`,
    booking: hydrateBooking(newBooking, req.student.userId, getRides()),
  });
});

// Driver accepts or rejects a booking request
router.patch('/:bookingId/respond', requireAuth, (req, res) => {
  const decision = sanitizeString(req.body?.decision, 20).toLowerCase();
  if (!['accept', 'reject'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "accept" or "reject".' });
  }

  const bookings = getBookings();
  const bIdx = bookings.findIndex(
    (b) => b.bookingId.toUpperCase() === req.params.bookingId.toUpperCase()
  );
  if (bIdx === -1) {
    return res.status(404).json({ error: 'Booking request not found.' });
  }

  const booking = bookings[bIdx];
  if (booking.driverUserId !== req.student.userId) {
    return res.status(403).json({ error: 'Only the driver of this ride can accept or reject requests.' });
  }
  if (booking.status !== 'pending') {
    return res.status(400).json({ error: `This booking has already been ${booking.status}.` });
  }

  const rides = getRides();
  const rIdx = rides.findIndex((r) => r.rideId === booking.rideId);
  if (rIdx === -1 || rides[rIdx].status !== 'active') {
    return res.status(400).json({ error: 'Associated ride is no longer active.' });
  }

  const ride = rides[rIdx];
  const now = new Date().toISOString();

  if (decision === 'accept') {
    if (booking.seatsRequested > ride.availableSeats) {
      return res.status(409).json({
        error: `Not enough seats left (${ride.availableSeats} available, ${booking.seatsRequested} requested).`,
      });
    }
    bookings[bIdx] = { ...booking, status: 'accepted', updatedAt: now };
    rides[rIdx] = recalculateRideCostAndSeats(ride, bookings);

    // Sync split-cost passenger booking amounts when split_equal mode is active
    if (rides[rIdx].costMode === 'split_equal') {
      const updatedPer = rides[rIdx].costPerPassenger;
      for (let i = 0; i < bookings.length; i += 1) {
        if (bookings[i].rideId === ride.rideId && bookings[i].status === 'accepted') {
          bookings[i] = {
            ...bookings[i],
            costPerPassenger: updatedPer,
            totalCost: updatedPer * bookings[i].seatsRequested,
          };
        }
      }
    }

    saveBookings(bookings);
    saveRides(rides);

    return res.json({
      message: `Booking ${booking.bookingId} accepted! ${rides[rIdx].availableSeats} seat(s) remaining.`,
      booking: hydrateBooking(bookings[bIdx], req.student.userId, rides),
      ride: rides[rIdx],
    });
  }

  bookings[bIdx] = { ...booking, status: 'rejected', updatedAt: now };
  saveBookings(bookings);

  return res.json({
    message: `Booking ${booking.bookingId} rejected.`,
    booking: hydrateBooking(bookings[bIdx], req.student.userId, rides),
  });
});

// Passenger or driver cancels a booking (automatically restores seats if accepted)
router.post('/:bookingId/cancel', requireAuth, (req, res) => {
  const bookings = getBookings();
  const bIdx = bookings.findIndex(
    (b) => b.bookingId.toUpperCase() === req.params.bookingId.toUpperCase()
  );
  if (bIdx === -1) {
    return res.status(404).json({ error: 'Booking not found.' });
  }

  const booking = bookings[bIdx];
  const isPassenger = booking.passengerUserId === req.student.userId;
  const isDriver = booking.driverUserId === req.student.userId;
  if (!isPassenger && !isDriver) {
    return res.status(403).json({ error: 'You are not authorized to cancel this booking.' });
  }
  if (!['pending', 'accepted'].includes(booking.status)) {
    return res.status(400).json({ error: `Cannot cancel a booking that is ${booking.status}.` });
  }

  const wasAccepted = booking.status === 'accepted';
  bookings[bIdx] = {
    ...booking,
    status: 'cancelled',
    cancelReason: isDriver ? 'Cancelled by driver' : 'Cancelled by passenger',
    updatedAt: new Date().toISOString(),
  };

  const rides = getRides();
  const rIdx = rides.findIndex((r) => r.rideId === booking.rideId);
  if (wasAccepted && rIdx !== -1) {
    rides[rIdx] = recalculateRideCostAndSeats(rides[rIdx], bookings);
    saveRides(rides);
  }

  saveBookings(bookings);

  return res.json({
    message: wasAccepted
      ? `Booking ${booking.bookingId} cancelled and ${booking.seatsRequested} seat(s) restored.`
      : `Booking request ${booking.bookingId} cancelled.`,
    booking: hydrateBooking(bookings[bIdx], req.student.userId, rides),
  });
});

export default router;
