// Turns the raw trips into safe trips, plus a list of every problem found.
const { STATUSES } = require('../models/Trip');
const { getIneligibleReason } = require('./eligibility');

const isValid = (trip) =>
  !Number.isNaN(trip.start_time.getTime()) &&
  trip.duration_min > 0 &&
  Number.isInteger(trip.passengers) &&
  trip.passengers >= 1 &&
  STATUSES.includes(trip.status);

const riyadhTime = (time) =>
  new Date(time).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' });

const cleanTrips = (rawTrips, drivers, now) => {
  const trips = [];
  const issues = [];

  for (const raw of rawTrips) {
    const log = (problem, action) =>
      issues.push({ record_id: String(raw?.id ?? 'unknown'), problem, action, raw: raw ?? 'empty record' });

    // A record we cannot even read: reject it before touching its fields.
    if (typeof raw?.id !== 'string' || typeof raw.start_time !== 'string') {
      log('missing id or start time', 'rejected');
      continue;
    }

    // Same id twice: we cannot know which time is right, so keep the first and warn.
    const firstCopy = trips.find((t) => t._id === raw.id);
    if (firstCopy) {
      log('duplicate trip id', 'rejected, kept the first copy');
      firstCopy.warnings.push(`Another copy in the file starts at ${riyadhTime(raw.start_time)}. Confirm the time.`);
      continue;
    }

    const { id, ...fields } = raw;
    const trip = {
      ...fields,
      _id: id,
      start_time: new Date(raw.start_time), // also converts +03:00 to UTC
      passengers: typeof raw.passengers === 'boolean' ? NaN : Number(raw.passengers), // also converts "3" to 3
      // A distance we cannot trust (missing, text, negative) becomes null: unknown.
      distance_km: typeof raw.distance_km === 'number' && raw.distance_km >= 0 ? raw.distance_km : null,
      warnings: []
    };

    if (!isValid(trip)) { log('invalid values', 'rejected'); continue; }

    if (typeof raw.passengers === 'string') log('passengers is text', 'converted to a number');
    if (!raw.start_time.endsWith('Z')) log('start time is not in UTC', 'converted to UTC');

    // Problems we keep, but the dispatcher must see.
    const warn = (problem) => {
      log(problem, 'imported with a warning');
      trip.warnings.push(problem);
    };
    if (!trip.dropoff) warn('Dropoff is missing');
    if (trip.distance_km === null) warn('Distance is missing or invalid, so there is no price');
    if (trip.status === 'scheduled' && trip.start_time < now) warn('Start time has passed');
    if (drivers.every((d) => d.vehicle.seats < trip.passengers)) warn('No vehicle is big enough');

    trips.push(trip);
  }

  // An assigned trip must follow the same rules as a new assignment.
  for (const trip of trips.filter((t) => t.status === 'assigned')) {
    const driver = drivers.find((d) => d._id === trip.driver_id);
    const driverTrips = trips.filter((t) => t.driver_id === trip.driver_id);
    const reason = driver ? getIneligibleReason(driver, trip, driverTrips) : 'Driver does not exist';

    if (reason) {
      const raw = rawTrips.find((r) => r.id === trip._id);
      issues.push({ record_id: trip._id, problem: reason, action: 'removed the driver, back to scheduled', raw });
      trip.warnings.push(`Driver ${trip.driver_id} was removed: ${reason}`);
      trip.driver_id = null;
      trip.status = 'scheduled';
    }
  }

  return { trips, issues };
};

module.exports = { cleanTrips };
