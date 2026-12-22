import { useEffect, useState } from 'react';
import { changeTrip, getSummary, getTrips } from './api';
import TripRow from './components/TripRow';

const MIN_SEARCH_LENGTH = 3; // shorter searches are not sent, so the API is not called on every letter
const STATUSES = ['scheduled', 'assigned', 'in_progress', 'completed', 'cancelled'];

function App() {
  const [trips, setTrips] = useState([]);
  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const activeSearch = search.trim().length >= MIN_SEARCH_LENGTH ? search.trim() : '';

  const load = async () => {
    try {
      const [newTrips, newSummary] = await Promise.all([getTrips(status, activeSearch), getSummary()]);
      setTrips(newTrips);
      setSummary(newSummary);
    } catch (err) {
      setError(err.message);
    }
  };

  // Load at the start, and again when the filter or the search changes.
  useEffect(() => {
    load();
  }, [status, activeSearch]);

  const handleAction = async (tripId, action, body) => {
    setError('');
    try {
      await changeTrip(tripId, action, body);
    } catch (err) {
      setError(`${tripId}: ${err.message}`);
    }
    load(); // also after an error: another dispatcher may have changed the trip
  };

  return (
    <main>
      <h1>Today's trips</h1>

      {summary && (
        <p>
          {STATUSES.map((s) => `${s}: ${summary.counts[s]}`).join(' | ')}
          {' | '}
          <strong>upcoming without driver: {summary.upcoming_without_driver}</strong>
        </p>
      )}

      {error && (
        <p className="error" role="alert">
          {error} <button onClick={() => setError('')}>close</button>
        </p>
      )}

      <label>
        Status{' '}
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">all</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>{' '}
      <label>
        Passenger{' '}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`at least ${MIN_SEARCH_LENGTH} letters`}
        />
      </label>

      <table>
        <thead>
          <tr>
            <th>Time (Riyadh)</th>
            <th>Passenger</th>
            <th>Route</th>
            <th>Price</th>
            <th>Status</th>
            <th>Driver</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {trips.map((trip) => (
            <TripRow key={trip._id} trip={trip} onAction={handleAction} onError={setError} />
          ))}
        </tbody>
      </table>
      {trips.length === 0 && <p>No trips found.</p>}
    </main>
  );
}

export default App;
