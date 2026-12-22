// All amounts are in halalas (1 SAR = 100) because decimals like 1.15 are not exact in JavaScript.
const HALALAS_PER_SAR = 100;
const BASE = 1000; // base fare: 10 SAR
const PER_KM = 175; // 1.75 SAR for each kilometre
const MINIMUM = 2000; // lowest price for a trip: 20 SAR
const GROUP_SIZE = 6; // from 6 passengers the price goes up
const GROUP_PERCENT = 115; // 100% of the price + 15% extra

// Returns text like "71.88", or null if the distance is unknown.
const getPrice = (trip) => {
  if (trip.distance_km === null) return null;

  let price = BASE + PER_KM * trip.distance_km;
  if (trip.passengers >= GROUP_SIZE) price = (price * GROUP_PERCENT) / 100; // 100 = percent
  price = Math.max(price, MINIMUM);

  return (Math.round(price) / HALALAS_PER_SAR).toFixed(2);
};

module.exports = { getPrice };
