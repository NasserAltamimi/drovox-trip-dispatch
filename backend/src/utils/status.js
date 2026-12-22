// For each status: where the trip can go next.
const NEXT = {
  scheduled: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'scheduled', 'cancelled'], // scheduled = unassign
  in_progress: ['completed'],
  completed: [],
  cancelled: []
};

const canMove = (from, to) => NEXT[from].includes(to);

module.exports = { canMove };
