// Runs the real API against a real (temporary) MongoDB.
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const app = require('../src/app');
const Trip = require('../src/models/Trip');
const Driver = require('../src/models/Driver');
const { cleanTrips } = require('../src/utils/cleanData');
const { NOW } = require('../src/config/clock');
const rawDrivers = require('../../data/drivers.json');
const rawTrips = require('../../data/trips.json');

const drivers = rawDrivers.map(({ id, ...fields }) => ({ _id: id, ...fields }));
let db, server, url;

beforeAll(async () => {
  db = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  await mongoose.connect(db.getUri(), { serverSelectionTimeoutMS: 5000 });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  url = `http://127.0.0.1:${server.address().port}`;
}, 60000);

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await db.stop();
});

beforeEach(async () => {
  await Trip.deleteMany();
  await Driver.deleteMany();
  await Driver.insertMany(drivers);
  await Trip.insertMany(cleanTrips(rawTrips, drivers, NOW).trips);
});

const get = async (path) => {
  const res = await fetch(url + path);
  return { status: res.status, body: await res.json() };
};
const post = async (path, body = {}) => {
  const res = await fetch(url + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
};

test('GET /trips: sorted, filtered and searchable', async () => {
  const { body } = await get('/trips');
  const times = body.map((t) => t.start_time);
  expect(body).toHaveLength(13);
  expect(times).toEqual([...times].sort());
  expect(body.find((t) => t._id === 'T-1004')).toMatchObject({ price: '45.00', driver: { _id: 'D1' } });
  expect((await get('/trips?status=assigned')).body).toHaveLength(1);
  expect((await get(`/trips?search=${encodeURIComponent('ريم')}`)).body[0]._id).toBe('T-1002');
});

test('GET /trips/:id/drivers explains who cannot be chosen', async () => {
  const { body } = await get('/trips/T-1003/drivers');
  expect(body.map((d) => d.eligible)).toEqual([false, true, true, false, true]);
  expect(body[0].reason).toMatch('T-1004');
});

test('GET /summary', async () => {
  const { body } = await get('/summary');
  expect(body.counts).toEqual({ scheduled: 9, assigned: 1, in_progress: 1, completed: 1, cancelled: 1 });
  expect(body.upcoming_without_driver).toBe(8); // T-1010 is not upcoming, its time has passed
});

test('a trip goes through its whole life, then cannot be cancelled', async () => {
  expect((await post('/trips/T-1003/assign', { driver_id: 'D2' })).body.driver._id).toBe('D2');
  expect((await post('/trips/T-1003/start')).body.status).toBe('in_progress');
  expect((await post('/trips/T-1003/complete')).body.status).toBe('completed');
  expect((await post('/trips/T-1003/cancel')).status).toBe(409);
});

test('unassign removes the driver', async () => {
  const { body } = await post('/trips/T-1004/unassign');
  expect(body).toMatchObject({ status: 'scheduled', driver: null });
});

test('the server rejects bad requests and saves nothing', async () => {
  expect((await post('/trips/T-1003/start')).status).toBe(409); // no driver
  expect((await post('/trips/T-1003/assign', { driver_id: 'D1' })).status).toBe(409); // conflict
  expect((await post('/trips/T-1003/assign', { driver_id: 'D4' })).status).toBe(409); // inactive
  expect((await post('/trips/T-1005/assign', { driver_id: 'D2' })).status).toBe(409); // seats
  expect((await post('/trips/T-1003/assign')).status).toBe(400);
  expect((await post('/trips/T-1003/assign', { driver_id: 'D9' })).status).toBe(404);
  expect((await post('/trips/T-9999/start')).status).toBe(404);
  expect(await Trip.findById('T-1003').lean()).toMatchObject({ status: 'scheduled', driver_id: null });
});

test('two dispatchers, same driver, overlapping trips: only one succeeds', async () => {
  for (let round = 0; round < 20; round++) {
    // T-1005 is 11:00-11:50 and T-1006 is 11:30-11:50
    const results = await Promise.all([
      post('/trips/T-1005/assign', { driver_id: 'D3' }),
      post('/trips/T-1006/assign', { driver_id: 'D3' })
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await Trip.countDocuments({ driver_id: 'D3' })).toBe(1);

    const winner = results[0].status === 200 ? 'T-1005' : 'T-1006';
    await post(`/trips/${winner}/unassign`);
  }
}, 30000);
