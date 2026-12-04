// Operator-side state. Individual consent can be withdrawn even after a threshold decision.
export function proposal({minimum, expires, now}) {
  if (!Number.isSafeInteger(minimum) || minimum < 2 || !Number.isFinite(expires)
      || !Number.isFinite(now) || expires <= now) throw Error('Invalid configuration');
  const votes = new Set();
  const valid = t => Number.isFinite(t) && t >= now && t < expires;
  let confirmed = false;
  return {
    vote(owner, consent, t) {
      if (confirmed || !valid(t) || consent !== true || typeof owner !== 'string' || !owner || votes.has(owner)) return false;
      votes.add(owner);
      return true;
    },
    withdraw(owner) {
      const removed = votes.delete(owner);
      if (votes.size < minimum) confirmed = false;
      return removed;
    },
    state(t) {
      if (!valid(t)) return {count: 0, minimum, status: 'expired', reservation: false};
      const status = confirmed ? 'interest_confirmed' : votes.size >= minimum ? 'threshold_reached' : 'collecting';
      return {count: votes.size, minimum, status, reservation: false};
    },
    confirm(t, approved) {
      if (confirmed || approved !== true || !valid(t) || votes.size < minimum) return false;
      confirmed = true;
      return true;
    }
  };
}
