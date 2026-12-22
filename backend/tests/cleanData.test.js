const { cleanTrips } = require('../src/utils/cleanData');
const { NOW } = require('../src/config/clock');
const rawDrivers = require('../../data/drivers.json');
const rawTrips = require('../../data/trips.json');

const drivers = rawDrivers.map(({ id, ...fields }) => ({ _id: id, ...fields }));
const { trips, issues } = cleanTrips(rawTrips, drivers, NOW);
const trip = (id) => trips.find((t) => t._id === id);
const goodTrip = rawTrips.find((t) => t.id === 'T-1003');
const cleanOne = (changes) => cleanTrips([{ ...goodTrip, ...changes }], drivers, NOW);

test('14 records become 13 trips because T-1006 is duplicated', () => {
  expect(trips).toHaveLength(13);
  expect(trip('T-1006').start_time.toISOString()).toBe('2026-12-15T08:30:00.000Z');
  expect(trip('T-1006').warnings).toEqual(['Another copy in the file starts at 12:30. Confirm the time.']);
});

test('a trip assigned to an inactive driver goes back to scheduled', () => {
  expect(trip('T-1012')).toMatchObject({ status: 'scheduled', driver_id: null });
});

test('passengers written as text becomes a number', () => {
  expect(trip('T-1013').passengers).toBe(3);
});

test('a trip without a distance is kept, with the distance unknown', () => {
  expect(trip('T-1008').distance_km).toBeNull();
});

test('a +03:00 time is stored as the same moment in UTC', () => {
  expect(trip('T-1009').start_time.toISOString()).toBe('2026-12-15T10:00:00.000Z');
});

test('every known problem is recorded', () => {
  const ids = [...new Set(issues.map((i) => i.record_id))].sort();
  expect(ids).toEqual(['T-1006', 'T-1007', 'T-1008', 'T-1009', 'T-1010', 'T-1012', 'T-1013']);
});

test.each([
  ['bad date', { start_time: 'tomorrow' }],
  ['time written as a number', { start_time: 1797000000000 }],
  ['missing id', { id: undefined }],
  ['zero passengers', { passengers: 0 }],
  ['2.5 passengers', { passengers: 2.5 }],
  ['unknown status', { status: 'flying' }]
])('rejects a bad record: %s', (_name, changes) => {
  const result = cleanOne(changes);
  expect(result.trips).toHaveLength(0);
  expect(result.issues[0].action).toBe('rejected');
});

test('an empty record is rejected and does not crash the import', () => {
  const result = cleanTrips([null, goodTrip], drivers, NOW);
  expect(result.trips).toHaveLength(1);
  expect(result.issues[0].action).toBe('rejected');
});

test.each([-5, '12', undefined])('a distance of %p is kept as unknown, with a warning', (distance_km) => {
  const result = cleanOne({ distance_km });
  expect(result.trips[0].distance_km).toBeNull();
  expect(result.trips[0].warnings).toHaveLength(1);
});
