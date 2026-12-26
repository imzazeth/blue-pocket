# Blue Pocket Roadmap

Small purse. Hard limit.

This roadmap is dated and honest. Done means proven in public, with
the evidence linked in [`PROOF.md`](PROOF.md). Next means planned,
with no promised date.

The limit model, stated plainly: the owner approves **one exact total
allowance** in their own wallet. It is **not a daily limit** and there
is **no daily reset** or automatic refill. When the approved total is
used up or revoked, spending stops. More spending needs a new user
approval.

## Done — Mainnet V2

- **26 Dec 2026** — Website Mainnet V2 live on Base mainnet (8453),
  exact 0.10 USDC cap, first real payment 0.002 USDC via Coinbase
  Wallet MCP approval mode, hash recorded in `PROOF.md`.
- **Next** — one payment spent inside the Blue Pocket cap itself,
  then autonomous agent steps with proof at each step.

## Earlier

- **19 Dec 2026** — The agent woke up, checked Base live, and made its
  first test payment on Base Sepolia (testnet).
- **20 Dec 2026** — Wallet connect tested, then removed from the
  public page to keep it simple and safe at that stage.
- **21 Dec 2026** — Website rebuilt from zero: limit demo, honest
  proof. No token launched, no official contract address.
- **21 Dec 2026** — First Builder Code test transaction on Base
  Sepolia, status success. Testnet only.
  https://sepolia.basescan.org/tx/0x63997c2b515ebc6a32a4295e2e77ea15607670588a9c3cf3187471a8c185329f
- **21 Dec 2026** — Micropayment and limit simulations tested locally:
  many tiny payments stop exactly at the hard limit. Simulations are
  labeled as simulations, not onchain payments.
- **21 Dec 2026** — Public GitHub repository opened:
  https://github.com/imzazeth/blue-pocket
- **23 Dec 2026** — Browser demo test with an exact allowance of
  0.10 test USDC: the user approved in their own wallet, a payment
  inside the allowance succeeded, and an extra 0.01 attempt in
  simulation was rejected. The approve/pay transaction hashes were
  **not recorded**, so this step is reported as observed, not as
  independently verifiable onchain proof. See `PROOF.md`.
- **23 Dec 2026** — Agent + x402 server prepared for testnet use in
  `agent-x402/`, and the local x402 example shop moved to
  `examples/x402-shop/` (simulation, not onchain).
- **23 Dec 2026** — Website pages given one uniform menu; the
  deployed site files are mirrored in `site/` in this repository.
  The x402-style browser demo still needs the user to approve every
  payment — an autonomous agent is not live.
- **24 Dec 2026** — Website rebuilt in a light one-system design
  with a live proof panel (filters, grouping, real Base Sepolia
  hashes) and a merged menu (try testnet, x402 demo, plain words,
  GitHub). Pay hashes for the exact-limit and x402-style runs are
  recorded in `PROOF.md`; approve hashes remain unrecorded.
  Mainnet product prepared locally only, not live; independent
  safety review pending.

## Next, no promised dates

1. **Payment inside the cap** — one real service payment spent from
   the exact 0.10 USDC allowance itself, hash recorded in `PROOF.md`.
2. **Revoke proof on mainnet** — revoke to 0, verify allowance = 0,
   record the hash.
3. **Autonomous steps** — agent pays without per-call approval,
   inside the same hard limit, proof at each step.
4. **First real users** — honest numbers, even the zeros.
5. **Builder Grant readiness** — proof first, application when the
   proof is strong enough.

## Safety rules that never change

- Tiny exact cap first. Real money only inside the cap.
- No private keys or seed phrases in code, chat, or this repo.
- Every approval is made by the user in their own wallet, for an
  exact amount, with an exact preview first.
- No daily-reset or refill claims: the allowance is the approved
  total, and that is all.
- Nothing here is investment advice.
