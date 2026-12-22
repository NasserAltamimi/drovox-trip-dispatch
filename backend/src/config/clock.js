// The task fixes "now" at 9:30 AM Riyadh time. Never use the machine's clock.
const NOW = new Date('2026-12-15T09:30:00+03:00');

// Today in Riyadh, from midnight to midnight.
const DAY_START = new Date('2026-12-15T00:00:00+03:00');
const DAY_END = new Date('2026-12-16T00:00:00+03:00');

module.exports = { NOW, DAY_START, DAY_END };
