// The Express app without starting it, so the tests can use it too.
const express = require('express');
const cors = require('cors');
const tripRoutes = require('./routes/tripRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL })); // lets the React page call this API
app.use(express.json());
app.use(tripRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler); // must be last

module.exports = app;
