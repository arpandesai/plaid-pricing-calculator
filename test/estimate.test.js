import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimate } from '../src/index.js';

test('one-time products bill only new Items', () => {
  const r = estimate({ rates: { auth: 0.5 }, startingItems: 5000, newItemsPerMonth: 100, months: 2 });
  assert.deepEqual(r.months.map((m) => m.total), [50, 50]);
});

test('subscriptions grow with every Item still connected', () => {
  const r = estimate({ rates: { transactions: 0.3 }, newItemsPerMonth: 1000, months: 3 });
  assert.deepEqual(r.months.map((m) => m.total), [300, 600, 900]);
  assert.equal(r.total, 1800);
});

test('removed Items stop billing from the next month', () => {
  const r = estimate({ rates: { transactions: 1 }, startingItems: 100, removedItemsPerMonth: 40, months: 4 });
  assert.deepEqual(r.months.map((m) => m.billedItems), [100, 60, 20, 0]);
});

test('per-request products bill calls', () => {
  const r = estimate({ rates: { balance: 0.1 }, requestsPerMonth: { balance: 500 }, months: 1 });
  assert.equal(r.total, 50);
});

test('bad input is refused', () => {
  assert.throws(() => estimate({ rates: { nope: 1 } }), /Unknown product/);
  assert.throws(() => estimate({ rates: { toString: 1 } }), /Unknown product/);
  assert.throws(() => estimate({ rates: { auth: -1 } }), /0 or more/);
  assert.throws(() => estimate({ rates: { auth: 1 }, requestsPerMonth: { balance: 5 } }), /Add a rate/);
  assert.throws(() => estimate({ rates: { auth: 1 }, requestsPerMonth: { auth: 5 } }), /billed per Item/);
  assert.throws(() => estimate({ rates: { auth: 1 }, months: 0 }), /months/);
});
