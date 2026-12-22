// JavaScript dates are counted in milliseconds, so minutes must be converted.
const MS_PER_MINUTE = 60 * 1000; // 60 seconds in a minute * 1000 milliseconds in a second
const GAP_MS = 15 * MS_PER_MINUTE; // business rule: at least 15 minutes between two trips

// End = start + duration. getTime() is already in milliseconds, but duration_min is in
// minutes, so only the duration is multiplied. GAP_MS was already converted above.
const getEnd = (trip) => new Date(trip.start_time.getTime() + trip.duration_min * MS_PER_MINUTE);

// Two trips are fine only if one ends at least 15 minutes before the other starts.
const isConflict = (a, b) => {
  const aIsFirst = getEnd(a).getTime() + GAP_MS <= b.start_time.getTime();
  const bIsFirst = getEnd(b).getTime() + GAP_MS <= a.start_time.getTime();
  return !aIsFirst && !bIsFirst;
};

// Returns null if the driver can take the trip, or the reason if not.
const getIneligibleReason = (driver, trip, driverTrips) => {
  if (!driver.active) return 'Driver is not active';

  if (driver.vehicle.seats < trip.passengers) {
    return `Vehicle has ${driver.vehicle.seats} seats, trip needs ${trip.passengers}`;
  }

  const conflict = driverTrips.find(
    (other) => other._id !== trip._id && other.status !== 'cancelled' && isConflict(trip, other)
  );
  if (conflict) return `Less than 15 minutes from trip ${conflict._id}`;

  return null;
};

module.exports = { isConflict, getIneligibleReason };
