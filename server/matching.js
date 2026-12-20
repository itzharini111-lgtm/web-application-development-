import { config } from './config.js';
import { normalizeKey } from './validation.js';

export const NEIGHBOURHOODS = [
  { name: 'Indiranagar', zone: 'East', lat: 12.9784, lng: 77.6408, adjacent: ['Domlur', 'Koramangala', 'Whitefield Road', 'MG Road'] },
  { name: 'Domlur', zone: 'East', lat: 12.9609, lng: 77.6387, adjacent: ['Indiranagar', 'Koramangala', 'MG Road'] },
  { name: 'Koramangala', zone: 'South-East', lat: 12.9352, lng: 77.6245, adjacent: ['Indiranagar', 'Domlur', 'BTM Layout', 'HSR Layout', 'Jayanagar'] },
  { name: 'HSR Layout', zone: 'South-East', lat: 12.9121, lng: 77.6446, adjacent: ['Koramangala', 'BTM Layout', 'Bellandur', 'Electronic City Gate'] },
  { name: 'BTM Layout', zone: 'South', lat: 12.9166, lng: 77.6101, adjacent: ['Koramangala', 'HSR Layout', 'Jayanagar', 'JP Nagar'] },
  { name: 'Jayanagar', zone: 'South', lat: 12.9308, lng: 77.5838, adjacent: ['Koramangala', 'BTM Layout', 'JP Nagar', 'MG Road'] },
  { name: 'JP Nagar', zone: 'South', lat: 12.9063, lng: 77.5857, adjacent: ['Jayanagar', 'BTM Layout', 'Banashankari'] },
  { name: 'Banashankari', zone: 'South-West', lat: 12.9255, lng: 77.5468, adjacent: ['JP Nagar', 'Jayanagar', 'Vijayanagar'] },
  { name: 'Vijayanagar', zone: 'West', lat: 12.9719, lng: 77.5301, adjacent: ['Banashankari', 'Malleshwaram', 'Rajajinagar'] },
  { name: 'Rajajinagar', zone: 'West', lat: 12.9982, lng: 77.5530, adjacent: ['Malleshwaram', 'Vijayanagar', 'Yeshwanthpur'] },
  { name: 'Malleshwaram', zone: 'North-West', lat: 13.0031, lng: 77.5643, adjacent: ['Rajajinagar', 'Yeshwanthpur', 'Hebbal', 'MG Road'] },
  { name: 'Yeshwanthpur', zone: 'North-West', lat: 13.0285, lng: 77.5409, adjacent: ['Malleshwaram', 'Rajajinagar', 'Hebbal'] },
  { name: 'Hebbal', zone: 'North', lat: 13.0358, lng: 77.5970, adjacent: ['Malleshwaram', 'Yeshwanthpur', 'Yelahanka', 'Kalyan Nagar'] },
  { name: 'Kalyan Nagar', zone: 'North-East', lat: 13.0221, lng: 77.6403, adjacent: ['Hebbal', 'Indiranagar', 'Whitefield Road'] },
  { name: 'MG Road', zone: 'Central', lat: 12.9756, lng: 77.6066, adjacent: ['Indiranagar', 'Domlur', 'Jayanagar', 'Malleshwaram'] },
  { name: 'Bellandur', zone: 'East', lat: 12.9259, lng: 77.6762, adjacent: ['HSR Layout', 'Marathahalli', 'Whitefield Road'] },
  { name: 'Marathahalli', zone: 'East', lat: 12.9592, lng: 77.6974, adjacent: ['Bellandur', 'Whitefield Road', 'Indiranagar'] },
  { name: 'Whitefield Road', zone: 'East', lat: 12.9698, lng: 77.7499, adjacent: ['Marathahalli', 'Bellandur', 'Kalyan Nagar'] },
  { name: 'Yelahanka', zone: 'North', lat: 13.1007, lng: 77.5963, adjacent: ['Hebbal'] },
  { name: 'Electronic City Gate', zone: 'South-East', lat: 12.8452, lng: 77.6602, adjacent: ['HSR Layout', 'BTM Layout'] },
];

