const { getPrice } = require('../src/utils/price');
const { isConflict, getIneligibleReason } = require('../src/utils/eligibility');
const { canMove } = require('../src/utils/status');

const makeTrip = (time, duration_min, extra = {}) => ({
  _id: 'T-new', start_time: new Date(`2026-12-15T${time}:00+03:00`),
  duration_min, passengers: 2, status: 'assigned', ...extra
});
const driver = { _id: 'D1', active: true, vehicle: { type: 'sedan', seats: 4 } };

describe('price', () => {
  test.each([
    ['normal trip', 2, 12, '31.00'],
    ['minimum is 20', 3, 4, '20.00'],
    ['5 passengers: no extra', 5, 30, '62.50'],
    ['6 passengers: +15%, and 71.875 rounds up', 6, 30, '71.88'],
    ['unknown distance: no price', 1, null, null]
  ])('%s', (_name, passengers, distance_km, expected) => {
    expect(getPrice({ passengers, distance_km })).toBe(expected);
  });
});

describe('conflict', () => {
  const first = makeTrip('10:00', 30); // ends 10:30

  test('exactly 15 minutes apart is allowed', () => {
    expect(isConflict(first, makeTrip('10:45', 20))).toBe(false);
  });
  test('14 minutes apart is a conflict, in both orders', () => {
    const second = makeTrip('10:44', 20);
    expect(isConflict(first, second)).toBe(true);
    expect(isConflict(second, first)).toBe(true);
  });
  test('a short trip inside a long trip is a conflict', () => {
    expect(isConflict(makeTrip('10:00', 120), makeTrip('10:30', 10))).toBe(true);
  });
  test('a trip that passes midnight still conflicts', () => {
    const nextDay = { ...first, start_time: new Date('2026-12-16T00:40:00+03:00') };
    expect(isConflict(makeTrip('23:30', 60), nextDay)).toBe(true);
  });
});

describe('driver eligibility', () => {
  const trip = makeTrip('10:00', 25);

  test('a free driver is eligible, even when the seats match exactly', () => {
    expect(getIneligibleReason(driver, { ...trip, passengers: 4 }, [])).toBeNull();
  });
  test('an inactive driver is not', () => {
    expect(getIneligibleReason({ ...driver, active: false }, trip, [])).toMatch('not active');
  });
  test('a small vehicle is not', () => {
    expect(getIneligibleReason(driver, { ...trip, passengers: 5 }, [])).toMatch('4 seats');
  });
  test('a driver with a conflict is not, but a cancelled trip does not count', () => {
    const other = makeTrip('10:15', 35, { _id: 'T-1004' });
    expect(getIneligibleReason(driver, trip, [other])).toMatch('T-1004');
    expect(getIneligibleReason(driver, trip, [{ ...other, status: 'cancelled' }])).toBeNull();
  });
});

describe('status', () => {
  test.each([
    ['scheduled', 'assigned'], ['assigned', 'in_progress'], ['in_progress', 'completed'],
    ['assigned', 'scheduled'], ['scheduled', 'cancelled'], ['assigned', 'cancelled']
  ])('%s -> %s is allowed', (from, to) => expect(canMove(from, to)).toBe(true));

  test.each([
    ['scheduled', 'in_progress'], ['in_progress', 'cancelled'], ['in_progress', 'scheduled'],
    ['completed', 'in_progress'], ['cancelled', 'scheduled']
  ])('%s -> %s is not allowed', (from, to) => expect(canMove(from, to)).toBe(false));
});
