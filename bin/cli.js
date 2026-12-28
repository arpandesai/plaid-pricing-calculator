#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { billingRules, estimate } from '../src/index.js';

const HELP = `Estimate your monthly Plaid bill from your own rates.

Usage
  plaid-pricing-calculator --new 1000 --rate auth=0.50 --rate transactions=0.30
  plaid-pricing-calculator rules    Show how each product is billed
  plaid-pricing-calculator mcp      Start the MCP server

Options
  --rate product=usd      Your rate for a product (repeat for each product)
  --requests product=n    Monthly calls for products billed per request
  --new n                 New bank connections each month
  --start n               Bank connections already live
  --removed n             Connections ended with /item/remove each month
  --months n              Months to project (default 12)
  --json                  Print the full result as JSON

The rates above are examples. Yours are in your Plaid Dashboard or contract.
Web version: https://www.fintegrationfs.com/plaid-pricing-calculator`;

const pairs = (list = []) =>
  Object.fromEntries(list.map((item) => {
    const [key, value] = item.split('=');
    if (!value) throw new RangeError(`Write "${item}" as product=number`);
    return [key, Number(value)];
  }));

const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      rate: { type: 'string', multiple: true },
      requests: { type: 'string', multiple: true },
      new: { type: 'string' },
      start: { type: 'string' },
      removed: { type: 'string' },
      months: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (positionals[0] === 'mcp') {
    const { startServer } = await import('../src/mcp.js');
    await startServer();
  } else if (positionals[0] === 'rules') {
    for (const [key, p] of Object.entries(billingRules.products)) {
      console.log(`${key.padEnd(26)}${p.model.padEnd(14)}per ${p.unit}`);
    }
    console.log(`\nSource: ${billingRules.source} (checked ${billingRules.checked})`);
  } else if (values.help || !values.rate) {
    console.log(HELP);
  } else {
    const result = estimate({
      rates: pairs(values.rate),
      requestsPerMonth: pairs(values.requests),
      newItemsPerMonth: Number(values.new ?? 0),
      startingItems: Number(values.start ?? 0),
      removedItemsPerMonth: Number(values.removed ?? 0),
      months: Number(values.months ?? 12),
    });
    if (values.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      for (const m of result.months) {
        console.log(`Month ${String(m.month).padEnd(4)}${String(m.billedItems).padStart(9)} connections  ${usd(m.total).padStart(14)}`);
      }
      console.log(`\nTotal over ${result.months.length} months: ${usd(result.total)}`);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
