'use strict';

function presentEvent(event) {
  const obj = event && typeof event.toObject === 'function' ? event.toObject() : { ...event };
  const participants = Array.isArray(obj.participants) ? obj.participants : [];
  const participantCount = participants.length;
  const capacity = Number(obj.capacity) || 0;

  delete obj.__v;

  return {
    ...obj,
    participantCount,
    remainingSeats: Math.max(0, capacity - participantCount),
  };
}

module.exports = { presentEvent };
