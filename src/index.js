import { readFileSync } from 'node:fs';

export const billingRules = JSON.parse(
  readFileSync(new URL('../billing-rules.json', import.meta.url), 'utf8'),
);

const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function amount(value, name) {
  const n = value ?? 0;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) {
    throw new RangeError(`${name} must be a number of 0 or more`);
  }
  return n;
}

/**
 * Estimate a Plaid bill, month by month.
 *
 * Subscription products are billed for every Item that is still connected,
 * whether or not you call the API, until you call /item/remove.
 */
export function estimate({
  rates = {},
  newItemsPerMonth = 0,
  startingItems = 0,
  removedItemsPerMonth = 0,
  requestsPerMonth = {},
  months = 12,
} = {}) {
  const added = amount(newItemsPerMonth, 'newItemsPerMonth');
  const removed = amount(removedItemsPerMonth, 'removedItemsPerMonth');
  let connected = amount(startingItems, 'startingItems');
  if (!Number.isInteger(months) || months < 1 || months > 60) {
    throw new RangeError('months must be a whole number from 1 to 60');
  }

  const { products } = billingRules;
  for (const key of [...Object.keys(rates), ...Object.keys(requestsPerMonth)]) {
    if (!Object.hasOwn(products, key)) {
      throw new RangeError(`Unknown product "${key}". Use one of: ${Object.keys(products).join(', ')}`);
    }
  }
  for (const key of Object.keys(requestsPerMonth)) {
    if (rates[key] === undefined) throw new RangeError(`Add a rate for "${key}"`);
    if (['one_time', 'subscription'].includes(products[key].model)) {
      throw new RangeError(`"${key}" is billed per Item, not per request`);
    }
  }

  const schedule = [];
  for (let month = 1; month <= months; month += 1) {
    // Items removed during a month are still billed for it: Plaid does not pro-rate.
    const billed = connected + added;
    const breakdown = {};
    let total = 0;
    for (const [key, rawRate] of Object.entries(rates)) {
      const rate = amount(rawRate, `rates.${key}`);
      const { model } = products[key];
      const units =
        model === 'one_time' ? added
        : model === 'subscription' ? billed
        : amount(requestsPerMonth[key], `requestsPerMonth.${key}`);
      const cost = rate * units;
      breakdown[key] = round(cost);
      total += cost;
    }
    schedule.push({ month, billedItems: billed, total: round(total), breakdown });
    connected = Math.max(0, billed - removed);
  }

  return {
    firstMonth: schedule[0].total,
    lastMonth: schedule.at(-1).total,
    total: round(schedule.reduce((sum, m) => sum + m.total, 0)),
    months: schedule,
  };
}
