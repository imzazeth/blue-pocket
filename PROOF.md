# Blue Pocket — Proof

Small purse. Hard limit.

This page records what has actually been proven, dated, with evidence
anyone can check. Where evidence is missing, it says so plainly.
Nothing here is upgraded into a stronger claim than the evidence
supports.

Everything below is **Base Sepolia testnet** unless stated otherwise.
No token has been launched. Mainnet is not live.

## 1. Builder Code test transaction — 21 Dec 2026 ✅ verifiable

- Network: Base Sepolia (testnet)
- Transaction:
  [`0x63997c2b515ebc6a32a4295e2e77ea15607670588a9c3cf3187471a8c185329f`](https://sepolia.basescan.org/tx/0x63997c2b515ebc6a32a4295e2e77ea15607670588a9c3cf3187471a8c185329f)
- Explorer: https://sepolia.basescan.org/tx/0x63997c2b515ebc6a32a4295e2e77ea15607670588a9c3cf3187471a8c185329f
- What it proves: a real testnet transaction was sent and succeeded
  with the project's Builder Code attribution.

## 2. Exact-allowance browser demo test — 23 Dec 2026 ✅ pay hash recorded

What was done, honestly:

- The user approved an **exact allowance of 0.10 test USDC** in their
  own wallet in the browser demo. This is a total cap — **not a daily
  limit, and there is no daily reset**.
- A payment **inside** that allowance succeeded.
- An **extra 0.01 attempt in simulation was rejected** — the limit
  check refused to go past the approved total. Note: this extra
  attempt was a simulation check, **not** an onchain over-limit
  transaction, and it is not claimed as one.
- Pay transaction:
  [`0xbd13ec2bc03018c72734be0064eeec6498b220fa8be61578223359995ea07f61`](https://sepolia.basescan.org/tx/0xbd13ec2bc03018c72734be0064eeec6498b220fa8be61578223359995ea07f61)
- ⚠️ **The approve transaction hash was not recorded.** It is not
  listed here because inventing or guessing it would be dishonest.
- x402-style browser demo (24 Dec 2026): 0.02 test USDC paid inside
  a 0.40 limit, 0.38 left. Pay transaction:
  [`0x804ae3614b59e033495027c182fd25f4bf35212d32e4466c95aeb599b336f2c8`](https://sepolia.basescan.org/tx/0x804ae3614b59e033495027c182fd25f4bf35212d32e4466c95aeb599b336f2c8)
  Honest label: browser-run HTTP 402 challenge with sample data, no
  public server/facilitator yet, not autonomous-agent proof. Its
  approve hash was not recorded either.

## 3. Website state — 24 Dec 2026 ✅ checkable in this repo

- Light one-system design and one uniform menu (try testnet,
  x402 demo, plain words, GitHub) — see `site/`, which mirrors the
  deployed site files exactly (14 files), including the
  exact-allowance demo (`site/spend.html`, `site/try.html`), the
  x402-style browser demo (`site/x402.html`), and the live proof
  panel (`site/live-tx.js`, read-only public Base Sepolia data).
- In those demos the user approves every payment in their own
  wallet. An autonomous agent paying on its own is **not live**, and
  the pages say so. No mainnet claim, no token, no contract address.

## 4. Local x402 simulation ✅ labeled simulation

- `examples/x402-shop/` — example shop ($0.02 per call) and buyer
  agent with an exact $0.10 hard limit. Paid calls succeed until the
  limit is exactly used; the next call is refused **before** paying;
  replayed payment proofs are rejected. Automated tests included.
- This is a **local simulation**: no wallet, no real money, not
  onchain. It proves the limit logic, not an onchain payment.

## Not proven yet

- A fully recorded onchain run: approve → pay inside the allowance →
  over-limit attempt → revoke, with every hash published.
- Onchain rejection of an over-limit spend (so far only the
  simulation check above).
- Anything on mainnet. Mainnet is not live and is not claimed ready.
- Any token. No token has been launched; there is no official
  contract address.

## Checklist for the next recorded run

Do this on Base Sepolia, and record **every** item before claiming
proof:

- [ ] Date and time of the run, and the exact allowance amount
      approved (total cap, no daily reset).
- [ ] Public owner address and public spender/agent address
      (addresses only — never keys or seed phrases).
- [ ] Approve transaction hash + Base Sepolia explorer link.
- [ ] Pay transaction hash + explorer link, with the exact amount
      paid inside the allowance.
- [ ] Over-limit attempt: exact amount attempted, how it was
      attempted (onchain or simulation — label it correctly), and
      the result (rejected / reverted), with hash or screenshot if
      onchain. (23 Dec pattern: pay inside the allowance, then an
      extra 0.01 simulation attempt rejected.)
- [ ] Remaining allowance after the payment, read back from chain or
      wallet, showing it equals allowance minus paid.
- [ ] Revoke transaction hash + Base Sepolia explorer link.
- [ ] After revoke: one more spend attempt in simulation, showing
      it is rejected now that the allowance is gone. Label it as a
      simulation check, not an onchain transaction.
- [ ] Screenshots of the browser demo steps (no seed phrase, no
      private key, no personal data visible).
- [ ] Update this file, `README.md`, and `ROADMAP.md` with the
      recorded hashes — only what the explorer actually shows.
