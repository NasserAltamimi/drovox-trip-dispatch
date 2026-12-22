import { useState } from 'react';
import DriverPicker from './DriverPicker';

// Which buttons to show for each status. The server still checks every request.
const ACTIONS = {
  scheduled: ['cancel'],
  assigned: ['start', 'unassign', 'cancel'],
  in_progress: ['complete'],
  completed: [],
  cancelled: []
};

const formatTime = (date) =>
  new Date(date).toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Riyadh', // always Riyadh, whatever the user's computer says
    hour: '2-digit',
    minute: '2-digit'
  });

function TripRow({ trip, onAction, onError }) {
  const [isPicking, setIsPicking] = useState(false);

  const handlePick = (driverId) => {
    setIsPicking(false);
    onAction(trip._id, 'assign', { driver_id: driverId });
  };

  return (
    <tr>
      <td>{formatTime(trip.start_time)}</td>
      <td>
        {trip.passenger_name} ({trip.passengers})
        {trip.warnings.map((warning) => (
          <div key={warning} className="warning">⚠ {warning}</div>
        ))}
      </td>
      <td>{trip.pickup} ← {trip.dropoff || '?'}</td>
      <td>{trip.price ? `${trip.price} SAR` : 'No price'}</td>
      <td>{trip.status}</td>
      <td>{trip.driver ? trip.driver.name : '-'}</td>
      <td>
        {trip.status === 'scheduled' && (
          <button onClick={() => setIsPicking(!isPicking)}>
            {isPicking ? 'close' : 'assign'}
          </button>
        )}
        {ACTIONS[trip.status].map((action) => (
          <button key={action} onClick={() => onAction(trip._id, action)}>{action}</button>
        ))}
        {isPicking && <DriverPicker tripId={trip._id} onPick={handlePick} onError={onError} />}
      </td>
    </tr>
  );
}

export default TripRow;
