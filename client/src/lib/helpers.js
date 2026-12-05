/** Shared helpers for the wishlist UI. */

export function isFull(item) {
  if (item.wildcard) return false;
  const needed = Number(item.needed) || 1;
  const claimedUnits = Number(item.claimedUnits) || 0;
  const funded = Number(item.funded) || 0;
  const total = (Number(item.priceSGD) || 1) * Math.max(1, needed);
  if (claimedUnits >= needed) return true;
  return funded >= total;
}

export function remainingUnits(item) {
  return Math.max(0, (Number(item.needed) || 1) - (Number(item.claimedUnits) || 0));
}