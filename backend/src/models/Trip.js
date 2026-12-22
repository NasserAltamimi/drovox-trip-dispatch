const mongoose = require('mongoose');

const STATUSES = ['scheduled', 'assigned', 'in_progress', 'completed', 'cancelled'];

const tripSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // "T-1001"
  passenger_name: { type: String, required: true, trim: true },
  pickup: { type: String, default: null },
  dropoff: { type: String, default: null },
  start_time: { type: Date, required: true }, // MongoDB stores dates in UTC
  duration_min: { type: Number, required: true, min: 1 },
  passengers: { type: Number, required: true, min: 1 },
  distance_km: { type: Number, default: null, min: 0 }, // null = unknown, so no price
  status: { type: String, required: true, enum: STATUSES },
  driver_id: { type: String, ref: 'Driver', default: null },
  warnings: { type: [String], default: [] } // import problems the dispatcher should see
});

const Trip = mongoose.model('Trip', tripSchema);
Trip.STATUSES = STATUSES;

module.exports = Trip;
