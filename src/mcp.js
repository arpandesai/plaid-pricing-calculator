import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { billingRules, estimate } from './index.js';

const text = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });
const products = Object.keys(billingRules.products);
const amounts = z.partialRecord(z.enum(products), z.number().min(0));

export async function startServer() {
  const server = new McpServer({ name: 'plaid-pricing-calculator', version: '1.0.0' });

  server.registerTool(
    'plaid_billing_rules',
    {
      title: 'Plaid billing rules',
      description: 'How each Plaid product is billed: once per Item, monthly per Item, or per request. Does not include rates, which Plaid does not publish.',
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => text(billingRules),
  );

  server.registerTool(
    'estimate_plaid_cost',
    {
      title: 'Estimate Plaid cost',
      description: 'Estimate a Plaid bill month by month from the user\'s own rates. Ask the user for the rates in their Plaid Dashboard or quote; never guess them.',
      inputSchema: {
        rates: amounts.describe('USD rate for each product in use'),
        newItemsPerMonth: z.number().min(0).describe('New bank connections each month'),
        startingItems: z.number().min(0).default(0).describe('Bank connections already live'),
        removedItemsPerMonth: z.number().min(0).default(0).describe('Connections ended with /item/remove each month'),
        requestsPerMonth: amounts.default({}).describe('Monthly calls for products billed per request'),
        months: z.number().int().min(1).max(60).default(12),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => text(estimate(input)),
  );

  await server.connect(new StdioServerTransport());
}
