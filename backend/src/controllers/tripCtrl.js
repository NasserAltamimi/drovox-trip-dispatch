// Reading only: nothing in this file changes the database.
const Trip = require('../models/Trip');
const Driver = require('../models/Driver');
const { NOW, DAY_START, DAY_END } = require('../config/clock');
const httpError = require('../utils/httpError');
const { toTripResponse } = require('../utils/tripResponse');
const { getIneligibleReason } = require('../utils/eligibility');

const TODAY = { start_time: { $gte: DAY_START, $lt: DAY_END } }; // $gte: >=   $lt: <

// GET /trips?status=scheduled&search=name
const getAll = async (req, res, next) => {
  try {
    const { status, search } = req.query;

    const filter = { ...TODAY };
    if (status) filter.status = String(status);

    let trips = await Trip.find(filter)
      .sort({ start_time: 1 }) // 1 = earliest first
      .populate('driver_id') // replaces "D1" with the full driver
      .lean(); // plain objects, so we can add the price
    if (search) trips = trips.filter((trip) => trip.passenger_name.includes(search));

    res.json(trips.map(toTripResponse));
  } catch (err) {
    next(err);
  }
};

// GET /trips/:id/drivers
const getDrivers = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) throw httpError(404, 'Trip not found');

    const drivers = await Driver.find().lean();
    const assignedTrips = await Trip.find({ driver_id: { $ne: null } }); // $ne: not equal

    res.json(drivers.map((driver) => {
      const driverTrips = assignedTrips.filter((t) => t.driver_id === driver._id);
      const reason = getIneligibleReason(driver, trip, driverTrips);
      return { ...driver, eligible: reason === null, reason };
    }));
  } catch (err) {
    next(err);
  }
};

// GET /summary
const getSummary = async (req, res, next) => {
  try {
    const trips = await Trip.find(TODAY);

    const counts = {};
    for (const status of Trip.STATUSES) {
      counts[status] = trips.filter((trip) => trip.status === status).length;
    }

    const upcoming = trips.filter((trip) => trip.status === 'scheduled' && trip.start_time >= NOW);

    res.json({ counts, upcoming_without_driver: upcoming.length });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getDrivers, getSummary };
