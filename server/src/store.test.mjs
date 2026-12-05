import { describe, it, expect } from 'vitest';
import { defaultStore } from './store.mjs';

const store = defaultStore();
const blob = JSON.stringify(store);

describe('default store seed', () => {
  it('seeds a full wishlist of items with stable ids', () => {
    expect(store.items.length).toBeGreaterThanOrEqual(10);
    const ids = new Set(store.items.map((i) => i.id));
    for (const item of store.items) expect(ids.has(item.id)).toBe(true);
  });

  it('contains exactly one wildcard "Surprise Me" card', () => {
    const wildcards = store.items.filter((i) => i.wildcard);
    expect(wildcards).toHaveLength(1);
    expect(wildcards[0].id).toBe('toys-surprise');
  });

  it('has no RSVP, invitee or vote fields anywhere (guests never track attendance)', () => {
    expect(blob).not.toMatch(/rsvp/i);
    expect(blob).not.toMatch(/elf.?squad/i);
    expect(store.rsvps).toBeUndefined();
    expect(store.invitees).toBeUndefined();
    expect(store.votes).toBeUndefined();
  });

  it('hashes the admin password instead of storing plaintext', () => {
    expect(store.config.adminPasswordHash).toMatch(/^[a-f0-9]{64}$/);
    expect(store.config.adminPasswordHash).not.toBe('admin123');
  });

  it('never exposes guest pricing guidance in the public copy fields', () => {
    for (const item of store.items) {
      if (!item.wildcard && item.note) {
        expect(item.note).not.toMatch(/\$/);
      }
    }
  });

  it('claims and events start empty', () => {
    expect(store.claims).toEqual([]);
    expect(store.events).toEqual([]);
  });
});
