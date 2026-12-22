const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// All requests go through here, so API errors are handled in one place.
const request = async (path, options) => {
  let response;
  try {
    response = await fetch(API_URL + path, options);
  } catch {
    throw new Error('Cannot reach the server. Is it running?');
  }

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
};

export const getTrips = (status, search) =>
  request(`/trips?${new URLSearchParams({ status, search })}`);

export const getSummary = () => request('/summary');

export const getDrivers = (tripId) => request(`/trips/${tripId}/drivers`);

// action: assign, unassign, start, complete or cancel
export const changeTrip = (tripId, action, body = {}) =>
  request(`/trips/${tripId}/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
