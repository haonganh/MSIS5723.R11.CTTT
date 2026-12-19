import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateId } from './ids.js';

describe('ids.ts', () => {
  it('generates unique uppercase alphanumeric IDs <= 20 chars with given prefix', () => {
    const prefixes = ['U', 'BK', 'P', 'R'] as const;
    const seen = new Set<string>();
    for (const prefix of prefixes) {
      for (let i = 0; i < 200; i++) {
        const id = generateId(prefix);
        assert.ok(id.startsWith(prefix), `expected ${id} to start with ${prefix}`);
        assert.ok(id.length <= 20, `expected ${id} length <= 20, got ${id.length}`);
        assert.match(id, /^[A-Z0-9]+$/);
        assert.ok(!seen.has(id), `duplicate id ${id}`);
        seen.add(id);
      }
    }
  });
});