export const DESTINATIONS = [
  { name: 'Main Campus North Gate', zone: 'Campus Core', lat: 12.9716, lng: 77.5946, adjacent: ['Engineering Block', 'Central Library', 'MG Road', 'Student Hostel Complex'] },
  { name: 'Engineering Block', zone: 'Campus Core', lat: 12.9735, lng: 77.5975, adjacent: ['Main Campus North Gate', 'Central Library', 'Innovation Lab Park'] },
  { name: 'Central Library', zone: 'Campus Core', lat: 12.9698, lng: 77.5955, adjacent: ['Main Campus North Gate', 'Engineering Block', 'Student Hostel Complex'] },
  { name: 'Student Hostel Complex', zone: 'Campus Core', lat: 12.9675, lng: 77.5990, adjacent: ['Central Library', 'Main Campus North Gate', 'Sports Complex'] },
  { name: 'Sports Complex', zone: 'Campus South', lat: 12.9642, lng: 77.6012, adjacent: ['Student Hostel Complex', 'South Campus Gate'] },
  { name: 'South Campus Gate', zone: 'Campus South', lat: 12.9620, lng: 77.6040, adjacent: ['Sports Complex', 'Domlur', 'MG Road'] },
  { name: 'Innovation Lab Park', zone: 'Tech Hub', lat: 12.9345, lng: 77.6901, adjacent: ['Bellandur', 'Marathahalli', 'Engineering Block'] },
  { name: 'City Metro Junction', zone: 'Transit Hub', lat: 12.9759, lng: 77.6095, adjacent: ['MG Road', 'Indiranagar', 'Main Campus North Gate'] },
  { name: 'Science & Research Wing', zone: 'Campus North', lat: 12.9890, lng: 77.5715, adjacent: ['Malleshwaram', 'Main Campus North Gate'] },
  { name: 'Tech Park Shuttle Point', zone: 'Tech Hub', lat: 12.9279, lng: 77.6805, adjacent: ['Bellandur', 'Innovation Lab Park', 'HSR Layout'] },
];

export const COLLEGES = [
  'National Institute of Engineering & Tech',
  'City University School of Computing',
  'Metro College of Science & Commerce',
  'Institute of Design & Architecture',
  'State Medical & Allied Sciences College',
  'Central Polytechnic & Research Institute',
];

const PLACE_INDEX = new Map();
for (const place of [...NEIGHBOURHOODS, ...DESTINATIONS]) {
  PLACE_INDEX.set(normalizeKey(place.name), place);
}

export function findPlace(name) {
  const key = normalizeKey(name);
  if (!key) return null;
  if (PLACE_INDEX.has(key)) return PLACE_INDEX.get(key);
  for (const [k, place] of PLACE_INDEX.entries()) {
    if (k.includes(key) || key.includes(k)) return place;
  }
  return null;
}

export function haversineKm(a, b) {
  if (!a || !b) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return Number((2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))).toFixed(1));
}

function areAdjacent(placeA, placeB) {
  if (!placeA || !placeB) return false;
  const keyB = normalizeKey(placeB.name);
  const keyA = normalizeKey(placeA.name);
  return (
    placeA.adjacent?.some((n) => normalizeKey(n) === keyB) ||
    placeB.adjacent?.some((n) => normalizeKey(n) === keyA)
  );
}

export function timeToMinutes(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  return hh * 60 + mm;
}

export function estimateTripDistanceKm(origin, destination) {
  const o = findPlace(origin);
  const d = findPlace(destination);
  if (!o || !d) return 8.5;
  const straight = haversineKm(o, d);
  // Road distance multiplier for urban commuting
  return Math.max(2.0, Number((straight * 1.28).toFixed(1)));
}

export function estimateSoloFare(origin, destination) {
  const distKm = estimateTripDistanceKm(origin, destination);
  return Math.round(45 + distKm * 18);
}

export function estimateCo2SavedKg(origin, destination, passengers = 1) {
  const distKm = estimateTripDistanceKm(origin, destination);
  // Avg passenger car emits ~0.192 kg CO2 per km
  return Number((distKm * 0.192 * passengers).toFixed(2));
}

