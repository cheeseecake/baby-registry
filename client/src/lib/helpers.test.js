import { describe, it, expect } from 'vitest';
import { isFull, remainingUnits } from './helpers.js';

const item = (overrides) => ({
  id: 'test-item',
  needed: 3,
  claimedUnits: 0,
  funded: 0,
  priceSGD: 10,
  ...overrides
});

describe('isFull()', () => {
  it('is false for a fresh item', () => {
    expect(isFull(item())).toBe(false);
  });

  it('is true once all units are claimed', () => {
    expect(isFull(item({ claimedUnits: 3 }))).toBe(true);
  });

  it('is true once the estimated value is funded via PayNow', () => {
    expect(isFull(item({ funded: 30 }))).toBe(true);
  });

  it('wildcard/surprise cards never lock out, however many units are claimed', () => {
    expect(isFull(item({ wildcard: true, claimedUnits: 99 }))).toBe(false);
  });
});

describe('remainingUnits()', () => {
  it('returns the full need for a fresh item', () => {
    expect(remainingUnits(item())).toBe(3);
  });

  it('counts down as units are claimed', () => {
    expect(remainingUnits(item({ claimedUnits: 1 }))).toBe(2);
  });

  it('never goes negative', () => {
    expect(remainingUnits(item({ claimedUnits: 5 }))).toBe(0);
  });
});
