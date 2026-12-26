# Blue Pocket — Proof

Small purse. Hard limit.

This page records what has actually been proven, dated, with evidence
anyone can check. Where evidence is missing, it says so plainly.
Nothing here is upgraded into a stronger claim than the evidence
supports.

No token has been launched. There is no official contract address.

## 1. Live on Base — exact 0.10 USDC cap ✅ allowance recorded

- Network: Base mainnet, chain ID 8453
- Token: native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- Owner wallet: `0xeb0b24f85675204b8f33cf022ef2664f0df5a519`
- Agent spender wallet: `0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320`
- Owner and agent are separate wallets.
- Approval transaction (block 75157615):
  [`0x78dcf1c37a64d76a0478f460415225c8d70e1df4959ba5ff2f40ec8ba7c28bbc`](https://basescan.org/tx/0x78dcf1c37a64d76a0478f460415225c8d70e1df4959ba5ff2f40ec8ba7c28bbc)
- Allowance read back on 26 Dec 2026: exactly **0.10 USDC** total.
  This is a total cap, not a daily limit. There is no daily reset.
- Honest status: no paid service call inside this mainnet cap has
  been recorded yet, and no revoke has been recorded yet. The next
  proof is one real payment inside the cap, with its hash recorded
  here, followed by the remaining allowance read back from chain.
- Onchain enforces only the total USDC allowance, not the
  destination. Endpoint filtering runs in agent software, so a leaked
  agent key can lose at most the remaining allowance. The spender
  cannot raise its own limit. Revoke is `approve(spender, 0)`.

## 2. Practice proof on Base Sepolia — 23 Dec 2026 ✅ hashes recorded

Play money only. These samples are not mainnet proof.

- Test USDC: `0x036CbD53842c5426634e7929541eC2318f3dCF7e`
- Approve exact 0.10 test USDC:
  [`0x5abd3e606ae21e8231cf53efeb992c21530a934532e32dbb7b9296eb4b6334eb`](https://sepolia.basescan.org/tx/0x5abd3e606ae21e8231cf53efeb992c21530a934532e32dbb7b9296eb4b6334eb)
- Pay 0.10 test USDC inside that limit:
  [`0xbd13ec2bc03018c72734be0064eeec6498b220fa8be61578223359995ea07f61`](https://sepolia.basescan.org/tx/0xbd13ec2bc03018c72734be0064eeec6498b220fa8be61578223359995ea07f61)
- Extra 0.01 attempt: rejected in simulation before sending. It was
  not an onchain over-limit transaction, and no hash exists for it.

### x402 browser sample — 0.02 inside 0.40

- Approve exact 0.40 test USDC:
  [`0xc8e5110f9028e41a97cda5794ba25d2e3fcc35f02034c20160767f56c21d78c2`](https://sepolia.basescan.org/tx/0xc8e5110f9028e41a97cda5794ba25d2e3fcc35f02034c20160767f56c21d78c2)
- Pay 0.02 test USDC, 0.38 left:
  [`0x804ae3614b59e033495027c182fd25f4bf35212d32e4466c95aeb599b336f2c8`](https://sepolia.basescan.org/tx/0x804ae3614b59e033495027c182fd25f4bf35212d32e4466c95aeb599b336f2c8)
- Honest label: browser-run HTTP 402 challenge with sample data, no
  public server/facilitator yet, not autonomous-agent proof.

## 3. Builder Code test transaction — 21 Dec 2026 ✅ verifiable

- Network: Base Sepolia
- Transaction:
  [`0x63997c2b515ebc6a32a4295e2e77ea15607670588a9c3cf3187471a8c185329f`](https://sepolia.basescan.org/tx/0x63997c2b515ebc6a32a4295e2e77ea15607670588a9c3cf3187471a8c185329f)

## 4. Local simulations ✅ labeled simulation

- `examples/x402-shop/` — example shop and buyer agent with an exact
  hard limit. Paid calls succeed until the limit is exactly used; the
  next call is refused before paying; replayed payment proofs are
  rejected. Local simulation only: no wallet, no real money, not
  onchain.
- Agent decision-engine dry run (25 Dec 2026): exact 0.10 cap, 0.02
  tasks, five payments inside the cap, the sixth stops itself, and
  revoke keeps it stopped. 11/11 tests passed. No network, key,
  signature, or transaction was used. This proves the decision logic,
  not an autonomous agent live onchain.

## Not proven yet

- One real service payment inside the live mainnet cap, with hash and
  remaining allowance recorded.
- Revoke to 0 on mainnet, verified by reading allowance = 0.
- Official x402 server/facilitator settlement.
- A fully autonomous agent. Not claimed.
- Any token. No token has been launched.

## Mainnet V2 — 27 Dec 2026

Site: https://getbluepocket.pages.dev/ — Mainnet V2 live, no testnet wording anywhere.

- Exact cap live on Base (8453): 0.10 USDC, owner `0xeb0b24f85675204b8F33cF022EF2664f0DF5A519` → agent `0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320`.
- First real payment: 0.002 USDC for a Weather forecast, 26 Dec 2026, via Coinbase Wallet MCP approval mode. Hash: [0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6](https://basescan.org/tx/0xd0ed9cf02809b0ac8be120e8a29fcc1c9bd681a87d150cad30109b84c81c00f6)
- Honest limits: that payment was not inside the Blue Pocket cap; the agent is not autonomous yet; the Wallet MCP daily limit is not set (approval mode). Hard limit only, never unlimited.
