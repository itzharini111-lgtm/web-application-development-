import { Router } from 'express';
import { publicStudentView, requireAuth } from '../auth.js';
import {
  estimateCo2SavedKg,
  estimateSoloFare,
  estimateTripDistanceKm,
  scoreRideMatch,
} from '../matching.js';
import {
  getBookings,
  getRideById,
  getRides,
  getStudentByUserId,
  nextId,
  saveBookings,
  saveRides,
} from '../store.js';
import {
  isValidCost,
  isValidDate,
  isValidSeatCount,
  isValidTime,
  normalizeKey,
  parseDepartureDateTime,
  sanitizeString,
} from '../validation.js';

const router = Router();

function computeCostBreakdown(ride, acceptedSeatsCount) {
  const bookedSeats = acceptedSeatsCount;
  const totalPeopleIfCurrent = 1 + bookedSeats; // driver + accepted passengers
  const totalPeopleIfFull = 1 + ride.totalSeats;

  if (ride.costMode === 'split_equal') {
    const effectivePerPassenger = Math.round(ride.totalCost / totalPeopleIfCurrent);
    const fullCapacityPerPassenger = Math.round(ride.totalCost / totalPeopleIfFull);
    return {
      costMode: 'split_equal',
      totalCost: ride.totalCost,
      costPerPassenger: effectivePerPassenger,
      costIfFull: fullCapacityPerPassenger,
      splitParticipants: totalPeopleIfCurrent,
    };
  }

  return {
    costMode: 'per_passenger',
    totalCost: Math.round(ride.costPerPassenger * ride.totalSeats),
    costPerPassenger: ride.costPerPassenger,
    costIfFull: ride.costPerPassenger,
    splitParticipants: bookedSeats,
  };
}

function enrichRide(ride, currentUserId, allBookings = getBookings()) {
  const driver = getStudentByUserId(ride.driverUserId);
  const rideBookings = allBookings.filter((b) => b.rideId === ride.rideId);
  const acceptedBookings = rideBookings.filter((b) => b.status === 'accepted');
  const pendingBookings = rideBookings.filter((b) => b.status === 'pending');
  const acceptedSeats = acceptedBookings.reduce((sum, b) => sum + b.seatsRequested, 0);

  const myBooking = currentUserId
    ? rideBookings.find(
        (b) => b.passengerUserId === currentUserId && ['pending', 'accepted'].includes(b.status)
      ) || null
    : null;

  const isDriver = currentUserId === ride.driverUserId;
  const canSeePhone = isDriver || myBooking?.status === 'accepted';

  const distanceKm = estimateTripDistanceKm(ride.origin, ride.destination);
  const soloFareEstimate = estimateSoloFare(ride.origin, ride.destination);
  const pricing = computeCostBreakdown(ride, acceptedSeats);
  const savingsPerPassenger = Math.max(0, soloFareEstimate - pricing.costPerPassenger);
  const co2SavedPerPassengerKg = estimateCo2SavedKg(ride.origin, ride.destination, 1);

  return {
    ...ride,
    ...pricing,
    acceptedSeats,
    pendingRequestsCount: pendingBookings.length,
    distanceKm,
    soloFareEstimate,
    savingsPerPassenger,
    co2SavedPerPassengerKg,
    driver: publicStudentView(driver, canSeePhone),
    myBooking: myBooking
      ? {
          bookingId: myBooking.bookingId,
          status: myBooking.status,
          seatsRequested: myBooking.seatsRequested,
        }
      : null,
    isDriver,
  };
}

function sortByDeparture(a, b) {
  const ka = `${a.departureDate}T${a.departureTime}`;
  const kb = `${b.departureDate}T${b.departureTime}`;
  return ka.localeCompare(kb);
}

