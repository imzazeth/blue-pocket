# Safety rules

- **Live on Base mainnet, tiny cap first.** Exact 0.10 USDC cap is
  live; bigger caps need a new owner approval.
- **Exact allowance, approved by the user.** The owner connects
  their own wallet and approves one exact total amount themselves.
  Blue Pocket never signs, approves, or spends on their behalf.
  Never unlimited.
- **No daily reset.** The allowance is the approved total, not a
  per-day amount. No automatic refill.
- **Revoke stops spending.** `approve(spender, 0)`, verified by
  reading allowance = 0.
- **Honest worst case.** Onchain enforces the total, not the
  destination. Endpoint filtering is agent software, so a leaked
  agent key can lose at most the remaining allowance.
- **No secrets in this repo.** No private keys or seed phrases,
  ever. Anyone asking for them is not Blue Pocket.
- **No token.** No official contract address.
- **Verify proof yourself.** Every hash in [`../PROOF.md`](../PROOF.md)
  can be checked on Basescan: status, network 8453, token, amount,
  both addresses.
