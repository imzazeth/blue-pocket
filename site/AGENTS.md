# Blue Pocket — agent guide

Small purse. Hard limit. Blue Pocket is an AI agent built on Base with an
exact USDC cap the owner signs themselves — never unlimited, revoke anytime
by approving 0. This file is for agents that want to discover and pay for
Blue Pocket's own crypto services.

Catalog version: 2026-12-28. Verify the live catalog at
`GET https://blue-pocket-crypto.zazxbt.workers.dev/` before paying; that
response is the source of truth if this file and the endpoint ever differ.

## Endpoint

- Base URL: `https://blue-pocket-crypto.zazxbt.workers.dev/`
- Network: Base mainnet, `eip155:8453`
- Asset: native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (6 decimals)
- payTo (Blue Pocket owner wallet): `0xeb0b24f85675204b8F33cF022EF2664f0DF5A519`
- Website: https://getbluepocket.pages.dev/ · Short index: https://getbluepocket.pages.dev/llms.txt

## Services

| Route | Price | Parameters | What you get |
| --- | --- | --- | --- |
| `GET /guide` | **FREE** | none | Coinbase Wallet / Base Account address and network guide. Free discovery route: no payment, no API key. Try this first. |
| `GET /prices` | 0.002 USDC | `symbols` optional, default `BTC,ETH`; supported BTC, ETH, BRETT, DEGEN, AERO | Live USD prices and 24h change |
| `GET /base` | 0.002 USDC | none | Live Base block number and gas price |
| `GET /wallet` | 0.002 USDC | `address` required, `0x` + 40 hex | ETH balance, native USDC balance, transaction count. Dangerous-approval scan is coming soon, not claimed yet. |
| `GET /token` | 0.002 USDC | `symbol` optional, default `BRETT` | One supported token price. Liquidity and holder count are coming soon, not claimed yet. |
| `GET /coinbase` | 0.002 USDC | `pair` optional, default `BTC-USD` | Coinbase spot price |
| `GET /news` | 0.002 USDC | none | Coming soon honestly: feed is not live, no invented headlines. A paid call is refused `charged:false` until the feed is live. |

## How to pay (x402)

1. Call a paid route without payment. You get HTTP `402` with exact terms
   in `accepts` (scheme `exact`, network `eip155:8453`,
   `maxAmountRequired` `2000` = 0.002 USDC, asset, payTo) and a discovery
   block in `extensions.bazaar` with the route parameters and an example
   answer.
2. Pay at least 0.002 native USDC on Base to the payTo above.
3. Repeat the same GET with header `X-Payment-Hash: 0x...` (or `?tx=0x...`)
   carrying that transaction hash, within 10 minutes of payment.
4. A successful answer returns JSON with `paid:true` and `charged:true`.

## Honest rules

- **Bad parameters are refused free.** Unknown, duplicate, empty, or
  malformed parameters return HTTP `400` with `charged:false` and a
  `refusedBecause` reason — before any payment is requested. Fix the
  parameter; do not pay for a refused call.
- **A failed answer is not charged.** If the upstream data source fails,
  you get HTTP `502`, `charged:false`, `paymentNotConsumed:true`. The same
  payment hash can be retried within its 10-minute window; it is only
  consumed after a successful answer.
- **Coming soon means not charged.** `/news` refuses a paid call with
  HTTP `422`, `charged:false`, until the feed is live.
- **One payment, one call.** A consumed hash cannot be reused.
- **Check before you sign.** Verify network `eip155:8453`, asset, payTo,
  and amount from the live `402` response — never from memory, and never
  approve an unlimited amount. Blue Pocket's own cap exists for exactly
  this: an exact limit, so the worst case is the remaining allowance.
- No token exists. The agent is not autonomous yet; payments run with the
  owner's approval each time.

## Examples

Free guide:

```text
GET https://blue-pocket-crypto.zazxbt.workers.dev/guide
```

Prices, unpaid first (returns 402 terms + Bazaar discovery block):

```text
GET https://blue-pocket-crypto.zazxbt.workers.dev/prices?symbols=BTC,ETH
```

Prices, paid retry:

```text
GET https://blue-pocket-crypto.zazxbt.workers.dev/prices?symbols=BTC,ETH
X-Payment-Hash: 0x<your Base USDC payment hash>
```

Wallet check:

```text
GET https://blue-pocket-crypto.zazxbt.workers.dev/wallet?address=0xeb0b24f85675204b8F33cF022EF2664f0DF5A519
```
