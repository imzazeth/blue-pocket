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

Live on Base with a tiny cap. Proof in public. A fully autonomous
agent and an official x402 server/facilitator are not claimed yet.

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
  an autonomous agent paying on its own is not live. A tiny exact cap is live on Base mainnet (see below); the next
  proof is one real agent payment inside the cap with owner and
  agent as separate wallets.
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

## Live on Base — exact values

- Network: Base mainnet, chain ID **8453**
- Token: native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- Agent spender wallet: `0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320`
- Cap choices: 0.10 / 0.40 / 1.00 USDC total. Never unlimited.
  No daily reset. Revoke is `approve(spender, 0)`.
- Explorer: https://basescan.org/address/0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320
- Website: https://getbluepocket.pages.dev/agent

Honest v1 limit: onchain enforces only the total USDC allowance,
not the destination. Endpoint filtering runs in agent software, so
a leaked agent key can lose at most the remaining allowance.

## How the x402 flow works here

1. The agent requests a paid service. The service answers
   **HTTP 402 Payment Required** with price, token, network, and
   recipient (`payTo`).
2. Blue Pocket checks the price against the remaining exact cap
   and the approved endpoint list. Over the cap or off-list means
   the payment is refused before signing.
3. The agent pays inside the allowance (`transferFrom` within the
   approved total) or signs the x402 payment payload for the
   facilitator to settle, depending on the service.
4. The service verifies payment and returns the data. The
   transaction hash is recorded as proof.

Current status: the browser sample and local server demonstrate this
flow with play money on Base Sepolia (chain ID 84532, test USDC
`0x036CbD53842c5426634e7929541eC2318f3dCF7e`). The official
Coinbase x402 facilitator is not wired up yet, and no autonomous
agent payment on mainnet is claimed until its hash is recorded.

## Verify a recorded hash on Basescan

1. Open the hash link, for example the recorded x402 sample payment
   on Base Sepolia:
   https://sepolia.basescan.org/tx/0x804ae3614b59e033495027c182fd25f4bf35212d32e4466c95aeb599b336f2c8
2. Check **Status: Success** and the network matches the claim
   (Base mainnet 8453 for live claims, Base Sepolia 84532 for
   practice samples — never mix them).
3. Check the token contract is the native USDC address above
   (mainnet) and the amount is inside the stated cap.
4. Check the sender/recipient addresses match the wallets named
   in `PROOF.md`. One character different means it is not our proof.
5. For the live cap, open the agent spender address on Basescan
   and read the USDC allowance: it must equal the exact cap
   (for example 0.10 USDC), never unlimited.

## Environment variables

Blue Pocket's website is a static site on Cloudflare Pages with no
build step, so it needs **no `VITE_` / `NEXT_PUBLIC_` variables** and
ships no secrets to the browser. Public configuration (chain ID,
token address, agent spender address) is written in the page itself
because it is public information anyone can verify on Basescan.

Secrets never belong in this repository or in frontend variables:

- No private keys or seed phrases, ever. The owner signs in their
  own wallet; the agent key lives only with the agent operator.
- A future x402 facilitator/CDP API secret belongs in the server
  environment only (for example a Cloudflare secret), never in a
  `VITE_`/`NEXT_PUBLIC_` variable, which would expose it to every
  visitor.

## Network config

| Setting | Live | Practice |
| --- | --- | --- |
| Network | Base mainnet | Base Sepolia |
| Chain ID | 8453 | 84532 |
| Token | native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | test USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Explorer | https://basescan.org | https://sepolia.basescan.org |
| Money | real, tiny cap first | play money only |

If a wallet shows any network other than the one on the page, stop
and switch networks before signing. Live and practice values must
never be mixed.

## Security notes

- Exact allowance only, never unlimited approval.
- The cap is a total with no daily reset; revoke is
  `approve(spender, 0)` and is verified by reading allowance = 0.
- Onchain enforces the total, not the destination. Endpoint
  filtering is software; worst case if the agent key leaks is the
  remaining allowance.
- The spender cannot raise its own limit. Raising it requires
  revoking to 0 first, then a new owner approval.
- Blue Pocket never asks for a seed phrase or private key. Anyone
  who does is not Blue Pocket.
- No token has been launched and there is no official contract
  address. Anyone selling a Blue Pocket token is fake.
- Verify every recorded hash on Basescan before trusting a claim:
  status, network, token contract, amount, and both addresses.

## Mainnet V2 — 27 Dec 2026

Site: https://getbluepocket.pages.dev/ — Mainnet V2 live, no testnet wording anywhere.

- Exact cap live on Base (8453): 0.10 USDC, owner `0xeb0b24f85675204b8F33cF022EF2664f0DF5A519` → agent `0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320`.
- First real payment: 0.002 USDC for a Weather forecast, 26 Dec 2026, via Coinbase Wallet MCP approval mode. Hash: [0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6](https://basescan.org/tx/0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6)
- Honest limits: that payment was not inside the Blue Pocket cap; the agent is not autonomous yet; the Wallet MCP daily limit is not set (approval mode). Hard limit only, never unlimited.
