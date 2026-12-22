// Loads data/*.json into the database. Running it again resets the database to the files.
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const { NOW } = require('../src/config/clock');
const Driver = require('../src/models/Driver');
const Trip = require('../src/models/Trip');
const ImportIssue = require('../src/models/ImportIssue');
const { cleanTrips } = require('../src/utils/cleanData');

const readJson = (file) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, '../../data', file), 'utf8'));

const run = async () => {
  // MongoDB uses _id instead of id. The Driver model validates the rest.
  const drivers = readJson('drivers.json').map(({ id, ...fields }) => ({ _id: id, ...fields }));
  const { trips, issues } = cleanTrips(readJson('trips.json'), drivers, NOW);

  await connectDB();

  // All or nothing: if any insert fails, the old data stays.
  await mongoose.connection.transaction(async (session) => {
    await Driver.deleteMany({}, { session });
    await Trip.deleteMany({}, { session });
    await ImportIssue.deleteMany({}, { session });
    await Driver.insertMany(drivers, { session });
    await Trip.insertMany(trips, { session });
    await ImportIssue.insertMany(issues, { session });
  });

  console.log(`Imported ${drivers.length} drivers and ${trips.length} trips.`);
  console.log(`Problems found: ${issues.length}`);
  issues.forEach((i) => console.log(`- ${i.record_id}: ${i.problem} -> ${i.action}`));
};

run()
  .catch((err) => {
    console.error('Import failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