// Search & list rides (with optional automatic match scoring)
router.get('/', requireAuth, (req, res) => {
  const origin = sanitizeString(req.query.origin || '', 80);
  const destination = sanitizeString(req.query.destination || '', 80);
  const date = sanitizeString(req.query.date || '', 20);
  const time = sanitizeString(req.query.time || '', 10);
  const minSeats = Number(req.query.minSeats) || 1;
  const maxCost = req.query.maxCost ? Number(req.query.maxCost) : null;
  const onlyMatches = req.query.onlyMatches === 'true';
  const includeFull = req.query.includeFull === 'true';

  const bookings = getBookings();
  let rides = getRides().filter((r) => r.status === 'active');

  if (!includeFull) {
    rides = rides.filter((r) => r.availableSeats >= minSeats);
  }

  const hasCriteria = Boolean(origin || destination || date || time);

  let results = rides.map((ride) => {
    const enriched = enrichRide(ride, req.student.userId, bookings);
    const match = hasCriteria
      ? scoreRideMatch(ride, { origin, destination, date, time })
      : null;
    return { ...enriched, match };
  });

  if (maxCost !== null && Number.isFinite(maxCost) && maxCost >= 0) {
    results = results.filter((r) => r.costPerPassenger <= maxCost);
  }

  if (hasCriteria) {
    if (onlyMatches) {
      results = results.filter((r) => r.match && r.match.isSuitable);
    } else {
      // Exact/nearby filter when searching directly
      if (date) {
        results = results.filter((r) => r.departureDate === date);
      }
      if (origin) {
        results = results.filter(
          (r) => r.match?.originMatch !== 'none' || normalizeKey(r.origin).includes(normalizeKey(origin))
        );
      }
      if (destination) {
        results = results.filter(
          (r) =>
            r.match?.destinationMatch !== 'none' ||
            normalizeKey(r.destination).includes(normalizeKey(destination))
        );
      }
    }

    results.sort((a, b) => {
      const scoreDiff = (b.match?.score || 0) - (a.match?.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return sortByDeparture(a, b);
    });
  } else {
    results.sort(sortByDeparture);
  }

  return res.json({
    count: results.length,
    criteria: { origin, destination, date, time, minSeats, maxCost, onlyMatches },
    rides: results,
  });
});

// Dedicated Automatic Ride Matching endpoint
router.get('/match', requireAuth, (req, res) => {
  const origin = sanitizeString(req.query.origin || req.student.neighbourhood || '', 80);
  const destination = sanitizeString(req.query.destination || '', 80);
  const date = sanitizeString(req.query.date || '', 20);
  const time = sanitizeString(req.query.time || '', 10);

  const bookings = getBookings();
  const activeRides = getRides().filter(
    (r) =>
      r.status === 'active' &&
      r.availableSeats > 0 &&
      r.driverUserId !== req.student.userId
  );

  const matched = activeRides
    .map((ride) => {
      const match = scoreRideMatch(ride, { origin, destination, date, time });
      return { ...enrichRide(ride, req.student.userId, bookings), match };
    })
    .filter((r) => r.match && r.match.score >= 45 && r.match.dateMatched)
    .sort((a, b) => {
      if (b.match.score !== a.match.score) return b.match.score - a.match.score;
      return a.costPerPassenger - b.costPerPassenger;
    });

  return res.json({
    criteria: { origin, destination, date, time },
    count: matched.length,
    matches: matched,
  });
});

// Driver's own rides with full passenger/request manifest
router.get('/mine', requireAuth, (req, res) => {
  const bookings = getBookings();
  const myRides = getRides()
    .filter((r) => r.driverUserId === req.student.userId)
    .sort((a, b) => {
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (a.status !== 'active' && b.status === 'active') return 1;
      return sortByDeparture(a, b);
    })
    .map((ride) => {
      const enriched = enrichRide(ride, req.student.userId, bookings);
      const rideRequests = bookings
        .filter((b) => b.rideId === ride.rideId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => {
          const passenger = getStudentByUserId(b.passengerUserId);
          return {
            ...b,
            passenger: publicStudentView(passenger, b.status === 'accepted' || b.status === 'pending'),
          };
        });
      return { ...enriched, requests: rideRequests };
    });

  return res.json({ count: myRides.length, rides: myRides });
});

// Single ride details
router.get('/:rideId', requireAuth, (req, res) => {
  const ride = getRideById(req.params.rideId);
  if (!ride) {
    return res.status(404).json({ error: 'Ride not found.' });
  }
  return res.json({ ride: enrichRide(ride, req.student.userId) });
});

// Post a new ride
router.post('/', requireAuth, (req, res) => {
  const origin = sanitizeString(req.body?.origin, 80);
  const destination = sanitizeString(req.body?.destination, 80);
  const departureDate = sanitizeString(req.body?.departureDate, 20);
  const departureTime = sanitizeString(req.body?.departureTime, 10);
  const totalSeats = Number(req.body?.availableSeats ?? req.body?.totalSeats);
  const costMode = req.body?.costMode === 'split_equal' ? 'split_equal' : 'per_passenger';
  const rawCostPerPassenger = Number(req.body?.costPerPassenger);
  const rawTotalCost = Number(req.body?.totalCost);
  const vehicle = sanitizeString(req.body?.vehicle || '', 80);
  const pickupNote = sanitizeString(req.body?.pickupNote || '', 160);

  if (origin.length < 2) {
    return res.status(400).json({ error: 'Please enter a valid starting neighbourhood.' });
  }
  if (destination.length < 2) {
    return res.status(400).json({ error: 'Please enter a valid destination.' });
  }
  if (normalizeKey(origin) === normalizeKey(destination)) {
    return res.status(400).json({ error: 'Starting neighbourhood and destination must be different.' });
  }
  if (!isValidDate(departureDate)) {
    return res.status(400).json({ error: 'Please select a valid departure date.' });
  }
  if (!isValidTime(departureTime)) {
    return res.status(400).json({ error: 'Please select a valid departure time (HH:MM).' });
  }
  const dt = parseDepartureDateTime(departureDate, departureTime);
  if (!dt) {
    return res.status(400).json({ error: 'Invalid departure date/time combination.' });
  }
  if (!isValidSeatCount(totalSeats, 1, 7)) {
    return res.status(400).json({ error: 'Available seats must be a whole number between 1 and 7.' });
  }

  let costPerPassenger;
  let totalCost;
  if (costMode === 'split_equal') {
    if (!isValidCost(rawTotalCost) || rawTotalCost <= 0) {
      return res.status(400).json({ error: 'Please enter a valid total trip fuel cost greater than 0.' });
    }
    totalCost = Math.round(rawTotalCost);
    costPerPassenger = Math.round(totalCost / (totalSeats + 1));
  } else {
    if (!isValidCost(rawCostPerPassenger)) {
      return res.status(400).json({ error: 'Please enter a valid cost per passenger.' });
    }
    costPerPassenger = Math.round(rawCostPerPassenger);
    totalCost = costPerPassenger * totalSeats;
  }

  const now = new Date().toISOString();
  const newRide = {
    rideId: nextId('ride'),
    driverUserId: req.student.userId,
    origin,
    destination,
    departureDate,
    departureTime,
    totalSeats,
    availableSeats: totalSeats,
    costMode,
    totalCost,
    costPerPassenger,
    vehicle: vehicle || 'Student Personal Vehicle',
    pickupNote,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };

  const rides = getRides();
  rides.push(newRide);
  saveRides(rides);

  return res.status(201).json({
    message: `Ride ${newRide.rideId} posted successfully!`,
    ride: enrichRide(newRide, req.student.userId),
  });
});

// Update an existing ride (driver only)
router.patch('/:rideId', requireAuth, (req, res) => {
  const rides = getRides();
  const idx = rides.findIndex((r) => r.rideId.toUpperCase() === req.params.rideId.toUpperCase());
  if (idx === -1) {
    return res.status(404).json({ error: 'Ride not found.' });
  }

  const ride = rides[idx];
  if (ride.driverUserId !== req.student.userId) {
    return res.status(403).json({ error: 'You can only update rides that you posted.' });
  }
  if (ride.status === 'cancelled') {
    return res.status(400).json({ error: 'Cancelled rides cannot be edited.' });
  }

  const bookings = getBookings();
  const acceptedSeats = bookings
    .filter((b) => b.rideId === ride.rideId && b.status === 'accepted')
    .reduce((sum, b) => sum + b.seatsRequested, 0);

  const origin = req.body?.origin !== undefined ? sanitizeString(req.body.origin, 80) : ride.origin;
  const destination =
    req.body?.destination !== undefined ? sanitizeString(req.body.destination, 80) : ride.destination;
  const departureDate =
    req.body?.departureDate !== undefined ? sanitizeString(req.body.departureDate, 20) : ride.departureDate;
  const departureTime =
    req.body?.departureTime !== undefined ? sanitizeString(req.body.departureTime, 10) : ride.departureTime;
  const totalSeats =
    req.body?.totalSeats !== undefined || req.body?.availableSeats !== undefined
      ? Number(req.body.totalSeats ?? req.body.availableSeats)
      : ride.totalSeats;
  const costMode =
    req.body?.costMode !== undefined
      ? req.body.costMode === 'split_equal'
        ? 'split_equal'
        : 'per_passenger'
      : ride.costMode;
  const vehicle = req.body?.vehicle !== undefined ? sanitizeString(req.body.vehicle, 80) : ride.vehicle;
  const pickupNote =
    req.body?.pickupNote !== undefined ? sanitizeString(req.body.pickupNote, 160) : ride.pickupNote;

  if (normalizeKey(origin) === normalizeKey(destination)) {
    return res.status(400).json({ error: 'Starting neighbourhood and destination must be different.' });
  }
  if (!isValidDate(departureDate) || !isValidTime(departureTime)) {
    return res.status(400).json({ error: 'Please provide a valid departure date and time.' });
  }
  if (!isValidSeatCount(totalSeats, 1, 7)) {
    return res.status(400).json({ error: 'Total seats must be between 1 and 7.' });
  }
  if (totalSeats < acceptedSeats) {
    return res.status(400).json({
      error: `Cannot reduce seats below ${acceptedSeats} because ${acceptedSeats} seat(s) are already accepted.`,
    });
  }

  let totalCost = ride.totalCost;
  let costPerPassenger = ride.costPerPassenger;
  if (costMode === 'split_equal') {
    const rawTotal = Number(req.body?.totalCost ?? ride.totalCost);
    if (!isValidCost(rawTotal) || rawTotal <= 0) {
      return res.status(400).json({ error: 'Please enter a valid total trip cost.' });
    }
    totalCost = Math.round(rawTotal);
    costPerPassenger = Math.round(totalCost / (1 + acceptedSeats));
  } else {
    const rawPer = Number(req.body?.costPerPassenger ?? ride.costPerPassenger);
    if (!isValidCost(rawPer)) {
      return res.status(400).json({ error: 'Please enter a valid cost per passenger.' });
    }
    costPerPassenger = Math.round(rawPer);
    totalCost = costPerPassenger * totalSeats;
  }

  const nextStatus =
    req.body?.status === 'completed' && ride.status === 'active' ? 'completed' : ride.status;

  rides[idx] = {
    ...ride,
    origin,
    destination,
    departureDate,
    departureTime,
    totalSeats,
    availableSeats: totalSeats - acceptedSeats,
    costMode,
    totalCost,
    costPerPassenger,
    vehicle,
    pickupNote,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };

  saveRides(rides);
  return res.json({
    message: `Ride ${ride.rideId} updated successfully.`,
    ride: enrichRide(rides[idx], req.student.userId, bookings),
  });
});

// Cancel a ride (driver only)
router.post('/:rideId/cancel', requireAuth, (req, res) => {
  const rides = getRides();
  const idx = rides.findIndex((r) => r.rideId.toUpperCase() === req.params.rideId.toUpperCase());
  if (idx === -1) {
    return res.status(404).json({ error: 'Ride not found.' });
  }

  const ride = rides[idx];
  if (ride.driverUserId !== req.student.userId) {
    return res.status(403).json({ error: 'You can only cancel rides that you posted.' });
  }
  if (ride.status !== 'active') {
    return res.status(400).json({ error: `This ride is already ${ride.status}.` });
  }

  const now = new Date().toISOString();
  rides[idx] = { ...ride, status: 'cancelled', updatedAt: now };
  saveRides(rides);

  // Cascade cancel pending & accepted bookings
  const bookings = getBookings();
  let affected = 0;
  const updatedBookings = bookings.map((b) => {
    if (b.rideId === ride.rideId && ['pending', 'accepted'].includes(b.status)) {
      affected += 1;
      return { ...b, status: 'cancelled', cancelReason: 'Ride cancelled by driver', updatedAt: now };
    }
    return b;
  });
  if (affected > 0) {
    saveBookings(updatedBookings);
  }

  return res.json({
    message: `Ride ${ride.rideId} cancelled. ${affected} booking(s) updated.`,
    ride: enrichRide(rides[idx], req.student.userId, updatedBookings),
  });
});

// Also support DELETE as alias to cancel
router.delete('/:rideId', requireAuth, (req, res) => {
  const rides = getRides();
  const idx = rides.findIndex((r) => r.rideId.toUpperCase() === req.params.rideId.toUpperCase());
  if (idx === -1) {
    return res.status(404).json({ error: 'Ride not found.' });
  }
  if (rides[idx].driverUserId !== req.student.userId) {
    return res.status(403).json({ error: 'You can only cancel rides that you posted.' });
  }
  const now = new Date().toISOString();
  rides[idx] = { ...rides[idx], status: 'cancelled', updatedAt: now };
  saveRides(rides);

  const bookings = getBookings().map((b) =>
    b.rideId === rides[idx].rideId && ['pending', 'accepted'].includes(b.status)
      ? { ...b, status: 'cancelled', cancelReason: 'Ride cancelled by driver', updatedAt: now }
      : b
  );
  saveBookings(bookings);
  return res.json({ message: `Ride ${rides[idx].rideId} cancelled.` });
});

export default router;
