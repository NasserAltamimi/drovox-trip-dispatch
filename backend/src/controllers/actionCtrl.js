// Everything that changes a trip: assign, unassign, start, complete, cancel.
const mongoose = require('mongoose');
const Trip = require('../models/Trip');
const Driver = require('../models/Driver');
const httpError = require('../utils/httpError');
const { toTripResponse } = require('../utils/tripResponse');
const { canMove } = require('../utils/status');
const { getIneligibleReason } = require('../utils/eligibility');

const moveTo = (trip, status) => {
  if (!canMove(trip.status, status)) {
    throw httpError(409, `Trip is ${trip.status}, it cannot become ${status}`);
  }
  trip.status = status;
};

// Every action has the same steps: read the trip, change it, save it.
// "change" is the function that does the middle step, so each action only writes what is different.
// They run in one transaction: if anything fails, nothing is saved. If another request
// changes the same document at the same time, MongoDB runs this one again with fresh data.
const changeTrip = async (req, res, next, change) => {
  try {
    await mongoose.connection.transaction(async (session) => {
      const trip = await Trip.findById(req.params.id).session(session);
      if (!trip) throw httpError(404, 'Trip not found');

      await change(trip, session);
      await trip.save({ session });
    });

    const saved = await Trip.findById(req.params.id).populate('driver_id').lean();
    res.json(toTripResponse(saved));
  } catch (err) {
    next(err);
  }
};

// POST /trips/:id/assign   body: { "driver_id": "D1" }
const assign = (req, res, next) => changeTrip(req, res, next, async (trip, session) => {
  const driverId = req.body?.driver_id;
  if (typeof driverId !== 'string') throw httpError(400, 'driver_id is required');

  moveTo(trip, 'assigned');

  // The lock: every assignment writes to the driver first. Two requests for the same driver
  // write to the same document, so one must wait and then check the driver's new trips.
  const driver = await Driver.findByIdAndUpdate(driverId, { $inc: { assign_count: 1 } }, { session });
  if (!driver) throw httpError(404, 'Driver not found');

  const driverTrips = await Trip.find({ driver_id: driverId }).session(session);
  const reason = getIneligibleReason(driver, trip, driverTrips);
  if (reason) throw httpError(409, reason);

  trip.driver_id = driverId;
});

// POST /trips/:id/unassign
const unassign = (req, res, next) => changeTrip(req, res, next, (trip) => {
  moveTo(trip, 'scheduled');
  trip.driver_id = null;
});

// POST /trips/:id/start   (only an assigned trip can start, so it always has a driver)
const start = (req, res, next) => changeTrip(req, res, next, (trip) => moveTo(trip, 'in_progress'));

// POST /trips/:id/complete
const complete = (req, res, next) => changeTrip(req, res, next, (trip) => moveTo(trip, 'completed'));

// POST /trips/:id/cancel
const cancel = (req, res, next) => changeTrip(req, res, next, (trip) => moveTo(trip, 'cancelled'));

module.exports = { assign, unassign, start, complete, cancel };
