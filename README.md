<p align="center"><img src="site/logo.png" alt="Blue Pocket logo" width="240"></p>

# Blue Pocket

Small purse. Hard limit.

Blue Pocket gives an AI agent a small purse on Base with an exact,
owner-approved allowance, so the agent can pay for tiny things without
risking the whole wallet.

## Status — Mainnet V2 live

- Live on Base mainnet (8453): https://getbluepocket.pages.dev
- Exact cap live: **0.10 USDC total**, owner
  `0xeb0b24f85675204b8F33cF022EF2664f0DF5A519` → agent
  `0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320`. Never unlimited.
- First real payment: **0.002 USDC** for a Weather forecast,
  26 Dec 2026, via Coinbase Wallet MCP approval mode.
  Hash: [0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6](https://basescan.org/tx/0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6)
- Honest limits: that payment was approved by the owner and was not
  spent inside the Blue Pocket cap. A fully autonomous agent and an
  official x402 server/facilitator are not claimed yet.
- X: https://x.com/GetBluePocket
- **No token launched.** No official contract address. Anyone selling
  a Blue Pocket token is not Blue Pocket.
- Earlier practice history is recorded in [`PROOF.md`](PROOF.md).

## What "hard limit" means here — honestly

- The owner approves **one exact total allowance** in their own wallet
  (0.10, 0.40, or 1.00 USDC).
- That allowance is a **total cap, not a daily limit**. There is **no
  daily reset** and no automatic refill. When the approved total is
  used up, spending stops.
- A new allowance needs a **new approval by the user** in their own
  wallet. Blue Pocket never approves on the user's behalf.
- The owner can revoke the allowance; after revocation, spending stops.
- Onchain enforces the total allowance, not the destination.
  Endpoint filtering is agent software, so a leaked agent key can lose
  at most the remaining allowance.

## Repository structure

- `site/` — the deployed website, Mainnet V2, 21 files.
- `docs/` — how it works and safety, in plain words.
- `examples/x402-shop/` — local x402 example shop.
- `agent-x402/` — local agent + x402 server work.
- `PROOF.md` — every recorded hash, oldest to newest.
- `ROADMAP.md` — what is done and what is next.

## Why x402

x402 lets a service answer "payment required" (HTTP 402) and lets an
agent pay a tiny amount per call. Agents paying tiny amounts again and
again need a purse that cannot be emptied by a bug, a loop, or a bad
prompt. Blue Pocket is that small purse with a hard limit.

## How it works

1. The owner approves an exact total allowance in their own wallet.
2. The agent spends from that small allowance only, never the main
   wallet.
3. A spend that would pass the approved total is rejected before it is
   sent.
4. There is no daily reset. More spending needs a new user approval.
5. The owner can revoke the allowance at any time.

## Safety

- Tiny exact cap first. Real money only inside the cap.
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
- `agent-x402/` — local agent + x402-style server work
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

Current status: first real payment recorded on Base mainnet
(0.002 USDC, approval mode, hash above). The official Coinbase
x402 facilitator is not wired up yet, and no autonomous agent
payment is claimed until its hash is recorded. Practice history
is in `PROOF.md`.

## Verify a recorded hash on Basescan

1. Open the hash link, for example the first real payment:
   https://basescan.org/tx/0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6
2. Check **Status: Success** and the network is Base mainnet 8453.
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

| Setting | Live |
| --- | --- |
| Network | Base mainnet |
| Chain ID | 8453 |
| Token | native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| Explorer | https://basescan.org |
| Money | real, tiny cap first |

If a wallet shows any network other than Base, stop and switch
before signing.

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


## Update 28 Dec 2026

- Website: dark catalog UI, moving original logo, one top menu, browse first / wallet last.
- Live site: https://getbluepocket.pages.dev/
- Agent docs: https://getbluepocket.pages.dev/AGENTS.md and https://getbluepocket.pages.dev/llms.txt
- x402 Worker live: https://blue-pocket-crypto.zazxbt.workers.dev/
- Catalog: seven services, Coinbase Wallet guide FREE, six services at 0.002 USDC per call on Base.
- Honest rules: bad parameters refused free before payment; a failed answer is not charged.
- Execute a payment desk is real: exact preview, live cap check, agent wallet signs transferFrom inside the cap.
- No token exists. The agent is not autonomous yet.
