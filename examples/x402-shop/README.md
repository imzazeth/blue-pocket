# Blue Pocket — x402 example shop and buyer agent

**Local simulation. Not onchain.** No wallet, no real money, no token.
This shows the shape of Blue Pocket: an agent pays small amounts for data,
and a hard limit stops it before it can overspend.

## What is here

- `shop.mjs` — one example data shop, like the small services agents pay
  on x402 marketplaces. It sells tokenized-stock data for **$0.02 per call**.
  A call without payment gets **HTTP 402** with the price. A call with a
  simulated payment proof gets the example data. The same proof twice is
  rejected as a replay.
- `agent.mjs` — the buyer agent with a small purse and a **hard limit**
  ($0.10 exact total in this demo — not a daily limit, no daily reset). It pays call by call, writes every call to
  `ledger.json` (what, how much, how much limit is left), warns when the
  purse runs low, and stops cleanly: the call that would pass the hard
  limit is refused **before** paying.
- `test.mjs` — automated tests for all of the above.

## Try it yourself

```bash
cd examples/x402-shop
node test.mjs      # run the tests
node shop.mjs      # terminal 1: the example shop
node agent.mjs     # terminal 2: watch the agent pay until the hard limit stops it
```

Delete `ledger.json` to start the purse fresh.

## Honest labels

- The payment proof here is a local simulation header. No USDC moves.
- The stock data is example data, not a live price.
- Real x402 payment on Base is a later, separate step, testnet first.
