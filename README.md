# Plaid pricing calculator

Estimate your monthly Plaid API bill from your own rates, as a library, a command line tool or an MCP server for AI assistants.

Prefer a web page? Use the [Plaid pricing calculator](https://www.fintegrationfs.com/plaid-pricing-calculator).

This is an independent project by FintegrationFS. It is not made or endorsed by Plaid.

## How Plaid bills each product

| Product | Billed |
|---|---|
| Auth, Identity | Once per new Item (a bank connection) |
| Transactions, Liabilities, Investments Holdings, Investments Transactions | Monthly, for every Item still connected |
| Balance, Identity Match, Transactions Refresh | Per successful call |
| Assets | Per report, varying with Items and days of history |

Source: [Plaid's billing documentation](https://plaid.com/docs/account/billing/), checked December 28, 2026. Plaid does not publish its rates, so this tool never guesses them. Yours are in your Plaid Dashboard or contract.

**The cost people miss:** monthly products keep billing until you call `/item/remove`, even if a user never opens your app again. Adding 1,000 connections a month at an example rate of $0.30 costs $300 in month 1 and $3,600 in month 12.

## Command line

```bash
npx plaid-pricing-calculator --new 1000 --rate auth=0.50 --rate transactions=0.30
npx plaid-pricing-calculator rules
```

The rates here are examples. Run with `--help` for every option.

## Library

```js
import { estimate } from 'plaid-pricing-calculator';

const result = estimate({
  rates: { auth: 0.5, transactions: 0.3, balance: 0.1 },
  newItemsPerMonth: 1000,
  removedItemsPerMonth: 200,
  requestsPerMonth: { balance: 500 },
  months: 12,
});

console.log(result.firstMonth, result.lastMonth, result.total);
```

## MCP server

Add this to your AI assistant's MCP settings, then ask "What will Plaid cost me?"

```json
{
  "mcpServers": {
    "plaid-pricing-calculator": {
      "command": "npx",
      "args": ["-y", "plaid-pricing-calculator", "mcp"]
    }
  }
}
```

It runs on your computer, needs no API key and sends nothing anywhere.

## License

MIT
