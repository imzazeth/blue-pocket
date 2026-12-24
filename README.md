<p align="center"><img src="logo.png" alt="Blue Pocket logo" width="240"></p>

# Blue Pocket

Small purse. Hard limit.

Blue Pocket gives an AI agent a small purse on Base with an exact,
owner-approved allowance, so the agent can pay for tiny things without
risking the whole wallet.

## What "hard limit" means here — honestly

- The owner approves **one exact total allowance** in their own wallet
  in the browser demo (for example, 0.10 test USDC in total).
- That allowance is a **total cap, not a daily limit**. There is **no
  daily reset** and no automatic refill. When the approved total is
  used up, spending stops.
- A new allowance needs a **new approval by the user** in their own
  wallet. Blue Pocket never approves on the user's behalf.
- The owner can revoke the allowance; after revocation, spending stops.

## Status

Testnet only. Proof in public. Mainnet is not live and is not claimed
to be ready.

- Website: https://getbluepocket.pages.dev
- X: https://x.com/GetBluePocket
- Public repository: https://github.com/imzazeth/blue-pocket
- Builder Code test transaction verified on Base Sepolia — see
  [`PROOF.md`](PROOF.md).
- Browser demo (testnet): the user connects their own wallet and
  approves the exact allowance themselves. Nothing is signed for them.
  On 23 Dec 2026 a 0.10 test USDC exact allowance was approved, a
  payment inside it succeeded, and an extra 0.01 attempt in
  simulation was rejected. The pay hash is recorded in
  [`PROOF.md`](PROOF.md); the approve hash was not recorded.
- Website (24 Dec 2026): light one-system design, one uniform menu
  (try testnet, x402 demo, plain words, GitHub), and a live proof
  panel on Base Sepolia with filters. `site/` in this repository
  mirrors the deployed site files exactly (14 files, including
  `live-tx.js`), including the exact-allowance demo and the
  x402-style browser demo, where the user approves every payment —
  an autonomous agent paying on its own is not live. Mainnet is
  not live; an independent safety review is still pending.
- Agent + x402 server (testnet): see `agent-x402/` in this repository.
- **No token launched.** No official contract address. Anyone selling a
  Blue Pocket token is not Blue Pocket.

## Why x402

x402 lets a service answer "payment required" (HTTP 402) and lets an
agent pay a tiny amount per call. Agents paying tiny amounts again and
again need a purse that cannot be emptied by a bug, a loop, or a bad
prompt. Blue Pocket is that small purse with a hard limit.

Our local example in `examples/x402-shop/` sells example data for
$0.02 per call. The buyer agent pays call by call, warns as its purse
runs low, and the call that would pass its exact hard limit is refused
before paying. Local simulation, clearly labeled — not onchain, no
real money.

## How it works

1. The owner approves an exact total allowance in their own wallet.
2. The agent spends from that small allowance only, never the main
   wallet.
3. A spend that would pass the approved total is rejected before it is
   sent.
4. There is no daily reset. More spending needs a new user approval.
5. The owner can revoke the allowance at any time.

## Safety

- Testnet before mainnet. Play money before real money.
- No private keys or seed phrases in this repo, ever.
- Simulations in this repo are labeled as simulations. They are not
  onchain payments and not investment advice.
- See [`docs/safety.md`](docs/safety.md) and [`PROOF.md`](PROOF.md) —
  including what is **not** proven yet.

## Docs

- [`docs/how-it-works.md`](docs/how-it-works.md) — plain-language explanation
- [`docs/safety.md`](docs/safety.md) — safety rules
- [`PROOF.md`](PROOF.md) — dated proof, with honest gaps
- [`ROADMAP.md`](ROADMAP.md) — dated roadmap
- `agent-x402/` — agent + x402-style server (Base Sepolia testnet)
- `examples/x402-shop/` — local x402 example shop and buyer agent
  (simulation)
- `site/` — the deployed website files, mirrored exactly

## License

MIT