export function scoreLocationMatch(placeStrA, placeStrB, label) {
  const keyA = normalizeKey(placeStrA);
  const keyB = normalizeKey(placeStrB);
  if (!keyA || !keyB) {
    return { score: 0, kind: 'any', distanceKm: null, reason: null };
  }
  if (keyA === keyB) {
    return {
      score: 40,
      kind: 'exact',
      distanceKm: 0,
      reason: `Same ${label}`,
    };
  }
  if (keyA.includes(keyB) || keyB.includes(keyA)) {
    return {
      score: 36,
      kind: 'exact',
      distanceKm: 0.4,
      reason: `Matching ${label}`,
    };
  }

  const placeA = findPlace(placeStrA);
  const placeB = findPlace(placeStrB);
  if (!placeA || !placeB) {
    return { score: 0, kind: 'none', distanceKm: null, reason: null };
  }

  const dist = haversineKm(placeA, placeB);
  const adjacent = areAdjacent(placeA, placeB);
  const sameZone = placeA.zone === placeB.zone;

  if (adjacent) {
    return {
      score: 32,
      kind: 'nearby',
      distanceKm: dist,
      reason: `Nearby ${label} (${dist} km)`,
    };
  }
  if (sameZone) {
    return {
      score: 28,
      kind: 'zone',
      distanceKm: dist,
      reason: `Same zone (${placeA.zone})`,
    };
  }
  if (dist !== null && dist <= config.matchNearbyRadiusKm) {
    return {
      score: 22,
      kind: 'nearby',
      distanceKm: dist,
      reason: `Within ${dist} km of ${label}`,
    };
  }
  return { score: 0, kind: 'none', distanceKm: dist, reason: null };
}

export function scoreRideMatch(ride, query = {}) {
  const { origin, destination, date, time } = query;
  const hasAnyCriteria = Boolean(origin || destination || date || time);
  if (!hasAnyCriteria) {
    return null;
  }

  let totalScore = 0;
  let maxPossible = 0;
  const reasons = [];

  let originMatch = { score: 0, kind: 'any', distanceKm: null, reason: null };
  if (origin) {
    maxPossible += 40;
    originMatch = scoreLocationMatch(ride.origin, origin, 'neighbourhood');
    totalScore += originMatch.score;
    if (originMatch.reason) reasons.push(originMatch.reason);
  }

  let destMatch = { score: 0, kind: 'any', distanceKm: null, reason: null };
  if (destination) {
    maxPossible += 40;
    destMatch = scoreLocationMatch(ride.destination, destination, 'destination');
    totalScore += destMatch.score;
    if (destMatch.reason) reasons.push(destMatch.reason);
  }

  let timeDiffMinutes = null;
  if (time) {
    maxPossible += 20;
    const reqMin = timeToMinutes(time);
    const rideMin = timeToMinutes(ride.departureTime);
    if (reqMin !== null && rideMin !== null) {
      timeDiffMinutes = Math.abs(reqMin - rideMin);
      if (timeDiffMinutes <= 15) {
        totalScore += 20;
        reasons.push(timeDiffMinutes === 0 ? 'Exact departure time' : `Within ${timeDiffMinutes} min`);
      } else if (timeDiffMinutes <= 30) {
        totalScore += 16;
        reasons.push(`Within ${timeDiffMinutes} min`);
      } else if (timeDiffMinutes <= 60) {
        totalScore += 12;
        reasons.push(`${timeDiffMinutes} min apart`);
      } else if (timeDiffMinutes <= config.matchTimeWindowMinutes) {
        totalScore += 7;
        reasons.push(`${Math.round(timeDiffMinutes / 60 * 10) / 10} hr apart`);
      }
    }
  }

  const dateMatched = !date || ride.departureDate === date;
  if (date && dateMatched) {
    reasons.push('Same travel date');
  }

  const percentage = maxPossible > 0 ? Math.round((totalScore / maxPossible) * 100) : dateMatched ? 100 : 0;

  let tier = 'partial';
  if (percentage >= 90 && dateMatched) tier = 'exact';
  else if (percentage >= 70 && dateMatched) tier = 'great';
  else if (percentage >= 45 && dateMatched) tier = 'nearby';

  // Whether it qualifies as a recommended automatic match
  const isSuitable =
    dateMatched &&
    percentage >= 45 &&
    (!origin || originMatch.kind !== 'none') &&
    (!destination || destMatch.kind !== 'none');

  return {
    score: percentage,
    tier,
    isSuitable,
    dateMatched,
    originMatch: originMatch.kind,
    originDistanceKm: originMatch.distanceKm,
    destinationMatch: destMatch.kind,
    destDistanceKm: destMatch.distanceKm,
    timeDiffMinutes,
    reasons,
  };
}
