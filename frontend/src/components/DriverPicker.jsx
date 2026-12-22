import { useEffect, useState } from 'react';
import { getDrivers } from '../api';

// Lists every driver. Ineligible drivers are disabled, with the reason next to them.
function DriverPicker({ tripId, onPick, onError }) {
  const [drivers, setDrivers] = useState([]);

  useEffect(() => {
    getDrivers(tripId)
      .then(setDrivers)
      .catch((err) => onError(err.message));
  }, [tripId]);

  return (
    <ul className="drivers">
      {drivers.map((driver) => (
        <li key={driver._id}>
          <button disabled={!driver.eligible} onClick={() => onPick(driver._id)}>
            {driver.name} ({driver.vehicle.type}, {driver.vehicle.seats} seats)
          </button>
          {driver.reason && <span className="reason">{driver.reason}</span>}
        </li>
      ))}
    </ul>
  );
}

export default DriverPicker;
