const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // "D1"
  name: { type: String, required: true, trim: true },
  vehicle: {
    type: { type: String, required: true },
    seats: { type: Number, required: true, min: 1 }
  },
  active: { type: Boolean, required: true }
});

module.exports = mongoose.model('Driver', driverSchema);
