export function formatCurrencyLkr(amount) {
  if (amount === '' || amount === null || amount === undefined) return '—';
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) return String(amount);
  return `LKR ${numeric.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatActorLabel(actor) {
  if (!actor) return 'SCBC Portal Session (Pending Auth)';
  if (typeof actor === 'string') return actor;
  return actor.displayName || actor.email || actor.uid || 'Authenticated Operator';
}

export function buildActorSnapshot(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email || null,
    displayName: user.displayName || null,
  };
}
