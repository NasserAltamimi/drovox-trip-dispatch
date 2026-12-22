const { getPrice } = require('./price');

// The shape of a trip in every response: the saved trip + its price + its full driver.
// The trip must come from .populate('driver_id').lean()
const toTripResponse = ({ driver_id, ...trip }) => ({
  ...trip,
  price: getPrice(trip),
  driver: driver_id
});

module.exports = { toTripResponse };
