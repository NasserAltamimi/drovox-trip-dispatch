// Runs a local MongoDB so nobody has to install it or create an Atlas account.
// It is a replica set because MongoDB transactions need one (Atlas is one too).
const fs = require('fs');
const path = require('path');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

const dbPath = path.join(__dirname, '../.localdb'); // data stays here between runs

const start = async () => {
  fs.mkdirSync(dbPath, { recursive: true });
  const db = await MongoMemoryReplSet.create({
    replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger' },
    instanceOpts: [{ port: 27018, dbPath }]
  });
  console.log('Local MongoDB is running on port 27018. Press Ctrl+C to stop.');

  process.on('SIGINT', async () => {
    await db.stop({ doCleanup: false });
    process.exit(0);
  });
};

start().catch((err) => {
  console.error('Could not start the local database:', err.message);
  process.exit(1);
});
